import { parseEther } from "ethers";
import { GRID, type Retangulo } from "./mural";

export const PRECO_BASE_CELULA = parseEther("0.01");
export const MIN_CELULAS_HEGEMONIA = 40n;
const ZONA_LADO = 4;
const ZONAS_POR_LINHA = GRID / ZONA_LADO;

export function zonaDaCelula(x: number, y: number): number {
  return Math.floor(y / ZONA_LADO) * ZONAS_POR_LINHA + Math.floor(x / ZONA_LADO);
}

export function emHegemonia(faccao: number, placar: readonly bigint[], totalOcupado: bigint): boolean {
  return totalOcupado >= MIN_CELULAS_HEGEMONIA && (placar[faccao] ?? 0n) * 2n > totalOcupado;
}

export function previaMint(
  area: Retangulo,
  faccao: number,
  multiplicadores: readonly number[],
  placar: readonly bigint[],
  totalOcupado: bigint,
): { base: bigint; total: bigint; imposto: boolean } {
  let base = 0n;
  for (let y = area.y; y < area.y + area.h; y++) {
    for (let x = area.x; x < area.x + area.w; x++) {
      base += (PRECO_BASE_CELULA * BigInt(multiplicadores[zonaDaCelula(x, y)])) / 10000n;
    }
  }
  const imposto = emHegemonia(faccao, placar, totalOcupado);
  return { base, total: imposto ? base + base / 2n : base, imposto };
}

export function previaConquista(
  precoBandeira: bigint,
  novaFaccao: number,
  placar: readonly bigint[],
  totalOcupado: bigint,
): { base: bigint; total: bigint; imposto: boolean; detentor: bigint; tesouro: bigint } {
  const base = (precoBandeira * 120n) / 100n;
  const imposto = emHegemonia(novaFaccao, placar, totalOcupado);
  const total = imposto ? base + base / 2n : base;
  const detentor = (base * 90n) / 100n;
  return { base, total, imposto, detentor, tesouro: total - detentor };
}

export type LinhaZona = { zona: number; celulas: number; multiplicador: number; subtotal: bigint };

export function precoPorZona(area: Retangulo, multiplicadores: readonly number[]): LinhaZona[] {
  const linhas = new Map<number, LinhaZona>();
  for (let y = area.y; y < area.y + area.h; y++) {
    for (let x = area.x; x < area.x + area.w; x++) {
      const zona = zonaDaCelula(x, y);
      const multiplicador = multiplicadores[zona];
      const linha = linhas.get(zona) ?? { zona, celulas: 0, multiplicador, subtotal: 0n };
      linha.celulas += 1;
      linha.subtotal += (PRECO_BASE_CELULA * BigInt(multiplicador)) / 10000n;
      linhas.set(zona, linha);
    }
  }
  return [...linhas.values()].sort((a, b) => a.zona - b.zona);
}

export function menorConquista(
  precoBandeira: bigint,
  faccaoAtual: number,
  placar: readonly bigint[],
  totalOcupado: bigint,
): bigint {
  return [1, 2, 3]
    .filter((f) => f !== faccaoAtual)
    .map((f) => previaConquista(precoBandeira, f, placar, totalOcupado).total)
    .reduce((menor, total) => (total < menor ? total : menor));
}
