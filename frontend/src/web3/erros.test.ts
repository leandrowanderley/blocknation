import { describe, expect, it } from "vitest";
import { Interface, parseEther } from "ethers";
import { traduzirErro } from "./erros";

const abi = new Interface([
  "error CelulaOcupada(uint8 x, uint8 y)",
  "error TextoInvalido()",
  "error ValorIncorreto(uint256 esperado, uint256 recebido)",
  "error ErroNovo()",
]);

describe("traduzirErro", () => {
  it("usa o revert já decodificado pelo ethers", () => {
    const erro = { code: "CALL_EXCEPTION", revert: { name: "CelulaOcupada", args: [3n, 4n] } };
    expect(traduzirErro(erro, abi)).toBe("A célula (3, 4) já está ocupada. Escolha outra área.");
  });

  it("decodifica o erro a partir dos dados da revert", () => {
    const erro = { code: "CALL_EXCEPTION", data: abi.encodeErrorResult("TextoInvalido", []) };
    expect(traduzirErro(erro, abi)).toBe("Imagem ou link inválido.");
  });

  it("acha os dados dentro do erro da MetaMask", () => {
    const dados = abi.encodeErrorResult("ValorIncorreto", [parseEther("0.06"), parseEther("0.04")]);
    const erro = { code: "UNKNOWN_ERROR", error: { data: { data: dados } } };
    expect(traduzirErro(erro, abi)).toBe("O preço mudou para 0,06 ETH. Confira o valor e tente de novo.");
  });

  it("recusa na MetaMask", () => {
    expect(traduzirErro({ code: "ACTION_REJECTED" }, abi)).toBe("Transação recusada na MetaMask.");
    expect(traduzirErro({ code: 4001 }, abi)).toBe("Transação recusada na MetaMask.");
  });

  it("saldo insuficiente", () => {
    expect(traduzirErro({ code: "INSUFFICIENT_FUNDS" }, abi)).toBe("Saldo insuficiente para pagar o valor e o gás.");
  });

  it("erro do contrato sem tradução mostra o nome", () => {
    const erro = { data: abi.encodeErrorResult("ErroNovo", []) };
    expect(traduzirErro(erro, abi)).toBe("O contrato recusou: ErroNovo.");
  });

  it("nonce fora de ordem depois de reiniciar o nó", () => {
    const erro = {
      code: "UNKNOWN_ERROR",
      shortMessage: "could not coalesce error",
      error: { code: -32603, message: "Internal JSON-RPC error.", data: { message: "Nonce too high. Expected nonce to be 3 but got 6." } },
    };
    expect(traduzirErro(erro, abi)).toContain("Limpar dados da guia de atividade");
  });

  it("outros erros mostram a mensagem curta", () => {
    expect(traduzirErro({ shortMessage: "could not coalesce error" }, abi)).toBe("could not coalesce error");
    expect(traduzirErro(null, abi)).toBe("Erro desconhecido.");
  });
});
