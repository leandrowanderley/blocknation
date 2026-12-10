import { describe, expect, it } from "vitest";
import { PIXELS_POR_CELULA, recorteCobrir, tamanhoPixelado } from "./pixelar";

describe("tamanhoPixelado", () => {
  it("15 pixels por célula por padrão", () => {
    expect(PIXELS_POR_CELULA).toBe(15);
    expect(tamanhoPixelado(3, 2)).toEqual({ largura: 45, altura: 30 });
    expect(tamanhoPixelado(10, 10)).toEqual({ largura: 150, altura: 150 });
  });

  it("aceita outra densidade", () => {
    expect(tamanhoPixelado(4, 1, 8)).toEqual({ largura: 32, altura: 8 });
  });
});

describe("recorteCobrir", () => {
  it("imagem mais larga que o lote: corta as laterais e usa a altura toda", () => {
    expect(recorteCobrir(200, 100, 45, 45)).toEqual({ x: 50, y: 0, largura: 100, altura: 100 });
  });

  it("imagem mais alta que o lote: corta em cima e embaixo", () => {
    expect(recorteCobrir(100, 300, 60, 30)).toEqual({ x: 0, y: 125, largura: 100, altura: 50 });
  });

  it("mesma proporção usa a imagem inteira", () => {
    expect(recorteCobrir(400, 200, 30, 15)).toEqual({ x: 0, y: 0, largura: 400, altura: 200 });
  });

  it("o recorte mantém a proporção do lote", () => {
    const r = recorteCobrir(640, 480, 150, 45)!;
    expect(r.largura / r.altura).toBeCloseTo(150 / 45);
    expect(r.x + r.largura / 2).toBeCloseTo(320);
    expect(r.y + r.altura / 2).toBeCloseTo(240);
  });

  it("sem tamanho conhecido não há recorte", () => {
    expect(recorteCobrir(0, 0, 45, 45)).toBeNull();
    expect(recorteCobrir(100, 100, 0, 45)).toBeNull();
  });
});
