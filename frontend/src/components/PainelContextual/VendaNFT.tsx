import { useState, type FormEvent } from "react";
import { formatarEth } from "../../lib/formatar";
import { divisaoVenda, lerPrecoEth } from "../../lib/mercado";
import { aguardar, useTransacao } from "../../state/useTransacao";
import type { Lote } from "../../web3/leitura";
import { AcaoCarteira } from "../comum/AcaoCarteira";
import { Status } from "../comum/Status";

export function VendaNFT({ lote }: { lote: Lote }) {
  const { enviando, status, enviar } = useTransacao();
  const [texto, setTexto] = useState("");
  const [tentou, setTentou] = useState(false);

  const lido = lerPrecoEth(texto);
  const divisao = "valor" in lido ? divisaoVenda(lido.valor) : null;
  const aVenda = lote.precoVenda > 0n;

  function listar(preco: bigint) {
    return enviar(async (contrato, avisar) => {
      avisar("Confirme na MetaMask.");
      const tx = await contrato.listarLoteParaVenda(lote.tokenId, preco);
      await aguardar(tx, avisar);
      return preco === 0n
        ? `Lote #${lote.tokenId} saiu da venda.`
        : `Lote #${lote.tokenId} à venda por ${formatarEth(preco)}.`;
    });
  }

  async function aoEnviar(evento: FormEvent) {
    evento.preventDefault();
    setTentou(true);
    if ("valor" in lido && (await listar(lido.valor))) {
      setTexto("");
      setTentou(false);
    }
  }

  return (
    <form onSubmit={aoEnviar} noValidate>
      <fieldset disabled={enviando}>
        <legend>Vender o NFT</legend>
        <p>{aVenda ? `À venda por ${formatarEth(lote.precoVenda)}.` : "Não está à venda."}</p>
        <label>
          {aVenda ? "Novo preço em ETH" : "Preço em ETH"}
          <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="0,05" inputMode="decimal" />
        </label>
        {tentou && "erro" in lido && <p className="erro">{lido.erro}</p>}
        {divisao && (
          <p>
            Na venda, você recebe {formatarEth(divisao.vendedor)} (95%) e o tesouro, {formatarEth(divisao.tesouro)}{" "}
            (5%). A bandeira não muda.
          </p>
        )}
      </fieldset>
      <div className="acoes">
        <AcaoCarteira>
          <button type="submit" disabled={enviando}>
            {aVenda ? "Alterar preço" : "Colocar à venda"}
          </button>
          {aVenda && (
            <button type="button" onClick={() => listar(0n)} disabled={enviando}>
              Cancelar venda
            </button>
          )}
        </AcaoCarteira>
      </div>
      <Status status={status} />
    </form>
  );
}
