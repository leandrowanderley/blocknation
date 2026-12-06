import { describe, expect, it } from "vitest";
import { faccaoLider, formatarPercentual, resumoPlacar } from "./placar";

describe("faccaoLider", () => {
  it("é a facção com mais células", () => {
    expect(faccaoLider([0n, 10n, 30n, 5n])).toBe(2);
    expect(faccaoLider([0n, 0n, 0n, 1n])).toBe(3);
  });

  it("empate no topo não tem líder", () => {
    expect(faccaoLider([0n, 20n, 20n, 5n])).toBe(0);
  });

  it("empate abaixo do topo não atrapalha", () => {
    expect(faccaoLider([0n, 5n, 5n, 30n])).toBe(3);
  });

  it("mapa vazio não tem líder", () => {
    expect(faccaoLider([0n, 0n, 0n, 0n])).toBe(0);
  });
});

describe("resumoPlacar", () => {
  it("percentual sobre as células ocupadas, com uma casa e sem arredondar para cima", () => {
    const { linhas } = resumoPlacar([0n, 21n, 35n, 84n], 140n);
    expect(linhas.map((l) => l.percentual)).toEqual([15, 25, 60]);
    expect(resumoPlacar([0n, 1n, 1n, 1n], 3n).linhas[0].percentual).toBe(33.3);
  });

  it("hegemonia só para quem passa de 50% com pelo menos 40 células no mapa", () => {
    expect(resumoPlacar([0n, 21n, 35n, 84n], 140n).linhas.map((l) => l.hegemonia)).toEqual([false, false, true]);
    expect(resumoPlacar([0n, 30n, 0n, 0n], 30n).linhas[0].hegemonia).toBe(false);
    expect(resumoPlacar([0n, 20n, 20n, 0n], 40n).linhas.some((l) => l.hegemonia)).toBe(false);
  });

  it("conta quantas células faltam para o imposto valer", () => {
    expect(resumoPlacar([0n, 10n, 5n, 0n], 15n).faltamParaImposto).toBe(25n);
    expect(resumoPlacar([0n, 40n, 0n, 0n], 40n).faltamParaImposto).toBe(0n);
    expect(resumoPlacar([0n, 0n, 0n, 0n], 0n).linhas.map((l) => l.percentual)).toEqual([0, 0, 0]);
  });
});

describe("formatarPercentual", () => {
  it("usa vírgula decimal", () => {
    expect(formatarPercentual(33.3)).toBe("33,3%");
    expect(formatarPercentual(60)).toBe("60%");
  });
});
