import { useState, type FormEvent } from "react";
import { formatarEth, nomeCurtoFaccao, nomeFaccao } from "../../lib/formatar";
import { emHegemonia } from "../../lib/precos";
import { aguardar, useTransacao } from "../../state/useTransacao";
import { usePrecoConquista } from "../../state/usePrecoConquista";
import { useWeb3 } from "../../state/useWeb3";
import type { Lote } from "../../web3/leitura";
import { AcaoCarteira } from "../comum/AcaoCarteira";
import { OpcaoFaccao } from "../comum/OpcaoFaccao";
import { Status } from "../comum/Status";
import { Botao } from "../ui/Botao";
import { Segmentado } from "../ui/Segmentado";

export function Conquista({ lote }: { lote: Lote }) {
  const { jogo } = useWeb3();
  const { enviando, status, enviar } = useTransacao();
  const outras = [1, 2, 3].filter((f) => f !== lote.faccao);
  const [escolha, setEscolha] = useState(outras[0]);
  const faccao = escolha === lote.faccao ? outras[0] : escolha;
  const preco = usePrecoConquista(lote, faccao, jogo);

  async function conquistar(evento: FormEvent) {
    evento.preventDefault();
    await enviar(async (contrato, avisar) => {
      avisar("Conferindo o preço no contrato...");
      const [, total]: [bigint, bigint] = await contrato.precoConquista(lote.tokenId, faccao);
      avisar(`Confirme o pagamento de ${formatarEth(total)} na MetaMask.`);
      const tx = await contrato.conquistarBandeira(lote.tokenId, faccao, { value: total });
      await aguardar(tx, avisar);
      return `A bandeira do lote #${lote.tokenId} agora é da ${nomeFaccao(faccao)}.`;
    });
  }

  return (
    <form className="conquista" onSubmit={conquistar}>
      <h3>Conquistar a bandeira</h3>
      <Segmentado
        rotulo="Facção que vai conquistar"
        largo
        valor={faccao}
        aoMudar={setEscolha}
        opcoes={[1, 2, 3].map((f) => ({
          valor: f,
          rotulo: <OpcaoFaccao faccao={f} hegemonia={!!jogo && emHegemonia(f, jogo.placar, jogo.totalOcupado)} />,
          desabilitado: f === lote.faccao || enviando,
          titulo: f === lote.faccao ? "Facção atual do lote" : undefined,
        }))}
      />

      {preco && (
        <dl className="divisao">
          <dt>Detentor atual · 90%</dt>
          <dd className="num">{formatarEth(preco.detentor)}</dd>
          <dt>Tesouro · 10%</dt>
          <dd className="num">{formatarEth(preco.tesouro)}</dd>
          {preco.imposto > 0n && (
            <>
              <dt>Imposto de hegemonia · +50%</dt>
              <dd className="num">{formatarEth(preco.imposto)}</dd>
            </>
          )}
          <dt className="divisao-total">Total</dt>
          <dd className="divisao-total num">{formatarEth(preco.total)}</dd>
        </dl>
      )}
      <p className="nota">Conquistar não toma o NFT: a imagem e o link continuam com o dono.</p>

      <AcaoCarteira>
        <Botao type="submit" variante="principal" largo disabled={enviando || !preco}>
          {enviando
            ? "Conquistando..."
            : `Conquistar para ${nomeCurtoFaccao(faccao)}${preco ? ` · ${formatarEth(preco.total)}` : ""}`}
        </Botao>
      </AcaoCarteira>
      <Status status={status} />
    </form>
  );
}
