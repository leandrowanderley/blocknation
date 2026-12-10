import { paradasCalor } from "../tema";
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

export function escalaCalor(valores: readonly number[]): number[] {
  const maximo = Math.max(0, ...valores);
  if (maximo <= 0) return valores.map(() => 0);
  return valores.map((v) => Math.max(0, v) / maximo);
}

type Rgb = [number, number, number];

function rgb(hex: string): Rgb {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const PARADAS_CALOR: readonly Rgb[] = paradasCalor.map(rgb);

export function corCalor(t: number): Rgb {
  const limitado = Math.min(1, Math.max(0, t));
  const posicao = limitado * (PARADAS_CALOR.length - 1);
  const i = Math.min(PARADAS_CALOR.length - 2, Math.floor(posicao));
  const f = posicao - i;
  const [a, b] = [PARADAS_CALOR[i], PARADAS_CALOR[i + 1]];
  return [0, 1, 2].map((k) => Math.round(a[k] + (b[k] - a[k]) * f)) as Rgb;
}
