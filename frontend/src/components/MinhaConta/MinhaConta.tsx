import { meusLotes, minhasBandeiras } from "../../lib/conta";
import { formatarEth, nomeFaccao } from "../../lib/formatar";
import { aguardar, useTransacao } from "../../state/useTransacao";
import { useWeb3 } from "../../state/useWeb3";
import { corFaccao } from "../../tema";
import { AcaoCarteira } from "../comum/AcaoCarteira";
import { Status } from "../comum/Status";

export function MinhaConta({ aoSelecionarLote }: { aoSelecionarLote: (tokenId: number) => void }) {
  const { conta, aSacar, lotes } = useWeb3();
  const { enviando, status, enviar } = useTransacao();

  if (!conta) {
    return (
      <section>
        <h2>Minha conta</h2>
        <p>Conecte a carteira para ver o saldo a sacar, seus lotes e suas bandeiras.</p>
      </section>
    );
  }

  const nfts = meusLotes(lotes, conta);
  const bandeiras = minhasBandeiras(lotes, conta);
  const celulasBandeiras = bandeiras.reduce((soma, l) => soma + l.w * l.h, 0);

  function sacar() {
    const valor = aSacar ?? 0n;
    return enviar(async (contrato, avisar) => {
      avisar("Confirme na MetaMask.");
      const tx = await contrato.sacarRecompensas();
      await aguardar(tx, avisar);
      return `Você sacou ${formatarEth(valor)}.`;
    });
  }

  return (
    <section>
      <h2>Minha conta</h2>

      <h3>Saldo a sacar</h3>
      <p>{aSacar === null ? "Carregando..." : formatarEth(aSacar)}</p>
      <p>Vem das bandeiras conquistadas de você e das vendas dos seus NFTs.</p>
      <div className="acoes">
        <AcaoCarteira>
          <button type="button" onClick={sacar} disabled={enviando || !aSacar}>
            {enviando ? "Sacando..." : "Sacar"}
          </button>
        </AcaoCarteira>
      </div>
      <Status status={status} />

      <h3>Meus lotes ({nfts.length})</h3>
      {nfts.length === 0 ? (
        <p>Você ainda não tem NFT de lote.</p>
      ) : (
        <ul>
          {nfts.map((l) => (
            <li key={l.tokenId}>
              <button type="button" onClick={() => aoSelecionarLote(l.tokenId)}>
                Lote #{l.tokenId}
              </button>{" "}
              {l.w}×{l.h} · <span style={{ color: corFaccao[l.faccao] }}>{nomeFaccao(l.faccao)}</span>
              {l.precoVenda > 0n && ` · à venda por ${formatarEth(l.precoVenda)}`}
            </li>
          ))}
        </ul>
      )}

      <h3>Minhas bandeiras ({bandeiras.length})</h3>
      {bandeiras.length === 0 ? (
        <p>Você não detém nenhuma bandeira.</p>
      ) : (
        <>
          <ul>
            {bandeiras.map((l) => (
              <li key={l.tokenId}>
                <button type="button" onClick={() => aoSelecionarLote(l.tokenId)}>
                  Lote #{l.tokenId}
                </button>{" "}
                <span style={{ color: corFaccao[l.faccao] }}>{nomeFaccao(l.faccao)}</span> · {l.w * l.h} células ·
                bandeira {formatarEth(l.precoBandeira)}
              </li>
            ))}
          </ul>
          <p>Total: {celulasBandeiras} células sob suas bandeiras.</p>
        </>
      )}
    </section>
  );
}
