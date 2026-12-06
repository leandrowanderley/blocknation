import { describe, expect, it } from "vitest";
import { celulaNoPonto, encaixar, GRID, mapaDeCelulas } from "./mural";

describe("mapaDeCelulas", () => {
  it("marca todas as células de cada lote e deixa o resto livre", () => {
    const a = { tokenId: 1, x: 0, y: 0, w: 2, h: 3 };
    const b = { tokenId: 2, x: 18, y: 19, w: 2, h: 1 };
    const mapa = mapaDeCelulas([a, b]);

    expect(mapa).toHaveLength(GRID * GRID);
    expect(mapa.filter((l) => l === a)).toHaveLength(6);
    expect(mapa[2 * GRID + 1]).toBe(a);
    expect(mapa[2]).toBeNull();
    expect(mapa[19 * GRID + 18]).toBe(b);
    expect(mapa[19 * GRID + 19]).toBe(b);
    expect(mapa.filter((l) => l === null)).toHaveLength(400 - 6 - 2);
  });

  it("mapa vazio sem lotes", () => {
    expect(mapaDeCelulas([]).every((l) => l === null)).toBe(true);
  });
});

describe("celulaNoPonto", () => {
  it("converte a posição do mouse na célula", () => {
    expect(celulaNoPonto(0, 0, 600)).toEqual({ x: 0, y: 0 });
    expect(celulaNoPonto(29.9, 30, 600)).toEqual({ x: 0, y: 1 });
    expect(celulaNoPonto(599, 599, 600)).toEqual({ x: 19, y: 19 });
  });

  it("acompanha o tamanho do mural na tela", () => {
    expect(celulaNoPonto(150, 75, 300)).toEqual({ x: 10, y: 5 });
  });

  it("fora do mural não é célula", () => {
    expect(celulaNoPonto(-1, 10, 600)).toBeNull();
    expect(celulaNoPonto(600, 10, 600)).toBeNull();
    expect(celulaNoPonto(10, 600, 600)).toBeNull();
  });
});

describe("encaixar", () => {
  it("imagem larga ocupa a largura e fica centralizada na altura", () => {
    expect(encaixar(200, 100, { x: 0, y: 0, w: 100, h: 100 })).toEqual({ x: 0, y: 25, w: 100, h: 50 });
  });

  it("imagem alta ocupa a altura e fica centralizada na largura", () => {
    expect(encaixar(50, 100, { x: 10, y: 10, w: 100, h: 100 })).toEqual({ x: 35, y: 10, w: 50, h: 100 });
  });

  it("imagem sem tamanho conhecido ocupa a caixa", () => {
    expect(encaixar(0, 0, { x: 1, y: 2, w: 3, h: 4 })).toEqual({ x: 1, y: 2, w: 3, h: 4 });
  });
});
