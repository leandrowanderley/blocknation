export const GRID = 20;

export type Retangulo = { x: number; y: number; w: number; h: number };

type ComArea = Retangulo & { tokenId: number };

export function mapaDeCelulas<T extends ComArea>(lotes: readonly T[]): (T | null)[] {
  const mapa: (T | null)[] = Array(GRID * GRID).fill(null);
  for (const lote of lotes) {
    for (let y = lote.y; y < lote.y + lote.h; y++) {
      for (let x = lote.x; x < lote.x + lote.w; x++) {
        mapa[y * GRID + x] = lote;
      }
    }
  }
  return mapa;
}

export function celulaNoPonto(px: number, py: number, larguraTela: number): { x: number; y: number } | null {
  const lado = larguraTela / GRID;
  const x = Math.floor(px / lado);
  const y = Math.floor(py / lado);
  if (x < 0 || y < 0 || x >= GRID || y >= GRID) return null;
  return { x, y };
}

export function encaixar(larguraImg: number, alturaImg: number, caixa: Retangulo): Retangulo {
  if (larguraImg <= 0 || alturaImg <= 0) return caixa;
  const escala = Math.min(caixa.w / larguraImg, caixa.h / alturaImg);
  const w = larguraImg * escala;
  const h = alturaImg * escala;
  return { x: caixa.x + (caixa.w - w) / 2, y: caixa.y + (caixa.h - h) / 2, w, h };
}
