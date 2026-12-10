import { describe, expect, it } from "vitest";
import {
  celulaNoPonto,
  encaixar,
  GRID,
  limitarAoGrid,
  limitarArraste,
  MENSAGEM_AREA_OCUPADA,
  mapaDeCelulas,
  primeiraOcupada,
  problemaDaSelecao,
  retanguloEntre,
} from "./mural";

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

describe("seleção por arraste", () => {
  it("retângulo entre dois cantos em qualquer direção", () => {
    expect(retanguloEntre({ x: 2, y: 3 }, { x: 5, y: 4 })).toEqual({ x: 2, y: 3, w: 4, h: 2 });
    expect(retanguloEntre({ x: 5, y: 4 }, { x: 2, y: 3 })).toEqual({ x: 2, y: 3, w: 4, h: 2 });
    expect(retanguloEntre({ x: 7, y: 7 }, { x: 7, y: 7 })).toEqual({ x: 7, y: 7, w: 1, h: 1 });
  });

  it("limita o lado a 10 células nas duas direções", () => {
    expect(limitarArraste({ x: 0, y: 0 }, { x: 15, y: 3 })).toEqual({ x: 9, y: 3 });
    expect(limitarArraste({ x: 19, y: 19 }, { x: 0, y: 12 })).toEqual({ x: 10, y: 12 });
  });

  it("mouse fora do mural fica na borda", () => {
    expect(limitarAoGrid(-50, 700, 600)).toEqual({ x: 0, y: 19 });
    expect(limitarAoGrid(45, 75, 600)).toEqual({ x: 1, y: 2 });
  });

  it("acha a primeira célula ocupada da área", () => {
    const mapa = mapaDeCelulas([{ tokenId: 1, x: 3, y: 2, w: 2, h: 2 }]);
    expect(primeiraOcupada({ x: 0, y: 0, w: 2, h: 2 }, mapa)).toBeNull();
    expect(primeiraOcupada({ x: 2, y: 1, w: 3, h: 3 }, mapa)).toEqual({ x: 3, y: 2 });
  });
});

describe("problemaDaSelecao", () => {
  const mapa = mapaDeCelulas([{ tokenId: 1, x: 5, y: 5, w: 2, h: 2 }]);

  it("área livre com até 10 de lado é válida", () => {
    expect(problemaDaSelecao({ x: 0, y: 0, w: 10, h: 4 }, mapa)).toBeNull();
    expect(problemaDaSelecao({ x: 10, y: 10, w: 10, h: 10 }, mapa)).toBeNull();
  });

  it("célula com dono deixa a área inválida, com a mensagem de abrir o lote", () => {
    expect(problemaDaSelecao({ x: 4, y: 4, w: 2, h: 2 }, mapa)).toBe(MENSAGEM_AREA_OCUPADA);
    expect(MENSAGEM_AREA_OCUPADA).toBe("A área tem células com dono. Para comprar um lote à venda, abra o lote.");
  });

  it("lado maior que 10 é inválido em qualquer direção", () => {
    expect(problemaDaSelecao({ x: 0, y: 0, w: 11, h: 1 }, mapa)).toMatch(/no máximo 10/);
    expect(problemaDaSelecao({ x: 0, y: 8, w: 1, h: 12 }, mapa)).toMatch(/no máximo 10/);
  });
});
