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

export type CategoriaEvento = "conquistas" | "compras" | "mercado" | "precos" | "saques" | "outros";

export type ClassificacaoEvento = {
  categoria: CategoriaEvento;
  rotulo: string;
  valor: bigint | null;
  contas: string[];
};

const valorOuNulo = (v: unknown) => (v === undefined || v === null ? null : BigInt(v as bigint));
const enderecos = (...lista: unknown[]) => lista.filter((e) => typeof e === "string").map((e) => (e as string).toLowerCase());

export function classificarEvento(nome: string, args: Args): ClassificacaoEvento | null {
  switch (nome) {
    case "LoteMintado":
      return { categoria: "compras", rotulo: "Compra de área", valor: null, contas: enderecos(args.dono) };
    case "BandeiraConquistada":
      return { categoria: "conquistas", rotulo: "Conquista", valor: valorOuNulo(args.valorPago), contas: enderecos(args.atacante) };
    case "LoteListadoVenda": {
      const preco = BigInt(args.precoVenda as bigint);
      return {
        categoria: "mercado",
        rotulo: preco === 0n ? "Saiu da venda" : "À venda",
        valor: preco === 0n ? null : preco,
        contas: [],
      };
    }
    case "LoteVendido":
      return {
        categoria: "mercado",
        rotulo: "Venda do NFT",
        valor: valorOuNulo(args.preco),
        contas: enderecos(args.antigoDono, args.novoDono),
      };
    case "ArteAtualizada":
      return { categoria: "outros", rotulo: "Arte atualizada", valor: null, contas: [] };
    case "Saque":
      return { categoria: "saques", rotulo: "Saque", valor: valorOuNulo(args.valor), contas: enderecos(args.quem) };
    case "OperadorDefinido":
      return { categoria: "outros", rotulo: "Operador", valor: null, contas: enderecos(args.operador) };
    case "MultiplicadorAtualizado":
    case "MultiplicadoresAtualizados":
      return { categoria: "precos", rotulo: "Preços por zona", valor: null, contas: [] };
    default:
      return null;
  }
}

export function juntarEventos<T>(antigos: readonly T[], novosEmOrdem: readonly T[], maximo: number): T[] {
  const maisRecentesPrimeiro = [...novosEmOrdem].reverse();
  return [...maisRecentesPrimeiro, ...antigos].slice(0, maximo);
}

const VALOR_NA_TRANSACAO = new Set(["LoteMintado", "BandeiraConquistada"]);

export function valorVemDaTransacao(nome: string, valor: bigint | null): boolean {
  return valor === null && VALOR_NA_TRANSACAO.has(nome);
}
