import { useState, type FormEvent } from "react";
import { erroImagem, erroLink } from "../../lib/validacao";
import { aguardar, useTransacao } from "../../state/useTransacao";
import type { Lote } from "../../web3/leitura";
import { AcaoCarteira } from "../comum/AcaoCarteira";
import { Status } from "../comum/Status";

export function EditarArte({ lote }: { lote: Lote }) {
  const { enviando, status, enviar } = useTransacao();
  const [imagem, setImagem] = useState(lote.imageURI);
  const [link, setLink] = useState(lote.linkUrl);
  const [tentou, setTentou] = useState(false);

  const problemaImagem = erroImagem(imagem);
  const problemaLink = erroLink(link);
  const mudou = imagem !== lote.imageURI || link !== lote.linkUrl;

  async function salvar(evento: FormEvent) {
    evento.preventDefault();
    setTentou(true);
    if (problemaImagem || problemaLink) return;
    await enviar(async (contrato, avisar) => {
      avisar("Confirme na MetaMask.");
      const tx = await contrato.atualizarArte(lote.tokenId, imagem, link);
      await aguardar(tx, avisar);
      return `Imagem e link do lote #${lote.tokenId} atualizados.`;
    });
  }

  return (
    <form onSubmit={salvar} noValidate>
      <fieldset disabled={enviando}>
        <legend>Editar imagem e link</legend>
        <label>
          Endereço da imagem
          <input value={imagem} onChange={(e) => setImagem(e.target.value)} />
        </label>
        {tentou && problemaImagem && <p className="erro">{problemaImagem}</p>}
        {!problemaImagem && imagem !== lote.imageURI && (
          <img
            key={imagem}
            className="previa-imagem"
            src={imagem}
            alt="Prévia da nova imagem"
            onError={(e) => (e.currentTarget.hidden = true)}
          />
        )}
        <label>
          Link do anunciante
          <input value={link} onChange={(e) => setLink(e.target.value)} />
        </label>
        {tentou && problemaLink && <p className="erro">{problemaLink}</p>}
      </fieldset>
      <div className="acoes">
        <AcaoCarteira>
          <button type="submit" disabled={enviando || !mudou}>
            Salvar
          </button>
        </AcaoCarteira>
      </div>
      <Status status={status} />
    </form>
  );
}
