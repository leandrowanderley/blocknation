# Blocknation · PixelWar DOMINATION

Um mural de anúncios de 20 × 20 células na blockchain Ethereum, inspirado na Million Dollar Homepage, com um jogo de facções por cima.

Projeto final da disciplina de Blockchain/Web3 (IC-UFAL, 2026.2), feito por Leandro e João.

---

## A ideia

A Million Dollar Homepage vendeu todos os pixels e depois parou no tempo. Aqui, cada lote tem **duas camadas**:

| Camada | De quem é | Como muda de mão |
|---|---|---|
| **NFT** (ERC-721) | do anunciante, que escolhe a imagem e o link | só por **venda** no mercado (95% para o vendedor, 5% para o tesouro) |
| **Bandeira** | de uma das três facções (vermelha, azul ou verde) | por **conquista**: quem paga 20% a mais leva a bandeira |

Conquistar a bandeira **não** tira o NFT do dono. Assim, o mural continua em disputa depois que todas as áreas forem vendidas.

## Regras principais

- **Compra de área nova (mint):** 0,01 ETH por célula × o multiplicador da zona. O mural tem 25 zonas de 4 × 4 células, e cada zona custa de 1x a 3x conforme quanto é clicada. O lote é um retângulo de até 10 × 10 células.
- **Conquista:** o preço é o valor atual da bandeira × 1,2. Quem tinha a bandeira recebe 90% desse valor e o tesouro fica com 10%. O multiplicador da zona **não** entra na conquista.
- **Hegemonia:** com 40 ou mais células ocupadas, a facção que tiver mais de 50% delas paga +50% de imposto no mint e na conquista. O imposto vai inteiro para o tesouro.
- **Saque:** o contrato não envia ETH durante as jogadas; ele só anota quanto cada um tem a receber. Cada pessoa saca o próprio saldo quando quiser (pull payment).
- **Preço por cliques:** o backend conta os cliques dos visitantes (no máximo 1 por visitante, por célula, por hora) e, uma vez por dia, um job transforma os cliques dos últimos 30 dias num mapa de calor e publica os multiplicadores no contrato.

Exemplo de conquista: um lote mintado por 0,06 ETH custa 0,072 para conquistar. Se a facção atacante estiver em hegemonia, paga mais 0,036 de imposto, num total de 0,108. Quem tinha a bandeira recebe 0,0648 e o tesouro, 0,0432. A próxima conquista desse lote custa 0,0864, porque o imposto não entra no preço guardado.

## Arquitetura

```
 Navegador (React + MetaMask)
   │  lê o contrato (grátis) e envia transações assinadas pelo jogador
   ▼
 PixelWarDomination.sol  ◄──── setMultiplicadores (1x a 3x) ────┐
   (Solidity 0.8.28 + OpenZeppelin 5)                            │
                                                                 │
 Navegador ── cliques ──► Backend (Node + Express + SQLite) ── job diário
                          assina como OPERADOR, nunca como dono
```

**Papéis no contrato:**

| Papel | O que pode fazer |
|---|---|
| Jogador | mintar, conquistar, comprar e vender NFT, trocar a arte, sacar |
| Dono (`Ownable`) | sacar o tesouro e escolher o operador (`definirOperador`; `address(0)` desliga o job) |
| Operador | só `setMultiplicadores`: de 1x a 3x, em passos de 0,1x, valendo só para mints futuros |

A chave que fica no servidor é a do **operador**. Se ela vazar, perde-se o controle do preço das zonas, mas não o dinheiro. `renounceOwnership` está desligado, para o tesouro nunca ficar travado.

## Segurança

- **Checks-Effects-Interactions** em toda função que move ETH: primeiro valida, depois grava, só então envia.
- **`nonReentrant`** (OpenZeppelin) em `mintarLote`, `conquistarBandeira`, `comprarLoteNFT`, `sacarRecompensas` e `sacarTesouro`.
- **Pull payment:** `saquesPendentes` e `saldoTesouro` guardam os saldos, e cada um saca o seu.
- **Invariante testada:** o saldo do contrato é sempre igual a `saldoTesouro` mais a soma dos `saquesPendentes`.
- **Teste de reentrância real:** o contrato `AtacanteSaqueDuplo` tenta sacar duas vezes. No nosso contrato ele leva uma vez só; num banco vulnerável de teste, o mesmo atacante leva duas.
- **Valor exato:** pagamento diferente do preço reverte com `ValorIncorreto`, sem troco.
- **Arte validada:** a imagem e o link passam por limites de tamanho e de caracteres, e o NFT é desenhado em SVG pelo próprio contrato (`tokenURI`), com o texto escapado.

## Por que células, e não pixels

Cada célula ocupada é uma escrita no storage, cerca de 22 mil de gás. O maior lote (10 × 10) gasta cerca de 3 milhões de gás. Vendendo pixel a pixel, um anúncio de 100 × 100 px seriam 10 mil escritas, cerca de 220 milhões de gás: não cabe num bloco. A grade de células deixa o custo previsível.

**Próximo passo:** guardar só os retângulos (x, y, w, h) e checar a sobreposição com os lotes existentes. Isso permitiria selecionar por pixel, mas o custo passaria a crescer com o número de lotes, não com a área.

---

## Como rodar (rede local)

Precisa de **Node 22** e da extensão **MetaMask** no navegador.

### 1. Instalar

```bash
npm ci
cd backend && npm ci && cd ..
cd frontend && npm ci && cd ..
```

Os arquivos `.env` são opcionais na rede local: sem eles, o backend e o front usam os valores padrão dos `.env.example`.

### 2. Subir tudo (um terminal para cada passo)

```bash
# Terminal 1: blockchain local (deixe aberto)
npm run node

# Terminal 2: deploy do contrato (copia endereço e ABI para o front)
npm run deploy:local

# Terminal 3: backend de cliques, em http://localhost:3001 (deixe aberto)
npm run backend

# Terminal 2 de novo (opcional): popula o mural com lotes, conquistas e vendas
npm run seed:local

# Terminal 4: front, em http://localhost:5173 (deixe aberto)
npm run dev
```

### 3. Conectar a MetaMask

O `npm run node` imprime 20 contas com ETH de teste e as chaves privadas delas. Importe uma na MetaMask; o front pede para trocar para a rede local (chainId 31337, RPC `http://127.0.0.1:8545`).

| Conta | Papel depois do seed |
|---|---|
| #0 | dono do contrato (página `/admin`) |
| #1 | operador |
| #2, #3, #4 | jogadores |
| #5 em diante | empresas do seed |

Essas chaves são públicas e só valem na rede local. Nunca mande ETH de verdade para elas.

Se reiniciar o `npm run node`, a MetaMask guarda o histórico antigo e as transações falham. Para resolver: **Configurações → Avançado → Limpar dados da guia de atividades**.

### 4. Atualizar os preços pelos cliques

Com o backend no ar, o job roda sozinho todo dia às 3h. Para rodar na hora:

```bash
npm run job
```

## Páginas do front

| Rota | O que tem |
|---|---|
| `/` | o mural: compra de área, conquista, mercado, camadas de facções e mapa de calor, saldo e saque |
| `/historico` | todas as movimentações, lidas dos eventos do contrato, com filtros |
| `/manual` | as regras do jogo explicadas para o jogador |
| `/admin` | painel do dono: tesouro e operador |

## Testes

```bash
npm test               # contrato: 95 testes (Hardhat + Chai)
npm run test:backend   # backend: 35 testes (node:test)
npm run test:frontend  # front: 117 testes (Vitest)
```

## Estrutura

```
contracts/
  PixelWarDomination.sol     o contrato
  test/                      contratos auxiliares dos testes (atacante de reentrância)
test/                        testes do contrato
scripts/                     deploy, exportação da ABI e seed do mundo
backend/src/                 API de cliques, cálculo do mapa de calor e job
frontend/src/                React + TypeScript + ethers v6
```

## Tecnologias

Solidity 0.8.28 · Hardhat 2 · OpenZeppelin 5.6 (ERC721, ReentrancyGuard, Ownable) · ethers v6 · React 19 + Vite + TypeScript · Node 22 + Express 5 + SQLite (better-sqlite3) + node-cron

## Limitações conhecidas

- O projeto roda na rede local do Hardhat; não há deploy em testnet.
- O preço por zona depende de um oráculo centralizado (o nosso backend). Os limites do operador reduzem o estrago, mas quem joga precisa confiar no servidor para o preço das áreas novas.
- A seleção é por célula (45 × 45 px na tela), não por pixel. Veja o "próximo passo" acima.
