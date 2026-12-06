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
