import { LOTES_OCULTOS } from "../../config/ocultos";
import { formatarEth, nomeCurtoFaccao } from "../../lib/formatar";
import { useWeb3 } from "../../state/useWeb3";
import { Botao } from "../ui/Botao";
import { Cartao } from "../ui/Cartao";
import { FormaFaccao } from "../ui/FormaFaccao";
import "./AVenda.css";

export function AVenda({ aoAbrirLote }: { aoAbrirLote: (tokenId: number) => void }) {
  const { lotes } = useWeb3();
  const aVenda = lotes.filter((l) => l.precoVenda > 0n).sort((a, b) => (a.precoVenda < b.precoVenda ? -1 : 1));

  return (
    <Cartao titulo="À venda" className="a-venda" acao={<span className="nota num">{aVenda.length} lotes</span>}>
      {aVenda.length === 0 ? (
        <p className="nota">Nenhum lote à venda agora.</p>
      ) : (
        <ul className="grade-venda">
          {aVenda.map((l) => (
            <li key={l.tokenId} className="card-venda">
              <div className="card-venda-imagem">
                {LOTES_OCULTOS.includes(l.tokenId) || !l.imageURI ? (
                  <span className="num">#{l.tokenId}</span>
                ) : (
                  <img src={l.imageURI} alt="" loading="lazy" />
                )}
              </div>
              <div className="card-venda-dados">
                <span className="num">#{l.tokenId}</span>
                <span className="card-venda-faccao">
                  <FormaFaccao faccao={l.faccao} />
                  {nomeCurtoFaccao(l.faccao)}
                </span>
                <span className="nota num">
                  {l.w}×{l.h}
                </span>
              </div>
              <div className="card-venda-rodape">
                <span className="num preco-venda">{formatarEth(l.precoVenda)}</span>
                <Botao onClick={() => aoAbrirLote(l.tokenId)}>Ver lote</Botao>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Cartao>
  );
}
