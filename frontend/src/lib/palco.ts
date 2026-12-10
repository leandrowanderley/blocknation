import { GRID } from "./mural";

export const CELULA_PX = 45;
export const LADO_MURAL = GRID * CELULA_PX;
export const MARGEM_PALCO = 120;

export type Ponto = { x: number; y: number };
export type Tamanho = { largura: number; altura: number };

export function centralizar(vista: Tamanho, lado = LADO_MURAL): Ponto {
  return { x: Math.round((vista.largura - lado) / 2), y: Math.round((vista.altura - lado) / 2) };
}

function limitarEixo(valor: number, vista: number, lado: number, margem: number): number {
  const minimo = Math.min(0, vista - lado) - margem;
  const maximo = Math.max(0, vista - lado) + margem;
  return Math.round(Math.min(maximo, Math.max(minimo, valor)));
}

export function limitarDeslocamento(desloc: Ponto, vista: Tamanho, lado = LADO_MURAL, margem = MARGEM_PALCO): Ponto {
  return {
    x: limitarEixo(desloc.x, vista.largura, lado, margem),
    y: limitarEixo(desloc.y, vista.altura, lado, margem),
  };
}

export function dentroDoMural(p: Ponto, lado = LADO_MURAL): boolean {
  return p.x >= 0 && p.y >= 0 && p.x < lado && p.y < lado;
}

export function ajustarAoTamanho(desloc: Ponto | null, vista: Tamanho, movidoPeloUsuario: boolean): Ponto {
  if (!desloc || !movidoPeloUsuario) return centralizar(vista);
  return limitarDeslocamento(desloc, vista);
}
