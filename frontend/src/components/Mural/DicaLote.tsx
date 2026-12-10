import { encurtarEndereco, formatarEth, nomeFaccao } from "../../lib/formatar";
import { CELULA_PX, LADO_MURAL } from "../../lib/palco";
import { previaConquista } from "../../lib/precos";
import type { EstadoJogo, Lote } from "../../web3/leitura";
import { FormaFaccao } from "../ui/FormaFaccao";

const LARGURA = 232;

export function proximaConquista(lote: Lote, jogo: EstadoJogo | null): bigint | null {
  if (!jogo) return null;
  const totais = [1, 2, 3]
    .filter((f) => f !== lote.faccao)
    .map((f) => previaConquista(lote.precoBandeira, f, jogo.placar, jogo.totalOcupado).total);
  return totais.reduce((menor, t) => (t < menor ? t : menor));
}

type Props = {
  lote: Lote;
  celula: { x: number; y: number };
  jogo: EstadoJogo | null;
  oculto: boolean;
};

export function DicaLote({ lote, celula, jogo, oculto }: Props) {
  const direita = (celula.x + 1) * CELULA_PX + 12;
  const x = direita + LARGURA > LADO_MURAL ? celula.x * CELULA_PX - LARGURA - 12 : direita;
  const y = Math.min(celula.y * CELULA_PX, LADO_MURAL - 170);
  const proxima = proximaConquista(lote, jogo);

  return (
    <div className="dica-lote" style={{ left: x, top: Math.max(0, y), width: LARGURA }} aria-hidden="true">
      <div className="dica-lote-topo">
        {!oculto && lote.imageURI && <img src={lote.imageURI} alt="" />}
        <div>
          <div className="dica-lote-numero num">LOTE #{lote.tokenId}</div>
          <div className="dica-lote-faccao">
            <FormaFaccao faccao={lote.faccao} />
            {nomeFaccao(lote.faccao)}
          </div>
        </div>
      </div>
      <dl>
        <dt>Dono</dt>
        <dd className="num">{encurtarEndereco(lote.dono)}</dd>
        <dt>Bandeira</dt>
        <dd className="num">{formatarEth(lote.precoBandeira)}</dd>
        {proxima !== null && (
          <>
            <dt>Próxima conquista</dt>
            <dd className="num">{formatarEth(proxima)}</dd>
          </>
        )}
      </dl>
    </div>
  );
}
