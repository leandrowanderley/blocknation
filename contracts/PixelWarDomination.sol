// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {Base64} from "@openzeppelin/contracts/utils/Base64.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";

/// @title PixelWar DOMINATION
/// @notice Grid 20x20 de lotes retangulares. Cada lote e um NFT (ERC-721) com duas camadas:
///         o DONO do NFT (anunciante, troca via mercado) e o DETENTOR DA BANDEIRA (faccao que
///         controla o lote, troca via conquista pagando +20%).
contract PixelWarDomination is ERC721, ReentrancyGuard, Ownable {
    // =====================================================================
    // Tipos
    // =====================================================================

    /// @dev Guardado como numero: Nenhuma = 0, Vermelha = 1, Azul = 2, Verde = 3.
    enum Faccao { Nenhuma, Vermelha, Azul, Verde }

    struct Lote {
        uint8 x;                     // canto superior esquerdo
        uint8 y;
        uint8 w;                     // largura em celulas
        uint8 h;                     // altura em celulas
        Faccao faccaoDominante;      // quem controla a bandeira agora
        address detentorBandeira;    // quem pagou a ultima conquista (recebe 90% da proxima)
        uint256 precoAtualBandeira;  // base da proxima conquista (proxima = este x 1,2)
        uint256 precoVendaNFT;       // 0 = nao esta a venda no mercado secundario
        string imageURI;             // arte do anunciante
        string linkUrl;              // link do anunciante
    }

    /// @dev Formato de leitura do getLotes: o Lote mais o id e o dono do NFT.
    ///      O frontend le cada campo pelo nome; nao renomear sem combinar.
    struct LoteCompleto {
        uint256 tokenId;
        address dono;                // ownerOf(tokenId)
        uint8 x;
        uint8 y;
        uint8 w;
        uint8 h;
        Faccao faccaoDominante;
        address detentorBandeira;
        uint256 precoAtualBandeira;
        uint256 precoVendaNFT;
        string imageURI;
        string linkUrl;
    }

    // =====================================================================
    // Regras do jogo (constant = gravado no codigo, nao ocupa storage)
    // =====================================================================

    uint8 public constant GRID_SIZE = 20;
    uint8 public constant LADO_MAXIMO = 10;                 // limita o gas do mint (10x10 = 100 celulas)
    uint256 public constant PRECO_BASE_CELULA = 0.01 ether;
    uint256 public constant MIN_CELULAS_HEGEMONIA = 40;     // imposto so vale com o mapa minimamente ocupado

    uint8 public constant ZONA_LADO = 4;                    // zonas de 4x4 celulas -> 5x5 = 25 zonas
    uint16 public constant MULT_MIN = 10000;                // basis points: 10000 = 1x
    uint16 public constant MULT_MAX = 30000;                // 30000 = 3x
    uint16 public constant MULT_PASSO = 1000;               // 1000 = 0,1x: o multiplicador anda de 0,1 em 0,1

    uint256 public constant MAX_BYTES_IMAGEM = 256;
    uint256 public constant MAX_BYTES_LINK = 100;

    // =====================================================================
    // Estado (storage: fica gravado na blockchain)
    // =====================================================================

    uint256 public nextTokenId = 1;          // comeca em 1 para que 0 signifique "celula livre"
    uint256 public totalCelulasOcupadas;
    uint256 public saldoTesouro;             // ETH do projeto (so o dono saca)
    uint256[4] public placarFaccoes;         // indice = uint8(Faccao); placar[0] fica sempre 0

    mapping(uint16 => uint256) public celulaParaToken;  // indice (y * 20 + x) => tokenId, 0 = livre
    mapping(uint256 => Lote) public lotes;              // tokenId => dados do lote
    mapping(address => uint256) public saquesPendentes; // quanto cada endereco pode sacar (pull payment)

    uint16[25] public multZona;              // multiplicador de preco por zona, atualizado pelo operador

    /// @notice Carteira do job de multiplicadores. So muda precos por zona; nunca saca nada.
    ///         Separada do dono para que a chave guardada no servidor nao alcance o tesouro.
    address public operador;

    // =====================================================================
    // Eventos (o frontend escuta; o contrato nao consegue ler)
    // =====================================================================

    event LoteMintado(uint256 indexed tokenId, address indexed dono, uint8 x, uint8 y, uint8 w, uint8 h, Faccao faccao);
    event BandeiraConquistada(
        uint256 indexed tokenId,
        address indexed atacante,
        Faccao faccaoAnterior,
        Faccao novaFaccao,
        uint256 valorPago,   // msg.value inteiro (com imposto, se houve)
        uint256 novoPreco    // preco da bandeira guardado, sempre sem imposto
    );
    event LoteListadoVenda(uint256 indexed tokenId, uint256 precoVenda);
    event LoteVendido(uint256 indexed tokenId, address indexed antigoDono, address indexed novoDono, uint256 preco);
    event ArteAtualizada(uint256 indexed tokenId, string imageURI, string linkUrl);
    event Saque(address indexed quem, uint256 valor);
    event MultiplicadorAtualizado(uint8[] zonas, uint16[] multiplicadores);
    event OperadorDefinido(address indexed operador);

    // =====================================================================
    // Erros (revert desfaz a transacao inteira e entrega o motivo ao frontend)
    // =====================================================================

    error TamanhoInvalido();
    error ForaDoGrid();
    error CelulaOcupada(uint8 x, uint8 y);
    error FaccaoInvalida();
    error ValorIncorreto(uint256 esperado, uint256 recebido);
    error NaoEhODono();
    error NaoEstaAVenda();
    error CompraPropria();
    error NadaASacar();
    error TextoInvalido();
    error FalhaNoEnvio();
    error ListasDeTamanhoDiferente();
    error ZonaInvalida(uint8 zona);
    error MultiplicadorForaDoLimite(uint16 multiplicador);
    error NaoAutorizado();

    // =====================================================================
    // Modificadores (checagem reaproveitada: o corpo da funcao roda no lugar do `_;`)
    // =====================================================================

    modifier somenteOperador() {
        if (msg.sender != operador) revert NaoAutorizado();
        _;
    }

    constructor() ERC721("PixelWar DOMINATION", "PIXEL") Ownable(msg.sender) {
        // Toda zona comeca em 1x. Sem este loop, multZona seria 0 e o mint sairia de graca.
        for (uint8 i = 0; i < 25; i++) {
            multZona[i] = MULT_MIN;
        }
        // No inicio o proprio dono e o operador: o no local funciona sem passo extra.
        operador = msg.sender;
        emit OperadorDefinido(msg.sender);
    }

    // =====================================================================
    // Mint de um lote novo
    // =====================================================================

    /// @notice Preco de um retangulo: soma de 0,01 ETH x multiplicador da zona, celula a celula,
    ///         mais o imposto de hegemonia se a faccao dominar o mapa.
    function precoMint(uint8 x, uint8 y, uint8 w, uint8 h, Faccao faccao)
        public
        view
        returns (uint256 base, uint256 total)
    {
        _validarRetangulo(x, y, w, h, faccao); // sem isso, um retangulo fora do mapa "vazava" para outra zona
        for (uint8 dy = 0; dy < h; dy++) {
            for (uint8 dx = 0; dx < w; dx++) {
                base += (PRECO_BASE_CELULA * multZona[_zona(x + dx, y + dy)]) / 10000;
            }
        }
        total = base + _impostoHegemonia(faccao, base);
    }

    function mintarLote(
        uint8 x,
        uint8 y,
        uint8 w,
        uint8 h,
        Faccao faccao,
        string calldata imageURI,
        string calldata linkUrl
    ) external payable nonReentrant returns (uint256 tokenId) {
        // 1. Checks: tudo o que pode falhar antes de gravar qualquer coisa
        _validarRetangulo(x, y, w, h, faccao);
        _validarArte(imageURI, linkUrl);

        // 2. Effects: gravacoes no storage
        tokenId = nextTokenId;
        nextTokenId = tokenId + 1;
        _ocuparCelulas(x, y, w, h, tokenId); // reverte com CelulaOcupada se bater em outro lote

        Lote storage lote = lotes[tokenId]; // storage = ponteiro: mexer em `lote` grava em lotes[tokenId]
        {   // bloco { }: base e total somem no fim dele, liberando espaco na pilha (evita "stack too deep")
            (uint256 base, uint256 total) = precoMint(x, y, w, h, faccao);
            if (msg.value != total) revert ValorIncorreto(total, msg.value); // valor exato, sem troco
            lote.precoAtualBandeira = base; // a primeira conquista custara base x 1,2
        }
        lote.x = x;
        lote.y = y;
        lote.w = w;
        lote.h = h;
        lote.faccaoDominante = faccao;
        lote.detentorBandeira = msg.sender;
        lote.imageURI = imageURI;
        lote.linkUrl = linkUrl;

        {
            uint256 area = uint256(w) * h;
            totalCelulasOcupadas += area;
            placarFaccoes[uint8(faccao)] += area;
        }
        saldoTesouro += msg.value; // todo o valor do mint vai para o projeto

        emit LoteMintado(tokenId, msg.sender, x, y, w, h, faccao);

        // 3. Interactions: por ultimo, porque _safeMint pode chamar o contrato de destino
        _safeMint(msg.sender, tokenId);
    }

    // =====================================================================
    // Conquista de bandeira (nao muda o dono do NFT)
    // =====================================================================

    function precoConquista(uint256 tokenId, Faccao novaFaccao) public view returns (uint256 base, uint256 total) {
        _requireOwned(tokenId); // lote inexistente (inclusive o id 0) reverte com ERC721NonexistentToken
        Faccao atual = lotes[tokenId].faccaoDominante;
        if (novaFaccao == Faccao.Nenhuma || novaFaccao == atual) revert FaccaoInvalida();
        base = (lotes[tokenId].precoAtualBandeira * 120) / 100; // multiplica antes de dividir: menos arredondamento
        total = base + _impostoHegemonia(novaFaccao, base);
    }

    /// @notice Qualquer carteira pode conquistar, inclusive o dono do NFT ou o detentor atual,
    ///         desde que troque a faccao.
    function conquistarBandeira(uint256 tokenId, Faccao novaFaccao) external payable nonReentrant {
        // Checks. precoConquista ja recusa lote inexistente (ERC721NonexistentToken) e
        // faccao Nenhuma ou igual a atual (FaccaoInvalida).
        // base = preco da bandeira x 1,2 (sem imposto); total = base + imposto de hegemonia
        (uint256 base, uint256 total) = precoConquista(tokenId, novaFaccao);
        if (msg.value != total) revert ValorIncorreto(total, msg.value);
        Lote storage lote = lotes[tokenId];
        Faccao faccaoAnterior = lote.faccaoDominante;

        // Effects. Pull payment: nao envia ETH aqui, so anota quanto cada um tem a receber.
        uint256 parteDefensor = (base * 90) / 100;   // 90% do preco SEM imposto
        saquesPendentes[lote.detentorBandeira] += parteDefensor;
        saldoTesouro += msg.value - parteDefensor;    // 10% da base + imposto inteiro + sobra de arredondamento

        {
            uint256 area = uint256(lote.w) * lote.h;
            placarFaccoes[uint8(faccaoAnterior)] -= area;
            placarFaccoes[uint8(novaFaccao)] += area;
        }

        lote.faccaoDominante = novaFaccao;
        lote.detentorBandeira = msg.sender;
        lote.precoAtualBandeira = base; // sem imposto: o imposto nao encarece as conquistas seguintes

        emit BandeiraConquistada(tokenId, msg.sender, faccaoAnterior, novaFaccao, msg.value, base);
    }

    // =====================================================================
    // Mercado secundario (troca o dono do NFT)
    // =====================================================================

    function listarLoteParaVenda(uint256 tokenId, uint256 precoVenda) external {
        if (ownerOf(tokenId) != msg.sender) revert NaoEhODono();
        lotes[tokenId].precoVendaNFT = precoVenda; // 0 cancela a listagem
        emit LoteListadoVenda(tokenId, precoVenda);
    }

    function comprarLoteNFT(uint256 tokenId) external payable nonReentrant {
        address vendedor = ownerOf(tokenId); // lote inexistente reverte com ERC721NonexistentToken
        uint256 preco = lotes[tokenId].precoVendaNFT;
        if (preco == 0) revert NaoEstaAVenda();
        if (vendedor == msg.sender) revert CompraPropria(); // pagaria 5% ao tesouro para nada
        if (msg.value != preco) revert ValorIncorreto(preco, msg.value);

        uint256 parteVendedor = (preco * 95) / 100;
        saquesPendentes[vendedor] += parteVendedor;
        saldoTesouro += preco - parteVendedor;

        emit LoteVendido(tokenId, vendedor, msg.sender, preco);

        // Interaction por ultimo. _safeTransfer pula a checagem de aprovacao (o contrato esta autorizado
        // pela propria regra de venda) e, como o _safeMint, recusa um contrato comprador que nao sabe
        // receber NFT (ERC721InvalidReceiver): senao o lote ficaria preso nele. _update zera precoVendaNFT.
        _safeTransfer(vendedor, msg.sender, tokenId);
    }

    function atualizarArte(uint256 tokenId, string calldata imageURI, string calldata linkUrl) external {
        if (ownerOf(tokenId) != msg.sender) revert NaoEhODono(); // a arte e do anunciante, nao da faccao
        _validarArte(imageURI, linkUrl);
        Lote storage lote = lotes[tokenId];
        lote.imageURI = imageURI;
        lote.linkUrl = linkUrl;
        emit ArteAtualizada(tokenId, imageURI, linkUrl);
    }

    // =====================================================================
    // Saques: o unico caminho por onde o ETH sai do contrato
    // =====================================================================

    function sacarRecompensas() external nonReentrant {
        uint256 valor = saquesPendentes[msg.sender];           // Checks
        if (valor == 0) revert NadaASacar();
        saquesPendentes[msg.sender] = 0;                         // Effects: zera ANTES de enviar
        (bool ok, ) = payable(msg.sender).call{value: valor}(""); // Interactions
        if (!ok) revert FalhaNoEnvio();
        emit Saque(msg.sender, valor);
    }

    function sacarTesouro() external onlyOwner nonReentrant {
        uint256 valor = saldoTesouro;
        if (valor == 0) revert NadaASacar();
        saldoTesouro = 0;
        address dono = owner(); // lido antes do envio: o evento registra quem de fato recebeu
        (bool ok, ) = payable(dono).call{value: valor}("");
        if (!ok) revert FalhaNoEnvio();
        emit Saque(dono, valor);
    }

    // =====================================================================
    // Preco por zona (cliques contados fora da blockchain; o operador atua como oraculo)
    // =====================================================================

    /// @notice Desligada: sem dono, o tesouro e a troca de operador ficariam travados para sempre.
    function renounceOwnership() public pure override {
        revert NaoAutorizado();
    }

    /// @notice O dono escolhe a carteira operadora (a do job). address(0) desliga o job:
    ///         ninguem assina como o endereco zero, entao ninguem muda precos ate o dono religar.
    function definirOperador(address novoOperador) external onlyOwner {
        operador = novoOperador;
        emit OperadorDefinido(novoOperador);
    }

    /// @notice O operador publica os multiplicadores calculados a partir dos cliques.
    ///         Limites de 1x a 3x, em passos de 0,1x, reduzem o poder do operador; o evento
    ///         deixa tudo auditavel. Vale so para mints futuros: lotes ja mintados nao mudam de preco.
    function setMultiplicadores(uint8[] calldata zonas, uint16[] calldata mults) external somenteOperador {
        if (zonas.length != mults.length) revert ListasDeTamanhoDiferente();
        for (uint256 i = 0; i < zonas.length; i++) {
            if (zonas[i] >= 25) revert ZonaInvalida(zonas[i]);
            uint16 m = mults[i];
            if (m < MULT_MIN || m > MULT_MAX || m % MULT_PASSO != 0) revert MultiplicadorForaDoLimite(m);
            multZona[zonas[i]] = m;
        }
        emit MultiplicadorAtualizado(zonas, mults);
    }

    // =====================================================================
    // Leituras para o frontend (view = de graca quando chamadas de fora)
    // =====================================================================

    function getGrid() external view returns (uint256[400] memory grid) {
        for (uint16 i = 0; i < 400; i++) {
            grid[i] = celulaParaToken[i];
        }
    }

    function getLote(uint256 tokenId) external view returns (Lote memory) {
        _requireOwned(tokenId);
        return lotes[tokenId];
    }

    function getMultiplicadores() external view returns (uint16[25] memory) {
        return multZona;
    }

    /// @notice Lotes de `inicio` em diante, no maximo `quantidade`, para o frontend montar o mural
    ///         em poucas chamadas. Os ids comecam em 1 (inicio 0 vale como 1). Inicio depois do
    ///         ultimo lote, ou quantidade 0, devolve lista vazia em vez de reverter: o frontend
    ///         pede a pagina seguinte sempre que a anterior veio cheia.
    function getLotes(uint256 inicio, uint256 quantidade) external view returns (LoteCompleto[] memory lista) {
        if (inicio == 0) inicio = 1;
        uint256 ultimo = nextTokenId - 1; // nenhum lote e destruido: todo id de 1 a ultimo existe
        if (quantidade == 0 || inicio > ultimo) return lista; // array vazio (tamanho 0)

        uint256 restantes = ultimo - inicio + 1; // sem somar inicio + quantidade: nao estoura com quantidade enorme
        uint256 n = quantidade < restantes ? quantidade : restantes;
        lista = new LoteCompleto[](n);

        for (uint256 i = 0; i < n; i++) {
            uint256 id = inicio + i;
            Lote storage l = lotes[id];
            LoteCompleto memory item = lista[i]; // memory = copia temporaria, some no fim da chamada
            item.tokenId = id;
            item.dono = ownerOf(id);
            item.x = l.x;
            item.y = l.y;
            item.w = l.w;
            item.h = l.h;
            item.faccaoDominante = l.faccaoDominante;
            item.detentorBandeira = l.detentorBandeira;
            item.precoAtualBandeira = l.precoAtualBandeira;
            item.precoVendaNFT = l.precoVendaNFT;
            item.imageURI = l.imageURI;
            item.linkUrl = l.linkUrl;
        }
    }

    /// @notice Tudo o que o painel do frontend precisa numa chamada so.
    /// @dev A ORDEM do retorno e contrato com o frontend (ele desestrutura por posicao).
    ///      Campos futuros (temporada, pool) entram so no FIM.
    function getEstado()
        external
        view
        returns (
            uint256[4] memory placar,           // celulas por faccao; placar[0] sempre 0
            uint256 totalOcupado,
            uint256 tesouro,
            uint16[25] memory multiplicadores,  // basis points por zona
            Faccao lider,                       // Nenhuma (0) em empate no topo ou mapa vazio
            address operadorAtual,
            address donoContrato
        )
    {
        placar = placarFaccoes;      // copia o array do storage para a memoria
        totalOcupado = totalCelulasOcupadas;
        tesouro = saldoTesouro;
        multiplicadores = multZona;
        lider = _faccaoLider();
        operadorAtual = operador;
        donoContrato = owner();
    }

    /// @notice Faccao com mais da metade das celulas ocupadas, depois de 40 celulas no mapa.
    ///         Usa o estado atual: chamada antes de um mint ou conquista, diz se havera imposto.
    function emHegemonia(Faccao faccao) public view returns (bool) {
        return totalCelulasOcupadas >= MIN_CELULAS_HEGEMONIA &&
            placarFaccoes[uint8(faccao)] * 2 > totalCelulasOcupadas;
    }

    /// @notice Metadados do NFT montados na hora, a cada leitura: a imagem e um SVG gerado pelo
    ///         proprio contrato, com moldura na cor da faccao atual. Quando a bandeira muda,
    ///         a cor do NFT muda na carteira sem nenhuma transacao extra.
    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        _requireOwned(tokenId);
        Lote storage l = lotes[tokenId];
        string memory id = Strings.toString(tokenId);
        string memory json = string.concat(
            '{"name":"Lote #', id,
            unicode'","description":"Lote do mural PixelWar DOMINATION. A cor mostra a facção que domina a bandeira.',
            '","external_url":"', l.linkUrl,
            '","image":"data:image/svg+xml;base64,', Base64.encode(bytes(_svg(id, l))),
            '","attributes":', _atributos(l),
            "}"
        );
        return string.concat("data:application/json;base64,", Base64.encode(bytes(json)));
    }

    // =====================================================================
    // Internas
    // =====================================================================

    /// @dev O OpenZeppelin chama _update em toda mudanca de dono (mint, transferencia, venda).
    ///      Mudou de dono = a listagem antiga deixa de valer, e o evento avisa o frontend disso.
    function _update(address to, uint256 tokenId, address auth) internal override returns (address) {
        if (lotes[tokenId].precoVendaNFT != 0) {
            lotes[tokenId].precoVendaNFT = 0;
            emit LoteListadoVenda(tokenId, 0);
        }
        return super._update(to, tokenId, auth);
    }

    function _ocuparCelulas(uint8 x, uint8 y, uint8 w, uint8 h, uint256 tokenId) private {
        for (uint8 dy = 0; dy < h; dy++) {
            for (uint8 dx = 0; dx < w; dx++) {
                uint16 i = _indice(x + dx, y + dy);
                if (celulaParaToken[i] != 0) revert CelulaOcupada(x + dx, y + dy);
                celulaParaToken[i] = tokenId;
            }
        }
    }

    /// @dev Faccao com mais celulas. Empate no topo, ou mapa vazio, da Nenhuma.
    ///      Mesma regra do faccaoLider do frontend (lib/placar.ts).
    function _faccaoLider() internal view returns (Faccao lider) {
        uint256 maior = 0;
        bool empate = false;
        for (uint8 f = 1; f <= 3; f++) {
            uint256 celulas = placarFaccoes[f];
            if (celulas > maior) {
                maior = celulas;
                lider = Faccao(f);
                empate = false;     // passou a frente: o empate anterior era abaixo do topo
            } else if (celulas == maior && celulas > 0) {
                empate = true;
            }
        }
        if (empate) lider = Faccao.Nenhuma;
    }

    /// @dev Faccao em hegemonia paga +50%.
    function _impostoHegemonia(Faccao faccao, uint256 valor) internal view returns (uint256) {
        return emHegemonia(faccao) ? valor / 2 : 0;
    }

    function _indice(uint8 x, uint8 y) internal pure returns (uint16) {
        return uint16(y) * GRID_SIZE + x; // cast antes de multiplicar: 19 * 20 nao cabe em uint8
    }

    function _zona(uint8 x, uint8 y) internal pure returns (uint8) {
        return (y / ZONA_LADO) * 5 + (x / ZONA_LADO); // 5 zonas por linha
    }

    /// @dev imageURI: ate 256 bytes. linkUrl: ate 100 bytes, comeca com https:// e sem espaco
    ///      (impede um "javascript:" no botao "Visitar site"). Imagem vazia e aceita: o front
    ///      mostra um substituto com o numero do lote.
    function _validarRetangulo(uint8 x, uint8 y, uint8 w, uint8 h, Faccao faccao) internal pure {
        if (w == 0 || h == 0 || w > LADO_MAXIMO || h > LADO_MAXIMO) revert TamanhoInvalido();
        // uint16 evita que x + w estoure o limite de 255 do uint8
        if (uint16(x) + w > GRID_SIZE || uint16(y) + h > GRID_SIZE) revert ForaDoGrid();
        if (faccao == Faccao.Nenhuma) revert FaccaoInvalida();
    }

    function _validarArte(string calldata imageURI, string calldata linkUrl) internal pure {
        _validarTexto(bytes(imageURI), MAX_BYTES_IMAGEM, false);

        bytes calldata link = bytes(linkUrl);
        // `||` para no primeiro verdadeiro: com menos de 8 bytes, o corte link[:8] nem e avaliado
        if (link.length < 8 || bytes8(link[:8]) != bytes8("https://")) revert TextoInvalido();
        _validarTexto(link, MAX_BYTES_LINK, true);
    }

    /// @dev Aspas ("), barra invertida (\) e caracteres de controle (abaixo de 0x20, como a
    ///      quebra de linha) quebrariam o JSON do tokenURI.
    function _validarTexto(bytes calldata b, uint256 maximo, bool semEspaco) internal pure {
        if (b.length > maximo) revert TextoInvalido();
        for (uint256 i = 0; i < b.length; i++) {
            bytes1 c = b[i];
            if (c < 0x20 || c == 0x22 || c == 0x5c || (semEspaco && c == 0x20)) revert TextoInvalido();
        }
    }

    // ---------------------------------------------------------------------
    // NFT em SVG (so leitura: tudo aqui roda dentro do tokenURI, que e view)
    // ---------------------------------------------------------------------

    uint256 private constant PX_CELULA = 100;  // cada celula vira 100 unidades do SVG
    uint256 private constant PX_MOLDURA = 12;  // espessura da moldura

    /// @dev Desenho na proporcao W:H: moldura e fundo na cor da faccao, a arte do anunciante
    ///      dentro da moldura e o numero por cima. Se a carteira bloquear a imagem externa,
    ///      a moldura colorida e o numero continuam aparecendo.
    function _svg(string memory id, Lote storage l) internal view returns (string memory) {
        (string memory moldura, string memory fundo) = _cores(l.faccaoDominante);
        string memory miolo = string.concat(
            'x="', Strings.toString(PX_MOLDURA),
            '" y="', Strings.toString(PX_MOLDURA),
            '" width="', Strings.toString(uint256(l.w) * PX_CELULA - 2 * PX_MOLDURA),
            '" height="', Strings.toString(uint256(l.h) * PX_CELULA - 2 * PX_MOLDURA), '"'
        );
        // Sem imageURI, nao ha <image>: o NFT fica so com moldura, fundo e numero
        string memory imagem = bytes(l.imageURI).length == 0
            ? ""
            : string.concat('<image href="', _escaparXml(l.imageURI), '" ', miolo, ' preserveAspectRatio="xMidYMid slice"/>');

        return string.concat(
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ',
            Strings.toString(uint256(l.w) * PX_CELULA), " ", Strings.toString(uint256(l.h) * PX_CELULA), '">',
            '<rect width="100%" height="100%" fill="', moldura, '"/>',
            "<rect ", miolo, ' fill="', fundo, '"/>',
            imagem,
            '<text x="50%" y="50%" text-anchor="middle" dominant-baseline="central" font-family="sans-serif" '
            'font-weight="bold" font-size="28" fill="#fff" stroke="#000" stroke-width="4" paint-order="stroke">#',
            id,
            "</text></svg>"
        );
    }

    /// @dev Atributos que a carteira mostra. A faccao continua sendo o primeiro.
    function _atributos(Lote storage l) internal view returns (string memory) {
        return string.concat(
            unicode'[{"trait_type":"Facção","value":"', _nomeFaccao(l.faccaoDominante),
            unicode'"},{"trait_type":"Área","value":', Strings.toString(uint256(l.w) * l.h),
            unicode'},{"trait_type":"Posição","value":"', Strings.toString(l.x), ",", Strings.toString(l.y),
            '"},{"trait_type":"Tamanho","value":"', Strings.toString(l.w), "x", Strings.toString(l.h),
            '"}]'
        );
    }

    /// @dev Cores provisorias (moldura, fundo). O design visual vem depois.
    function _cores(Faccao f) internal pure returns (string memory moldura, string memory fundo) {
        if (f == Faccao.Vermelha) return ("#d32f2f", "#ffcdd2");
        if (f == Faccao.Azul) return ("#1976d2", "#bbdefb");
        if (f == Faccao.Verde) return ("#388e3c", "#c8e6c9");
        return ("#757575", "#eeeeee");
    }

    /// @dev Troca & < > por entidades XML. Sem isso, uma URL com "&" (ex.: "?a=1&b=2")
    ///      deixaria o SVG invalido. Aspas e barra invertida ja sao barradas em _validarTexto.
    function _escaparXml(string memory texto) internal pure returns (string memory) {
        bytes memory b = bytes(texto);
        uint256 extra = 0;
        for (uint256 i = 0; i < b.length; i++) {
            if (b[i] == 0x26) extra += 4;                       // & vira &amp; (+4 bytes)
            else if (b[i] == 0x3c || b[i] == 0x3e) extra += 3;  // < e > viram &lt; e &gt; (+3)
        }
        if (extra == 0) return texto; // caso comum: nada a trocar

        bytes memory saida = new bytes(b.length + extra); // tamanho exato, calculado antes
        uint256 j = 0;
        for (uint256 i = 0; i < b.length; i++) {
            bytes1 c = b[i];
            if (c == 0x26) j = _escrever(saida, j, "&amp;");
            else if (c == 0x3c) j = _escrever(saida, j, "&lt;");
            else if (c == 0x3e) j = _escrever(saida, j, "&gt;");
            else saida[j++] = c;
        }
        return string(saida);
    }

    /// @dev Copia `trecho` para `saida` a partir da posicao `j` e devolve a proxima posicao livre.
    function _escrever(bytes memory saida, uint256 j, bytes memory trecho) private pure returns (uint256) {
        for (uint256 k = 0; k < trecho.length; k++) {
            saida[j + k] = trecho[k];
        }
        return j + trecho.length;
    }

    function _nomeFaccao(Faccao f) internal pure returns (string memory) {
        if (f == Faccao.Vermelha) return "Vermelha";
        if (f == Faccao.Azul) return "Azul";
        if (f == Faccao.Verde) return "Verde";
        return "Nenhuma";
    }
}
