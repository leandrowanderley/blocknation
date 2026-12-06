import { describe, expect, it } from "vitest";
import { faccaoLider } from "./placar";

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
