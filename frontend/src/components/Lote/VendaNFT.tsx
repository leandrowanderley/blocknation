import { useState, type FormEvent } from "react";
import { formatarEth } from "../../lib/formatar";
import { divisaoVenda, lerPrecoEth } from "../../lib/mercado";
import { aguardar, useTransacao } from "../../state/useTransacao";
import type { Lote } from "../../web3/leitura";
import { AcaoCarteira } from "../comum/AcaoCarteira";
import { Status } from "../comum/Status";
import { Botao } from "../ui/Botao";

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
      <h3>Vender o NFT</h3>
      <p className="nota">
        {aVenda ? (
          <>
            À venda por <span className="num preco-venda">{formatarEth(lote.precoVenda)}</span>.
          </>
        ) : (
          "Não está à venda."
        )}
      </p>
      <label className="campo">
        <span>{aVenda ? "Novo preço em ETH" : "Preço em ETH"}</span>
        <input
          className="num"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="0,05"
          inputMode="decimal"
          disabled={enviando}
        />
      </label>
      {tentou && "erro" in lido && <p className="erro">{lido.erro}</p>}
      {divisao && (
        <p className="nota">
          Você recebe <span className="num">{formatarEth(divisao.vendedor)}</span> (95%) e o tesouro,{" "}
          <span className="num">{formatarEth(divisao.tesouro)}</span> (5%). A bandeira não muda.
        </p>
      )}
      <AcaoCarteira>
        <div className="botoes">
          <Botao type="submit" disabled={enviando}>
            {aVenda ? "Alterar preço" : "Colocar à venda"}
          </Botao>
          {aVenda && (
            <Botao variante="texto" onClick={() => listar(0n)} disabled={enviando}>
              Cancelar listagem
            </Botao>
          )}
        </div>
      </AcaoCarteira>
      <Status status={status} />
    </form>
  );
}
