import { describe, expect, it } from "vitest";
import { parseEther } from "ethers";
import { emHegemonia, menorConquista, precoPorZona, previaConquista, previaMint, zonaDaCelula } from "./precos";

const umX = Array(25).fill(10000);

describe("zonaDaCelula", () => {
  it("zonas de 4×4, cinco por linha", () => {
    expect(zonaDaCelula(0, 0)).toBe(0);
    expect(zonaDaCelula(3, 3)).toBe(0);
    expect(zonaDaCelula(4, 0)).toBe(1);
    expect(zonaDaCelula(0, 4)).toBe(5);
    expect(zonaDaCelula(19, 19)).toBe(24);
  });
});

describe("emHegemonia", () => {
  it("só vale com pelo menos 40 células ocupadas", () => {
    expect(emHegemonia(1, [0n, 30n, 0n, 0n], 30n)).toBe(false);
    expect(emHegemonia(1, [0n, 40n, 0n, 0n], 40n)).toBe(true);
  });

  it("exige mais da metade, não a metade", () => {
    expect(emHegemonia(1, [0n, 20n, 20n, 0n], 40n)).toBe(false);
    expect(emHegemonia(1, [0n, 21n, 19n, 0n], 40n)).toBe(true);
    expect(emHegemonia(2, [0n, 21n, 19n, 0n], 40n)).toBe(false);
  });
});

describe("previaMint", () => {
  const vazio = [0n, 0n, 0n, 0n];

  it("0,01 ETH por célula com zonas em 1x", () => {
    const p = previaMint({ x: 0, y: 0, w: 2, h: 3 }, 1, umX, vazio, 0n);
    expect(p).toEqual({ base: parseEther("0.06"), total: parseEther("0.06"), imposto: false });
  });

  it("soma célula a célula: um 2×2 em (3,3) cruza quatro zonas", () => {
    const mults = [...umX];
    mults[0] = 20000;
    mults[1] = 15000;
    mults[5] = 30000;
    mults[6] = 10000;
    const p = previaMint({ x: 3, y: 3, w: 2, h: 2 }, 1, mults, vazio, 0n);
    expect(p.base).toBe(parseEther("0.075"));
  });

  it("imposto de 50% sobre a base para a facção em hegemonia", () => {
    const p = previaMint({ x: 0, y: 0, w: 2, h: 2 }, 1, umX, [0n, 30n, 10n, 0n], 40n);
    expect(p).toEqual({ base: parseEther("0.04"), total: parseEther("0.06"), imposto: true });
  });

  it("outra facção não paga o imposto", () => {
    const p = previaMint({ x: 0, y: 0, w: 2, h: 2 }, 2, umX, [0n, 30n, 10n, 0n], 40n);
    expect(p.imposto).toBe(false);
    expect(p.total).toBe(parseEther("0.04"));
  });
});

describe("previaConquista", () => {
  const eth = parseEther;

  it("segue o exemplo da seção 14: três passos num lote 1×1", () => {
    const bruno = previaConquista(eth("0.01"), 2, [0n, 1n, 0n, 0n], 1n);
    expect(bruno).toEqual({
      base: eth("0.012"),
      total: eth("0.012"),
      imposto: false,
      detentor: eth("0.0108"),
      tesouro: eth("0.0012"),
    });

    const carla = previaConquista(bruno.base, 3, [0n, 0n, 1n, 0n], 1n);
    expect(carla.total).toBe(eth("0.0144"));
    expect(carla.detentor).toBe(eth("0.01296"));
    expect(carla.tesouro).toBe(eth("0.00144"));
  });

  it("lote 2×3 de 0,06 sem hegemonia da nova facção", () => {
    const p = previaConquista(eth("0.06"), 2, [0n, 30n, 10n, 0n], 40n);
    expect(p).toEqual({
      base: eth("0.072"),
      total: eth("0.072"),
      imposto: false,
      detentor: eth("0.0648"),
      tesouro: eth("0.0072"),
    });
  });

  it("lote 2×3 de 0,06 com a nova facção em hegemonia: o imposto vai todo para o tesouro", () => {
    const p = previaConquista(eth("0.06"), 1, [0n, 30n, 10n, 0n], 40n);
    expect(p).toEqual({
      base: eth("0.072"),
      total: eth("0.108"),
      imposto: true,
      detentor: eth("0.0648"),
      tesouro: eth("0.0432"),
    });
  });
});

describe("precoPorZona", () => {
  it("agrupa as células por zona e soma com o multiplicador de cada uma", () => {
    const mults = [...umX];
    mults[0] = 20000;
    mults[1] = 15000;
    mults[5] = 30000;
    const linhas = precoPorZona({ x: 3, y: 3, w: 2, h: 2 }, mults);
    expect(linhas).toEqual([
      { zona: 0, celulas: 1, multiplicador: 20000, subtotal: parseEther("0.02") },
      { zona: 1, celulas: 1, multiplicador: 15000, subtotal: parseEther("0.015") },
      { zona: 5, celulas: 1, multiplicador: 30000, subtotal: parseEther("0.03") },
      { zona: 6, celulas: 1, multiplicador: 10000, subtotal: parseEther("0.01") },
    ]);
  });

  it("a soma das zonas é a base do mint", () => {
    const mults = umX.map((_, i) => 10000 + (i % 5) * 1000);
    const area = { x: 2, y: 1, w: 9, h: 7 };
    const soma = precoPorZona(area, mults).reduce((t, l) => t + l.subtotal, 0n);
    expect(soma).toBe(previaMint(area, 1, mults, [0n, 0n, 0n, 0n], 0n).base);
  });
});

describe("menorConquista", () => {
  it("a facção sem imposto sai mais barata", () => {
    expect(menorConquista(parseEther("0.06"), 2, [0n, 30n, 10n, 0n], 40n)).toBe(parseEther("0.072"));
  });

  it("ignora a facção atual do lote", () => {
    expect(menorConquista(parseEther("0.06"), 3, [0n, 30n, 10n, 0n], 40n)).toBe(parseEther("0.072"));
  });
});
