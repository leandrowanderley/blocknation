import { describe, expect, it } from "vitest";
import { parseEther } from "ethers";
import { emHegemonia, previaMint, zonaDaCelula } from "./precos";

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
