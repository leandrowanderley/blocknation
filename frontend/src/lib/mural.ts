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

export type Celula = { x: number; y: number };

export const LADO_MAXIMO = 10;

export function limitarAoGrid(px: number, py: number, larguraTela: number): Celula {
  const lado = larguraTela / GRID;
  const limitar = (v: number) => Math.min(GRID - 1, Math.max(0, Math.floor(v / lado)));
  return { x: limitar(px), y: limitar(py) };
}

export function limitarArraste(inicio: Celula, fim: Celula): Celula {
  const limitar = (de: number, ate: number) =>
    ate >= de ? Math.min(ate, de + LADO_MAXIMO - 1) : Math.max(ate, de - LADO_MAXIMO + 1);
  return { x: limitar(inicio.x, fim.x), y: limitar(inicio.y, fim.y) };
}

export function retanguloEntre(a: Celula, b: Celula): Retangulo {
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  return { x, y, w: Math.abs(a.x - b.x) + 1, h: Math.abs(a.y - b.y) + 1 };
}

export function primeiraOcupada(area: Retangulo, mapa: readonly unknown[]): Celula | null {
  for (let y = area.y; y < area.y + area.h; y++) {
    for (let x = area.x; x < area.x + area.w; x++) {
      if (mapa[y * GRID + x]) return { x, y };
    }
  }
  return null;
}

export const MENSAGEM_AREA_OCUPADA = "A área tem células com dono. Para comprar um lote à venda, abra o lote.";

export function problemaDaSelecao(area: Retangulo, mapa: readonly unknown[]): string | null {
  if (area.w > LADO_MAXIMO || area.h > LADO_MAXIMO) return `Cada lado pode ter no máximo ${LADO_MAXIMO} células.`;
  if (primeiraOcupada(area, mapa)) return MENSAGEM_AREA_OCUPADA;
  return null;
}
