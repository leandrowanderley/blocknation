import { describe, expect, it } from "vitest";
import { corDoCanto, encaixeInteiro, PIXELS_POR_CELULA, tamanhoPixelado } from "./pixelar";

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

describe("encaixeInteiro", () => {
  it("imagem mais larga que o lote: usa a largura toda e centraliza na altura", () => {
    expect(encaixeInteiro(200, 100, 45, 45)).toEqual({ x: 0, y: 11, largura: 45, altura: 23 });
  });

  it("imagem mais alta que o lote: usa a altura toda e centraliza na largura", () => {
    expect(encaixeInteiro(100, 300, 60, 30)).toEqual({ x: 25, y: 0, largura: 10, altura: 30 });
  });

  it("mesma proporção ocupa o lote inteiro", () => {
    expect(encaixeInteiro(400, 200, 30, 15)).toEqual({ x: 0, y: 0, largura: 30, altura: 15 });
  });

  it("nunca corta: a imagem inteira cabe no lote e mantém a proporção", () => {
    const e = encaixeInteiro(200, 100, 135, 30)!;
    expect(e.x).toBeGreaterThanOrEqual(0);
    expect(e.y).toBeGreaterThanOrEqual(0);
    expect(e.x + e.largura).toBeLessThanOrEqual(135);
    expect(e.y + e.altura).toBeLessThanOrEqual(30);
    expect(e.largura / e.altura).toBeCloseTo(2);
  });

  it("imagem muito estreita ainda ocupa ao menos um pixel", () => {
    expect(encaixeInteiro(1, 1000, 45, 45)?.largura).toBe(1);
  });

  it("sem tamanho conhecido não há encaixe", () => {
    expect(encaixeInteiro(0, 0, 45, 45)).toBeNull();
    expect(encaixeInteiro(100, 100, 0, 45)).toBeNull();
  });
});

describe("corDoCanto", () => {
  it("cor do pixel do canto para preencher a sobra", () => {
    expect(corDoCanto([255, 255, 255, 255])).toBe("rgb(255 255 255)");
    expect(corDoCanto(new Uint8ClampedArray([35, 47, 62, 255]))).toBe("rgb(35 47 62)");
  });

  it("canto transparente ou sem dados não define cor", () => {
    expect(corDoCanto([10, 20, 30, 0])).toBeNull();
    expect(corDoCanto([])).toBeNull();
  });
});
