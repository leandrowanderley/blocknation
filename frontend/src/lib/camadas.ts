import { nomeFaccao } from "./formatar";
import { formatarPercentual, resumoPlacar } from "./placar";

export type ItemLegenda = { faccao: number; nome: string; percentual: string };

export function legendaFaccoes(placar: readonly bigint[], totalOcupado: bigint): ItemLegenda[] {
  return resumoPlacar(placar, totalOcupado).linhas.map((linha) => ({
    faccao: linha.faccao,
    nome: nomeFaccao(linha.faccao).replace("Facção ", ""),
    percentual: formatarPercentual(linha.percentual),
  }));
}
