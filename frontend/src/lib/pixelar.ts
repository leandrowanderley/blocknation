export const PIXELS_POR_CELULA = 15;

export type Recorte = { x: number; y: number; largura: number; altura: number };

export function tamanhoPixelado(w: number, h: number, pixelsPorCelula = PIXELS_POR_CELULA) {
  return { largura: w * pixelsPorCelula, altura: h * pixelsPorCelula };
}

export function recorteCobrir(larguraImg: number, alturaImg: number, larguraAlvo: number, alturaAlvo: number): Recorte | null {
  if (larguraImg <= 0 || alturaImg <= 0 || larguraAlvo <= 0 || alturaAlvo <= 0) return null;
  const escala = Math.max(larguraAlvo / larguraImg, alturaAlvo / alturaImg);
  const largura = larguraAlvo / escala;
  const altura = alturaAlvo / escala;
  return { x: (larguraImg - largura) / 2, y: (alturaImg - altura) / 2, largura, altura };
}
