import { describe, expect, it } from "vitest";
import { parseEther } from "ethers";
import { divisaoVenda, lerPrecoEth } from "./mercado";

describe("lerPrecoEth", () => {
  it("aceita vírgula ou ponto", () => {
    expect(lerPrecoEth("0,05")).toEqual({ valor: parseEther("0.05") });
    expect(lerPrecoEth("0.05")).toEqual({ valor: parseEther("0.05") });
    expect(lerPrecoEth(" 2 ")).toEqual({ valor: parseEther("2") });
  });

  it("recusa vazio, zero, negativo e texto", () => {
    for (const texto of ["", "0", "0,0", "-1", "abc", "1,2,3", "1e3"]) {
      expect(lerPrecoEth(texto)).toHaveProperty("erro");
    }
  });

  it("aceita até 18 casas decimais", () => {
    expect(lerPrecoEth("0." + "0".repeat(17) + "1")).toEqual({ valor: 1n });
    expect(lerPrecoEth("0." + "0".repeat(18) + "1")).toHaveProperty("erro");
  });
});

describe("divisaoVenda", () => {
  it("segue o exemplo da seção 14: venda por 0,05", () => {
    expect(divisaoVenda(parseEther("0.05"))).toEqual({
      vendedor: parseEther("0.0475"),
      tesouro: parseEther("0.0025"),
    });
  });

  it("a sobra do arredondamento fica com o tesouro", () => {
    expect(divisaoVenda(101n)).toEqual({ vendedor: 95n, tesouro: 6n });
  });
});
