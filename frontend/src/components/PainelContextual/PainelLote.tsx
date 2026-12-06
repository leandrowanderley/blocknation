import { useState, type FormEvent } from "react";
import { LOTES_OCULTOS } from "../../config/ocultos";
import { encurtarEndereco, formatarEth, nomeFaccao } from "../../lib/formatar";
import { previaConquista } from "../../lib/precos";
import { aguardar, useTransacao } from "../../state/useTransacao";
import { useWeb3 } from "../../state/useWeb3";
import { corFaccao } from "../../tema";
import { AcaoCarteira } from "../comum/AcaoCarteira";
import { Status } from "../comum/Status";

type Props = {
  tokenId: number;
  aoFechar: () => void;
};

function mesmoEndereco(a: string | null, b: string) {
  return !!a && a.toLowerCase() === b.toLowerCase();
}

export function PainelLote({ tokenId, aoFechar }: Props) {
  const { lotes, conta, jogo } = useWeb3();
  const { enviando, status, enviar } = useTransacao();
  const [escolha, setEscolha] = useState<number | null>(null);

  const lote = lotes.find((l) => l.tokenId === tokenId);
  if (!lote) {
    return (
      <>
        <p>Lote #{tokenId} não encontrado.</p>
        <button onClick={aoFechar}>Fechar</button>
      </>
    );
  }

  const outras = [1, 2, 3].filter((f) => f !== lote.faccao);
  const novaFaccao = escolha !== null && escolha !== lote.faccao ? escolha : outras[0];
  const previa = jogo ? previaConquista(lote.precoBandeira, novaFaccao, jogo.placar, jogo.totalOcupado) : null;
  const oculto = LOTES_OCULTOS.includes(lote.tokenId);
  const linkSeguro = lote.linkUrl.startsWith("https://");

  async function conquistar(evento: FormEvent) {
    evento.preventDefault();
    await enviar(async (contrato, avisar) => {
      avisar("Conferindo o preço no contrato...");
      const [, total]: [bigint, bigint] = await contrato.precoConquista(tokenId, novaFaccao);
      avisar(`Confirme o pagamento de ${formatarEth(total)} na MetaMask.`);
      const tx = await contrato.conquistarBandeira(tokenId, novaFaccao, { value: total });
      await aguardar(tx, avisar);
      return `A bandeira do lote #${tokenId} agora é da ${nomeFaccao(novaFaccao)}.`;
    });
  }

  return (
    <>
      <h3>Lote #{lote.tokenId}</h3>
      {oculto ? (
        <p>Imagem oculta pela moderação.</p>
      ) : (
        lote.imageURI && (
          <img
            key={lote.imageURI}
            className="previa-imagem"
            src={lote.imageURI}
            alt={`Imagem do lote #${lote.tokenId}`}
            onError={(e) => (e.currentTarget.hidden = true)}
          />
        )
      )}

      <dl className="dados-lote">
        <dt>Área</dt>
        <dd>
          {lote.w}×{lote.h} em ({lote.x}, {lote.y}) · {lote.w * lote.h} células
        </dd>
        <dt>Bandeira</dt>
        <dd style={{ color: corFaccao[lote.faccao] }}>{nomeFaccao(lote.faccao)}</dd>
        <dt>Dono do NFT</dt>
        <dd title={lote.dono}>
          {encurtarEndereco(lote.dono)}
          {mesmoEndereco(conta, lote.dono) && " (você)"}
        </dd>
        <dt>Detentor da bandeira</dt>
        <dd title={lote.detentor}>
          {encurtarEndereco(lote.detentor)}
          {mesmoEndereco(conta, lote.detentor) && " (você)"}
        </dd>
        <dt>Preço da bandeira</dt>
        <dd>{formatarEth(lote.precoBandeira)}</dd>
        <dt>Venda do NFT</dt>
        <dd>{lote.precoVenda > 0n ? `À venda por ${formatarEth(lote.precoVenda)}` : "Não está à venda"}</dd>
        <dt>Site</dt>
        <dd>
          {linkSeguro ? (
            <a href={lote.linkUrl} target="_blank" rel="noopener noreferrer">
              Visitar site
            </a>
          ) : (
            "Link inválido"
          )}
        </dd>
      </dl>

      <form onSubmit={conquistar}>
        <fieldset disabled={enviando}>
          <legend>Conquistar a bandeira</legend>
          {outras.map((f) => (
            <label key={f} style={{ color: corFaccao[f] }}>
              <input type="radio" name="nova-faccao" checked={novaFaccao === f} onChange={() => setEscolha(f)} />{" "}
              {nomeFaccao(f)}
            </label>
          ))}
        </fieldset>

        {previa && (
          <p>
            Paga {formatarEth(previa.total)}
            {previa.imposto && ` (${formatarEth(previa.base)} + 50% de imposto de hegemonia)`}. O detentor atual recebe{" "}
            {formatarEth(previa.detentor)} e o tesouro, {formatarEth(previa.tesouro)}. O NFT continua com o dono.
          </p>
        )}

        <div className="acoes">
          <AcaoCarteira>
            <button type="submit" disabled={enviando}>
              {enviando ? "Conquistando..." : `Conquistar${previa ? ` por ${formatarEth(previa.total)}` : ""}`}
            </button>
          </AcaoCarteira>
          <button type="button" onClick={aoFechar} disabled={enviando}>
            Fechar
          </button>
        </div>
        <Status status={status} />
      </form>
    </>
  );
}
