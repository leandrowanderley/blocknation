import { useState, type FormEvent } from "react";
import { formatarEth, nomeFaccao } from "../../lib/formatar";
import { previaConquista } from "../../lib/precos";
import { aguardar, useTransacao } from "../../state/useTransacao";
import { useWeb3 } from "../../state/useWeb3";
import { corFaccao } from "../../tema";
import type { Lote } from "../../web3/leitura";
import { AcaoCarteira } from "../comum/AcaoCarteira";
import { Status } from "../comum/Status";

export function ConquistaBandeira({ lote }: { lote: Lote }) {
  const { jogo } = useWeb3();
  const { enviando, status, enviar } = useTransacao();
  const [escolha, setEscolha] = useState<number | null>(null);

  const outras = [1, 2, 3].filter((f) => f !== lote.faccao);
  const novaFaccao = escolha !== null && escolha !== lote.faccao ? escolha : outras[0];
  const previa = jogo ? previaConquista(lote.precoBandeira, novaFaccao, jogo.placar, jogo.totalOcupado) : null;

  async function conquistar(evento: FormEvent) {
    evento.preventDefault();
    await enviar(async (contrato, avisar) => {
      avisar("Conferindo o preço no contrato...");
      const [, total]: [bigint, bigint] = await contrato.precoConquista(lote.tokenId, novaFaccao);
      avisar(`Confirme o pagamento de ${formatarEth(total)} na MetaMask.`);
      const tx = await contrato.conquistarBandeira(lote.tokenId, novaFaccao, { value: total });
      await aguardar(tx, avisar);
      return `A bandeira do lote #${lote.tokenId} agora é da ${nomeFaccao(novaFaccao)}.`;
    });
  }

  return (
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
      </div>
      <Status status={status} />
    </form>
  );
}
