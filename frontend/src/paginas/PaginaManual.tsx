import type { ReactNode } from "react";
import { Cartao } from "../components/ui/Cartao";
import { nomeRede, CHAIN_ID } from "../config";
import "./Manual.css";

type Secao = { id: string; titulo: string; corpo: ReactNode };

const SECOES: Secao[] = [
  {
    id: "carteira",
    titulo: "Conectar a carteira",
    corpo: (
      <>
        <p>
          Instale a MetaMask, clique em <strong>Conectar carteira</strong> no canto superior direito e aprove o pedido.
          O jogo roda na rede {nomeRede(CHAIN_ID)}; se a carteira estiver em outra, o cabeçalho mostra o aviso e o
          botão de troca.
        </p>
        <p>Sem carteira dá para ver o mural, o placar e o histórico. Para comprar, conquistar ou sacar, conecte.</p>
      </>
    ),
  },
  {
    id: "navegar",
    titulo: "Navegar no mural",
    corpo: (
      <>
        <p>O mural tem 20 × 20 células e abre centralizado. Não há zoom: você move o mural em X e Y.</p>
        <ul>
          <li>Roda do mouse ou trackpad.</li>
          <li>Arrastar com Espaço pressionado, com o botão do meio ou pela margem fora do mural.</li>
          <li>No celular, arraste com um dedo. Segure um instante numa célula livre para começar a seleção.</li>
        </ul>
        <p>
          A barra de baixo troca a camada (Mural, Facções e Mapa de calor) e tem o botão Centralizar. A camada que abre
          primeiro fica nas configurações do menu.
        </p>
      </>
    ),
  },
  {
    id: "comprar",
    titulo: "Comprar uma área",
    corpo: (
      <>
        <p>
          Arraste sobre células livres. Cada lado pode ter até 10 células. Ao soltar, o painel de compra abre à direita
          com o preço por zona e o total confirmado pelo contrato.
        </p>
        <p>
          Informe o endereço da imagem (a prévia já sai pixelada no tamanho da área), escolha a facção da bandeira
          inicial e o link do anunciante, que precisa começar com https://. O lote vira um NFT na sua carteira.
        </p>
        <p>Se a área tiver células com dono, ela fica inválida. Para comprar um lote à venda, abra o lote.</p>
      </>
    ),
  },
  {
    id: "conquistar",
    titulo: "Conquistar uma bandeira",
    corpo: (
      <>
        <p>
          Clique num lote e escolha a facção. A conquista custa 20% a mais que o preço atual da bandeira. O detentor
          anterior recebe 90% desse novo preço e o tesouro fica com o resto.
        </p>
        <p>Conquistar não toma o NFT: a imagem e o link continuam com o dono.</p>
      </>
    ),
  },
  {
    id: "hegemonia",
    titulo: "Hegemonia",
    corpo: (
      <p>
        Com pelo menos 40 células ocupadas, a facção que tem mais da metade delas está em hegemonia e paga +50% de
        imposto ao comprar área ou conquistar bandeira por ela. O imposto vai todo para o tesouro e não muda o preço da
        bandeira. O placar marca a facção com a etiqueta HEGEMONIA +50%.
      </p>
    ),
  },
  {
    id: "zonas",
    titulo: "Preço por zona",
    corpo: (
      <>
        <p>
          Cada célula custa 0,01 ETH vezes o multiplicador da sua zona. São 25 zonas de 4 × 4 células, de 1,0x a 3,0x.
        </p>
        <p>
          Os cliques nos lotes formam o mapa de calor dos últimos 30 dias. Uma vez por dia o preço das zonas é
          recalculado: as mais clicadas ficam mais caras. O multiplicador só afeta a compra de área.
        </p>
      </>
    ),
  },
  {
    id: "vender",
    titulo: "Vender um lote",
    corpo: (
      <>
        <p>
          No modal do seu lote, informe o preço e coloque à venda. Na venda você recebe 95% e o tesouro, 5%. Preço zero
          ou Cancelar listagem tira o lote da venda.
        </p>
        <p>A bandeira não muda na venda. Quem compra o NFT pode trocar a imagem e o link.</p>
      </>
    ),
  },
  {
    id: "sacar",
    titulo: "Sacar",
    corpo: (
      <p>
        Tudo o que você recebe (bandeiras conquistadas de você e vendas dos seus NFTs) fica em Saldo a sacar, abaixo do
        mural. Clique em Sacar para levar o valor para a carteira.
      </p>
    ),
  },
];

export function PaginaManual() {
  return (
    <main className="pagina manual">
      <h1>Manual</h1>
      <div className="manual-corpo">
        <nav className="manual-indice" aria-label="Seções do manual">
          <ol>
            {SECOES.map((secao) => (
              <li key={secao.id}>
                <a href={`#${secao.id}`}>{secao.titulo}</a>
              </li>
            ))}
          </ol>
        </nav>
        <div className="manual-secoes">
          {SECOES.map((secao, i) => (
            <Cartao
              key={secao.id}
              id={secao.id}
              titulo={
                <>
                  <span className="manual-numero num">{String(i + 1).padStart(2, "0")}</span>
                  {secao.titulo}
                </>
              }
            >
              {secao.corpo}
            </Cartao>
          ))}
        </div>
      </div>
    </main>
  );
}
