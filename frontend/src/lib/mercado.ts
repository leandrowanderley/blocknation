import { parseEther } from "ethers";

export function lerPrecoEth(texto: string): { valor: bigint } | { erro: string } {
  const limpo = texto.trim().replace(",", ".");
  if (!limpo) return { erro: "Informe o preço." };
  if (!/^\d+(\.\d{1,18})?$/.test(limpo)) return { erro: "Use só números, com vírgula ou ponto nos centavos (ex.: 0,05)." };
  const valor = parseEther(limpo);
  if (valor === 0n) return { erro: "O preço precisa ser maior que zero. Para tirar da venda, use Cancelar venda." };
  return { valor };
}

export function divisaoVenda(preco: bigint): { vendedor: bigint; tesouro: bigint } {
  const vendedor = (preco * 95n) / 100n;
  return { vendedor, tesouro: preco - vendedor };
}
