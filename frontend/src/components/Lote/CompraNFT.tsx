import type { FormEvent } from "react";
import { formatarEth } from "../../lib/formatar";
import { divisaoVenda } from "../../lib/mercado";
import { aguardar, useTransacao } from "../../state/useTransacao";
import type { Lote } from "../../web3/leitura";
import { AcaoCarteira } from "../comum/AcaoCarteira";
import { Status } from "../comum/Status";
import { Botao } from "../ui/Botao";

export function CompraNFT({ lote }: { lote: Lote }) {
  const { enviando, status, enviar } = useTransacao();
  const divisao = divisaoVenda(lote.precoVenda);

  async function comprar(evento: FormEvent) {
    evento.preventDefault();
    await enviar(async (contrato, avisar) => {
      avisar("Conferindo o preço no contrato...");
      const atual = await contrato.getLote(lote.tokenId);
      const preco: bigint = atual.precoVendaNFT;
      if (preco === 0n) throw new Error("Este lote saiu da venda.");
      avisar(`Confirme o pagamento de ${formatarEth(preco)} na MetaMask.`);
      const tx = await contrato.comprarLoteNFT(lote.tokenId, { value: preco });
      await aguardar(tx, avisar);
      return `Você comprou o NFT do lote #${lote.tokenId}. Agora pode trocar a imagem e o link.`;
    });
  }

  return (
    <form onSubmit={comprar}>
      <h3>Comprar o NFT</h3>
      <p className="nota">
        O vendedor recebe {formatarEth(divisao.vendedor)} (95%) e o tesouro, {formatarEth(divisao.tesouro)} (5%). A
        bandeira não muda: para mudar a cor, conquiste depois como qualquer jogador.
      </p>
      <AcaoCarteira>
        <Botao type="submit" variante="principal" largo disabled={enviando}>
          {enviando ? "Comprando..." : `Comprar NFT · ${formatarEth(lote.precoVenda)}`}
        </Botao>
      </AcaoCarteira>
      <Status status={status} />
    </form>
  );
}
