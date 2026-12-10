export const PIXELS_POR_CELULA = 15;

export type Encaixe = { x: number; y: number; largura: number; altura: number };

export function tamanhoPixelado(w: number, h: number, pixelsPorCelula = PIXELS_POR_CELULA) {
  return { largura: w * pixelsPorCelula, altura: h * pixelsPorCelula };
}

export function encaixeInteiro(larguraImg: number, alturaImg: number, larguraAlvo: number, alturaAlvo: number): Encaixe | null {
  if (larguraImg <= 0 || alturaImg <= 0 || larguraAlvo <= 0 || alturaAlvo <= 0) return null;
  const escala = Math.min(larguraAlvo / larguraImg, alturaAlvo / alturaImg);
  const largura = Math.max(1, Math.round(larguraImg * escala));
  const altura = Math.max(1, Math.round(alturaImg * escala));
  return {
    x: Math.floor((larguraAlvo - largura) / 2),
    y: Math.floor((alturaAlvo - altura) / 2),
    largura,
    altura,
  };
}

export function corDoCanto(rgba: ArrayLike<number>): string | null {
  if (rgba.length < 4 || rgba[3] === 0) return null;
  return `rgb(${rgba[0]} ${rgba[1]} ${rgba[2]})`;
}
