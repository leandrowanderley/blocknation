import { useMemo, useState, type FormEvent } from "react";
import { formatarEth, formatarMultiplicador, nomeCurtoFaccao, nomeFaccao } from "../../lib/formatar";
import { mapaDeCelulas, problemaDaSelecao, type Retangulo } from "../../lib/mural";
import { emHegemonia, precoPorZona } from "../../lib/precos";
import { erroImagem, erroLink } from "../../lib/validacao";
import { usePrecoMint } from "../../state/usePrecoMint";
import { aguardar, useTransacao } from "../../state/useTransacao";
import { useWeb3 } from "../../state/useWeb3";
import { AcaoCarteira } from "../comum/AcaoCarteira";
import { Status } from "../comum/Status";
import { Botao } from "../ui/Botao";
import { FormaFaccao } from "../ui/FormaFaccao";
import { PainelFlutuante } from "../ui/PainelFlutuante";
import { Segmentado } from "../ui/Segmentado";
import { PreviaPixelada } from "./PreviaPixelada";
import "./CompraArea.css";

type Props = {
  area: Retangulo;
  aoFechar: () => void;
  aoConcluir: (tokenId: number | null) => void;
};

export function PainelCompra({ area, aoFechar, aoConcluir }: Props) {
  const { jogo, lotes } = useWeb3();
  const { enviando, status, enviar } = useTransacao();
  const [faccao, setFaccao] = useState(1);
  const [imagem, setImagem] = useState("");
  const [link, setLink] = useState("https://");
  const [tentou, setTentou] = useState(false);

  const mapa = useMemo(() => mapaDeCelulas(lotes), [lotes]);
  const problema = problemaDaSelecao(area, mapa);
  const preco = usePrecoMint(area, faccao, jogo, !problema);
  const zonas = jogo && !problema ? precoPorZona(area, jogo.multiplicadores) : [];
  const hegemonia = !!jogo && emHegemonia(faccao, jogo.placar, jogo.totalOcupado);
  const problemaImagem = erroImagem(imagem);
  const problemaLink = erroLink(link);

  async function comprar(evento: FormEvent) {
    evento.preventDefault();
    setTentou(true);
    if (problema || problemaImagem || problemaLink) return;
    let novo: number | null = null;
    const mensagem = await enviar(async (contrato, avisar) => {
      avisar("Conferindo o preço no contrato...");
      const [, total]: [bigint, bigint] = await contrato.precoMint(area.x, area.y, area.w, area.h, faccao);
      avisar(`Confirme o pagamento de ${formatarEth(total)} na MetaMask.`);
      const tx = await contrato.mintarLote(area.x, area.y, area.w, area.h, faccao, imagem, link, { value: total });
      const recibo = await aguardar(tx, avisar);
      const log = recibo?.logs
        .map((l) => contrato.interface.parseLog(l))
        .find((l) => l?.name === "LoteMintado");
      novo = log ? Number(log.args.tokenId) : null;
      return novo ? `Lote #${novo} comprado.` : "Lote comprado.";
    });
    if (mensagem) aoConcluir(novo);
  }

  return (
    <PainelFlutuante rotulo="Comprar área" aoFechar={aoFechar}>
      <header className="compra-topo">
        <div>
          <h2>Comprar área</h2>
          <p className="num compra-medidas">
            {area.w}×{area.h} · ({area.x}, {area.y}) · {area.w * area.h} células
          </p>
        </div>
        <button type="button" className="botao-fechar" onClick={aoFechar} aria-label="Fechar painel de compra">
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </button>
      </header>

      {problema ? (
        <div className="compra-corpo">
          <p className="erro" role="alert">
            {problema}
          </p>
          <p className="nota">Arraste de novo sobre células livres para escolher outra área.</p>
        </div>
      ) : (
        <form className="compra-corpo" onSubmit={comprar} noValidate>
          <section>
            <h3>Preço por zona</h3>
            <table className="tabela-zonas">
              <thead>
                <tr>
                  <th scope="col">Zona</th>
                  <th scope="col">Células</th>
                  <th scope="col">Mult.</th>
                  <th scope="col">Subtotal</th>
                </tr>
              </thead>
              <tbody className="num">
                {zonas.map((z) => (
                  <tr key={z.zona}>
                    <td>{z.zona}</td>
                    <td>{z.celulas}</td>
                    <td>{formatarMultiplicador(z.multiplicador)}</td>
                    <td>{formatarEth(z.subtotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {preco && (
              <dl className="divisao">
                {preco.total > preco.base && (
                  <>
                    <dt>Imposto de hegemonia · +50%</dt>
                    <dd className="num">{formatarEth(preco.total - preco.base)}</dd>
                  </>
                )}
                <dt className="divisao-total">Total{preco.confirmado ? "" : " (prévia)"}</dt>
                <dd className="divisao-total num">{formatarEth(preco.total)}</dd>
              </dl>
            )}
          </section>

          <label className="campo">
            <span>Endereço da imagem</span>
            <input
              value={imagem}
              onChange={(e) => setImagem(e.target.value)}
              placeholder="/lotes/google.svg ou https://..."
              disabled={enviando}
            />
          </label>
          {tentou && problemaImagem && <p className="erro">{problemaImagem}</p>}
          {!problemaImagem && <PreviaPixelada key={imagem} src={imagem} w={area.w} h={area.h} />}

          <div className="campo">
            <span>Facção</span>
            <Segmentado
              rotulo="Facção da bandeira inicial"
              largo
              valor={faccao}
              aoMudar={setFaccao}
              opcoes={[1, 2, 3].map((f) => ({
                valor: f,
                rotulo: (
                  <>
                    <FormaFaccao faccao={f} />
                    {nomeCurtoFaccao(f)}
                  </>
                ),
                desabilitado: enviando,
              }))}
            />
          </div>
          {hegemonia && (
            <p className="aviso-hegemonia">
              A {nomeFaccao(faccao)} está em hegemonia: paga +50% de imposto. Escolher outra facção sai mais barato.
            </p>
          )}

          <label className="campo">
            <span>Link do anunciante</span>
            <input value={link} onChange={(e) => setLink(e.target.value)} disabled={enviando} />
          </label>
          {tentou && problemaLink && <p className="erro">{problemaLink}</p>}

          <AcaoCarteira>
            <Botao type="submit" variante="principal" largo disabled={enviando}>
              {enviando ? "Comprando..." : `Comprar área${preco ? ` · ${formatarEth(preco.total)}` : ""}`}
            </Botao>
          </AcaoCarteira>
          <Status status={status} />
        </form>
      )}
    </PainelFlutuante>
  );
}
