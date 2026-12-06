import type { FormEvent } from "react";
import { formatarEth } from "../../lib/formatar";
import { divisaoVenda } from "../../lib/mercado";
import { aguardar, useTransacao } from "../../state/useTransacao";
import type { Lote } from "../../web3/leitura";
import { AcaoCarteira } from "../comum/AcaoCarteira";
import { Status } from "../comum/Status";

export function CompraNFT({ lote, aoComprar }: { lote: Lote; aoComprar: (mensagem: string) => void }) {
  const { enviando, status, enviar } = useTransacao();
  const divisao = divisaoVenda(lote.precoVenda);

  async function comprar(evento: FormEvent) {
    evento.preventDefault();
    const mensagem = await enviar(async (contrato, avisar) => {
      avisar("Conferindo o preço no contrato...");
      const atual = await contrato.getLote(lote.tokenId);
      const preco: bigint = atual.precoVendaNFT;
      if (preco === 0n) throw new Error("Este lote saiu da venda.");
      avisar(`Confirme o pagamento de ${formatarEth(preco)} na MetaMask.`);
      const tx = await contrato.comprarLoteNFT(lote.tokenId, { value: preco });
      await aguardar(tx, avisar);
      return `Você comprou o NFT do lote #${lote.tokenId}. Agora pode trocar a imagem e o link.`;
    });
    if (mensagem) aoComprar(mensagem);
  }

  return (
    <form onSubmit={comprar}>
      <fieldset disabled={enviando}>
        <legend>Comprar o NFT</legend>
        <p>
          À venda por {formatarEth(lote.precoVenda)}. O vendedor recebe {formatarEth(divisao.vendedor)} e o tesouro,{" "}
          {formatarEth(divisao.tesouro)}. A bandeira e a facção não mudam.
        </p>
      </fieldset>
      <div className="acoes">
        <AcaoCarteira>
          <button type="submit" disabled={enviando}>
            {enviando ? "Comprando..." : `Comprar por ${formatarEth(lote.precoVenda)}`}
          </button>
        </AcaoCarteira>
      </div>
      <Status status={status} />
    </form>
  );
}
