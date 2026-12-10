import { describe, expect, it } from "vitest";
import {
  ajustarAoTamanho,
  CELULA_PX,
  centralizar,
  dentroDoMural,
  LADO_MURAL,
  limitarDeslocamento,
  MARGEM_PALCO,
} from "./palco";

const larga = { largura: 1440, altura: 844 };

describe("medidas do mural", () => {
  it("20 células de 45 px", () => {
    expect(CELULA_PX).toBe(45);
    expect(LADO_MURAL).toBe(900);
  });
});

describe("centralizar", () => {
  it("põe o meio do mural no meio do palco", () => {
    expect(centralizar(larga)).toEqual({ x: 270, y: -28 });
    expect(centralizar({ largura: 390, altura: 788 })).toEqual({ x: -255, y: -56 });
  });

  it("arredonda para não borrar o desenho", () => {
    expect(centralizar({ largura: 901, altura: 900 })).toEqual({ x: 1, y: 0 });
  });
});

describe("limitarDeslocamento", () => {
  it("o centro sempre está dentro dos limites", () => {
    for (const vista of [larga, { largura: 390, altura: 788 }, { largura: 900, altura: 900 }]) {
      const centro = centralizar(vista);
      expect(limitarDeslocamento(centro, vista)).toEqual(centro);
    }
  });

  it("palco menor que o mural: anda até a borda mais a margem", () => {
    const vista = { largura: 390, altura: 788 };
    expect(limitarDeslocamento({ x: 500, y: 500 }, vista)).toEqual({ x: MARGEM_PALCO, y: MARGEM_PALCO });
    expect(limitarDeslocamento({ x: -2000, y: -2000 }, vista)).toEqual({
      x: 390 - 900 - MARGEM_PALCO,
      y: 788 - 900 - MARGEM_PALCO,
    });
  });

  it("palco maior que o mural: o mural não sai da tela além da margem", () => {
    expect(limitarDeslocamento({ x: -500, y: 0 }, larga).x).toBe(-MARGEM_PALCO);
    expect(limitarDeslocamento({ x: 5000, y: 0 }, larga).x).toBe(1440 - 900 + MARGEM_PALCO);
  });

  it("move em X e Y de forma independente", () => {
    expect(limitarDeslocamento({ x: 100, y: -9999 }, larga)).toEqual({ x: 100, y: 844 - 900 - MARGEM_PALCO });
  });
});

describe("dentroDoMural", () => {
  it("de 0 até antes de 900 nos dois eixos", () => {
    expect(dentroDoMural({ x: 0, y: 0 })).toBe(true);
    expect(dentroDoMural({ x: 899.9, y: 450 })).toBe(true);
    expect(dentroDoMural({ x: 900, y: 450 })).toBe(false);
    expect(dentroDoMural({ x: -1, y: 10 })).toBe(false);
  });
});

describe("ajustarAoTamanho", () => {
  it("na abertura centraliza nos dois eixos: palco de 844 px dá Y = -28", () => {
    expect(ajustarAoTamanho(null, larga, false)).toEqual({ x: 270, y: -28 });
  });

  it("uma medida provisória não deixa o mural preso no topo", () => {
    const provisorio = ajustarAoTamanho(null, { largura: 1440, altura: 900 }, false);
    expect(provisorio.y).toBe(0);
    expect(ajustarAoTamanho(provisorio, larga, false)).toEqual({ x: 270, y: -28 });
  });

  it("ao redimensionar sem o usuário ter movido, continua centralizado", () => {
    expect(ajustarAoTamanho({ x: 270, y: -28 }, { largura: 1280, altura: 664 }, false)).toEqual({ x: 190, y: -118 });
  });

  it("depois que o usuário moveu, só respeita os limites", () => {
    expect(ajustarAoTamanho({ x: 100, y: -50 }, larga, true)).toEqual({ x: 100, y: -50 });
    expect(ajustarAoTamanho({ x: 100, y: -9999 }, larga, true)).toEqual({ x: 100, y: 844 - 900 - MARGEM_PALCO });
  });
});
