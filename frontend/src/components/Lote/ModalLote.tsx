import { Link } from "react-router-dom";
import { LOTES_OCULTOS } from "../../config/ocultos";
import { dominio, encurtarEndereco, formatarEth, nomeFaccao } from "../../lib/formatar";
import { useWeb3 } from "../../state/useWeb3";
import { Botao } from "../ui/Botao";
import { FormaFaccao } from "../ui/FormaFaccao";
import { Modal } from "../ui/Modal";
import { CompraNFT } from "./CompraNFT";
import { Conquista } from "./Conquista";
import { EditarArte } from "./EditarArte";
import { VendaNFT } from "./VendaNFT";
import "./Lote.css";

function mesmoEndereco(a: string | null, b: string) {
  return !!a && a.toLowerCase() === b.toLowerCase();
}

function Endereco({ endereco, conta }: { endereco: string; conta: string | null }) {
  return (
    <span className="num" title={endereco}>
      {encurtarEndereco(endereco)}
      {mesmoEndereco(conta, endereco) && <span className="voce"> (você)</span>}
    </span>
  );
}

export function ModalLote({ tokenId, aoFechar }: { tokenId: number; aoFechar: () => void }) {
  const { lotes, conta } = useWeb3();
  const lote = lotes.find((l) => l.tokenId === tokenId);

  if (!lote) {
    return (
      <Modal rotulo={`Lote #${tokenId}`} aoFechar={aoFechar}>
        <div className="lote-vazio">
          <p>Lote #{tokenId} não encontrado.</p>
          <Botao onClick={aoFechar}>Fechar</Botao>
        </div>
      </Modal>
    );
  }

  const oculto = LOTES_OCULTOS.includes(lote.tokenId);
  const linkSeguro = lote.linkUrl.startsWith("https://");
  const souDono = mesmoEndereco(conta, lote.dono);

  return (
    <Modal rotulo={`Lote #${lote.tokenId}`} aoFechar={aoFechar}>
      <header className="lote-topo">
        <div className="lote-imagem">
          {oculto || !lote.imageURI ? (
            <span className="num">#{lote.tokenId}</span>
          ) : (
            <img src={lote.imageURI} alt={`Imagem do lote #${lote.tokenId}`} />
          )}
        </div>
        <div className="lote-titulo">
          <span className="lote-numero num">LOTE #{lote.tokenId}</span>
          <h2>{oculto ? "Imagem oculta pela moderação" : dominio(lote.linkUrl)}</h2>
          <p className="lote-medidas num">
            {lote.w}×{lote.h} · ({lote.x}, {lote.y}) · {lote.w * lote.h} células
          </p>
        </div>
        <button type="button" className="botao-fechar" onClick={aoFechar} aria-label="Fechar">
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </button>
      </header>

      <div className="lote-colunas">
        <section className="lote-coluna">
          <h3>Anúncio · NFT</h3>
          <dl className="lote-dados">
            <dt>Dono</dt>
            <dd>
              <Endereco endereco={lote.dono} conta={conta} />
            </dd>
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
            <dt>Venda</dt>
            <dd className={lote.precoVenda > 0n ? "num preco-venda" : undefined}>
              {lote.precoVenda > 0n ? formatarEth(lote.precoVenda) : "Não está à venda"}
            </dd>
          </dl>
        </section>

        <section className="lote-coluna">
          <h3>Bandeira</h3>
          <dl className="lote-dados">
            <dt>Facção</dt>
            <dd className="lote-faccao">
              <FormaFaccao faccao={lote.faccao} />
              {nomeFaccao(lote.faccao)}
            </dd>
            <dt>Detentor</dt>
            <dd>
              <Endereco endereco={lote.detentor} conta={conta} />
            </dd>
            <dt>Preço atual</dt>
            <dd className="num">{formatarEth(lote.precoBandeira)}</dd>
          </dl>
        </section>
      </div>

      <div className="lote-acoes">
        <Conquista lote={lote} />
        {!souDono && lote.precoVenda > 0n && <CompraNFT lote={lote} />}
        {souDono && <VendaNFT lote={lote} />}
        {souDono && <EditarArte lote={lote} />}
      </div>

      <footer className="lote-rodape">
        <Link to={`/historico?lote=${lote.tokenId}`}>Histórico do lote</Link>
      </footer>
    </Modal>
  );
}
