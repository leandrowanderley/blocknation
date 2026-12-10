import { Link } from "react-router-dom";
import { meusLotes, minhasBandeiras } from "../../lib/conta";
import { formatarEth } from "../../lib/formatar";
import { aguardar, useTransacao } from "../../state/useTransacao";
import { useWeb3 } from "../../state/useWeb3";
import type { Lote } from "../../web3/leitura";
import { AcaoCarteira } from "../comum/AcaoCarteira";
import { Status } from "../comum/Status";
import { Botao } from "../ui/Botao";
import { Cartao } from "../ui/Cartao";
import { FormaFaccao } from "../ui/FormaFaccao";
import "./Saldo.css";

function ListaLotes({ lotes, vazio, aoAbrir }: { lotes: Lote[]; vazio: string; aoAbrir: (id: number) => void }) {
  if (lotes.length === 0) return <p className="nota">{vazio}</p>;
  return (
    <ul className="lista-lotes">
      {lotes.map((l) => (
        <li key={l.tokenId}>
          <button type="button" className="chip" onClick={() => aoAbrir(l.tokenId)}>
            <FormaFaccao faccao={l.faccao} />
            <span className="num">#{l.tokenId}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export function Saldo({ aoAbrirLote }: { aoAbrirLote: (tokenId: number) => void }) {
  const { carteira, conta, aSacar, lotes, conectar, conectando } = useWeb3();
  const { enviando, status, enviar } = useTransacao();

  if (!conta) {
    return (
      <Cartao titulo="Saldo a sacar" className="saldo">
        <p className="nota">
          Conecte a carteira para ver quanto você tem a receber, seus lotes e as bandeiras que você detém.
        </p>
        {carteira ? (
          <Botao variante="principal" onClick={conectar} disabled={conectando}>
            {conectando ? "Conectando..." : "Conectar carteira"}
          </Botao>
        ) : (
          <a className="botao botao-secundario" href="https://metamask.io/download/" target="_blank" rel="noreferrer">
            Instalar MetaMask
          </a>
        )}
      </Cartao>
    );
  }

  const nfts = meusLotes(lotes, conta);
  const bandeiras = minhasBandeiras(lotes, conta);
  const celulas = bandeiras.reduce((soma, l) => soma + l.w * l.h, 0);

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
    <Cartao titulo="Saldo a sacar" className="saldo" acao={<Link to="/historico?meus=1">Meu histórico</Link>}>
      <p className="saldo-valor num">{aSacar === null ? "..." : formatarEth(aSacar)}</p>
      <p className="nota">Vem das bandeiras conquistadas de você e das vendas dos seus NFTs.</p>
      <AcaoCarteira>
        <Botao variante="principal" onClick={sacar} disabled={enviando || !aSacar}>
          {enviando ? "Sacando..." : "Sacar"}
        </Botao>
      </AcaoCarteira>
      <Status status={status} />

      <h3 className="subtitulo">Meus lotes · {nfts.length}</h3>
      <ListaLotes lotes={nfts} vazio="Você ainda não tem NFT de lote." aoAbrir={aoAbrirLote} />

      <h3 className="subtitulo">
        Minhas bandeiras · {bandeiras.length}
        {celulas > 0 && <span className="nota"> · {celulas} células</span>}
      </h3>
      <ListaLotes lotes={bandeiras} vazio="Você não detém nenhuma bandeira." aoAbrir={aoAbrirLote} />
    </Cartao>
  );
}
