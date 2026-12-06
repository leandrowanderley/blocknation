import { useState } from "react";
import { LOTES_OCULTOS } from "../../config/ocultos";
import { encurtarEndereco, formatarEth, nomeFaccao } from "../../lib/formatar";
import { useWeb3 } from "../../state/useWeb3";
import { corFaccao } from "../../tema";
import { CompraNFT } from "./CompraNFT";
import { ConquistaBandeira } from "./ConquistaBandeira";
import { EditarArte } from "./EditarArte";
import { VendaNFT } from "./VendaNFT";

type Props = {
  tokenId: number;
  aoFechar: () => void;
};

function mesmoEndereco(a: string | null, b: string) {
  return !!a && a.toLowerCase() === b.toLowerCase();
}

export function PainelLote({ tokenId, aoFechar }: Props) {
  const { lotes, conta } = useWeb3();
  const [aviso, setAviso] = useState<string | null>(null);

  const lote = lotes.find((l) => l.tokenId === tokenId);
  if (!lote) {
    return (
      <>
        <p>Lote #{tokenId} não encontrado.</p>
        <button onClick={aoFechar}>Fechar</button>
      </>
    );
  }

  const oculto = LOTES_OCULTOS.includes(lote.tokenId);
  const linkSeguro = lote.linkUrl.startsWith("https://");
  const souDono = mesmoEndereco(conta, lote.dono);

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
          {souDono && " (você)"}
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

      <ConquistaBandeira lote={lote} />
      {aviso && <p className="sucesso">{aviso}</p>}
      {souDono && <VendaNFT lote={lote} />}
      {souDono && <EditarArte lote={lote} />}
      {!souDono && lote.precoVenda > 0n && <CompraNFT lote={lote} aoComprar={setAviso} />}

      <div className="acoes">
        <button type="button" onClick={aoFechar}>
          Fechar
        </button>
      </div>
    </>
  );
}
