import { describe, expect, it } from "vitest";
import { parseEther } from "ethers";
import { dominio, encurtarEndereco, formatarEth, formatarMultiplicador, nomeCurtoFaccao, nomeFaccao } from "./formatar";

describe("formatarEth", () => {
  it("usa vírgula decimal e corta em 4 casas sem arredondar", () => {
    expect(formatarEth(parseEther("0.0648"))).toBe("0,0648 ETH");
    expect(formatarEth(parseEther("1.23456789"))).toBe("1,2345 ETH");
  });

  it("tira zeros à direita e a vírgula de valores inteiros", () => {
    expect(formatarEth(parseEther("0.5"))).toBe("0,5 ETH");
    expect(formatarEth(parseEther("2"))).toBe("2 ETH");
    expect(formatarEth(0n)).toBe("0 ETH");
  });

  it("separa milhares com ponto", () => {
    expect(formatarEth(parseEther("9999.9873"))).toBe("9.999,9873 ETH");
    expect(formatarEth(parseEther("1234567"))).toBe("1.234.567 ETH");
  });

  it("aceita outra quantidade de casas", () => {
    expect(formatarEth(parseEther("0.123456"), 2)).toBe("0,12 ETH");
    expect(formatarEth(parseEther("0.001"), 2)).toBe("0 ETH");
  });
});

describe("encurtarEndereco", () => {
  it("mantém o início e o fim do endereço", () => {
    expect(encurtarEndereco("0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266")).toBe("0xf39F…2266");
  });

  it("não mexe em textos curtos", () => {
    expect(encurtarEndereco("0x1234")).toBe("0x1234");
  });
});

describe("nomeFaccao", () => {
  it("segue a tabela das regras", () => {
    expect(nomeFaccao(0)).toBe("Nenhuma");
    expect(nomeFaccao(1)).toBe("Facção Vermelha");
    expect(nomeFaccao(2)).toBe("Facção Azul");
    expect(nomeFaccao(3)).toBe("Facção Verde");
  });

  it("não quebra com código desconhecido", () => {
    expect(nomeFaccao(7)).toBe("Facção 7");
  });
});

describe("formatarMultiplicador", () => {
  it("basis points com uma casa e vírgula", () => {
    expect(formatarMultiplicador(10000)).toBe("1,0x");
    expect(formatarMultiplicador(23000)).toBe("2,3x");
    expect(formatarMultiplicador(30000)).toBe("3,0x");
  });
});

describe("dominio", () => {
  it("tira o protocolo, o www e o caminho", () => {
    expect(dominio("https://www.google.com/busca?q=1")).toBe("google.com");
    expect(dominio("https://ficafrio.com.br")).toBe("ficafrio.com.br");
  });

  it("texto que não é URL volta como está", () => {
    expect(dominio("sem link")).toBe("sem link");
  });
});

describe("nomeCurtoFaccao", () => {
  it("só a cor", () => {
    expect(nomeCurtoFaccao(2)).toBe("Azul");
  });
});
