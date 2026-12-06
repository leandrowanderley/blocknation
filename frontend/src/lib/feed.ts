import { encurtarEndereco, formatarEth, nomeFaccao } from "./formatar";

export type DescricaoEvento = { texto: string; tokenId?: number; faccao?: number };

type Args = Record<string, unknown>;

const quem = (endereco: unknown) => encurtarEndereco(String(endereco));
const eth = (valor: unknown) => formatarEth(BigInt(valor as bigint));
const numero = (valor: unknown) => Number(valor);
const multiplicador = (bps: unknown) => `${(Number(bps) / 10000).toFixed(1).replace(".", ",")}x`;

export function descreverEvento(nome: string, args: Args): DescricaoEvento | null {
  const tokenId = args.tokenId === undefined ? undefined : numero(args.tokenId);
  switch (nome) {
    case "LoteMintado":
      return {
        tokenId,
        faccao: numero(args.faccao),
        texto: `${quem(args.dono)} comprou o lote #${tokenId} (${args.w}×${args.h} em (${args.x}, ${args.y})) para a ${nomeFaccao(numero(args.faccao))}.`,
      };
    case "BandeiraConquistada": {
      const nova = numero(args.novaFaccao);
      const de = args.faccaoAnterior === undefined ? "" : ` da ${nomeFaccao(numero(args.faccaoAnterior))}`;
      const pago = args.valorPago === undefined ? "" : ` pagando ${eth(args.valorPago)}`;
      return {
        tokenId,
        faccao: nova,
        texto: `${quem(args.atacante)} conquistou a bandeira do lote #${tokenId}${de} para a ${nomeFaccao(nova)}${pago}. A bandeira agora vale ${eth(args.novoPreco)}.`,
      };
    }
    case "LoteListadoVenda":
      return {
        tokenId,
        texto:
          BigInt(args.precoVenda as bigint) === 0n
            ? `O lote #${tokenId} saiu da venda.`
            : `O lote #${tokenId} foi colocado à venda por ${eth(args.precoVenda)}.`,
      };
    case "LoteVendido":
      return {
        tokenId,
        texto: `${quem(args.novoDono)} comprou o NFT do lote #${tokenId} de ${quem(args.antigoDono)} por ${eth(args.preco)}.`,
      };
    case "ArteAtualizada":
      return { tokenId, texto: `O dono do lote #${tokenId} trocou a imagem e o link.` };
    case "Saque":
      return { texto: `${quem(args.quem)} sacou ${eth(args.valor)}.` };
    case "OperadorDefinido":
      return { texto: `A carteira operadora agora é ${quem(args.operador)}.` };
    case "MultiplicadorAtualizado":
    case "MultiplicadoresAtualizados": {
      const zonas = [...(args.zonas as unknown[])].map(numero);
      const mults = [...(args.multiplicadores as unknown[])];
      const lista = zonas.map((z, i) => `zona ${z} ${multiplicador(mults[i])}`).join(", ");
      return { texto: `Preços por zona atualizados: ${lista}.` };
    }
    default:
      return null;
  }
}
