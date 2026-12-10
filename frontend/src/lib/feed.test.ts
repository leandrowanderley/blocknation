import { describe, expect, it } from "vitest";
import { parseEther } from "ethers";
import { classificarEvento, descreverEvento, juntarEventos, valorVemDaTransacao } from "./feed";

const ana = "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC";
const bruno = "0x90F79bf6EB2c4f870365E785982E1f101E93b906";

describe("descreverEvento", () => {
  it("mint", () => {
    const d = descreverEvento("LoteMintado", { tokenId: 1n, dono: ana, x: 0n, y: 2n, w: 4n, h: 3n, faccao: 1n });
    expect(d).toEqual({
      tokenId: 1,
      faccao: 1,
      texto: "0x3C44…93BC comprou o lote #1 (4×3 em (0, 2)) para a Facção Vermelha.",
    });
  });

  it("conquista no formato atual do contrato", () => {
    const d = descreverEvento("BandeiraConquistada", {
      tokenId: 1n,
      atacante: bruno,
      novaFaccao: 2n,
      novoPreco: parseEther("0.144"),
    });
    expect(d?.texto).toBe("0x90F7…b906 conquistou a bandeira do lote #1 para a Facção Azul. A bandeira agora vale 0,144 ETH.");
    expect(d?.faccao).toBe(2);
  });

  it("conquista com facção anterior e valor pago", () => {
    const d = descreverEvento("BandeiraConquistada", {
      tokenId: 1n,
      atacante: bruno,
      faccaoAnterior: 1n,
      novaFaccao: 2n,
      valorPago: parseEther("0.216"),
      novoPreco: parseEther("0.144"),
    });
    expect(d?.texto).toBe(
      "0x90F7…b906 conquistou a bandeira do lote #1 da Facção Vermelha para a Facção Azul pagando 0,216 ETH. A bandeira agora vale 0,144 ETH.",
    );
  });

  it("listagem e cancelamento", () => {
    expect(descreverEvento("LoteListadoVenda", { tokenId: 3n, precoVenda: parseEther("0.05") })?.texto).toBe(
      "O lote #3 foi colocado à venda por 0,05 ETH.",
    );
    expect(descreverEvento("LoteListadoVenda", { tokenId: 3n, precoVenda: 0n })?.texto).toBe("O lote #3 saiu da venda.");
  });

  it("venda, arte, saque e operador", () => {
    expect(
      descreverEvento("LoteVendido", { tokenId: 3n, antigoDono: ana, novoDono: bruno, preco: parseEther("0.05") })?.texto,
    ).toBe("0x90F7…b906 comprou o NFT do lote #3 de 0x3C44…93BC por 0,05 ETH.");
    expect(descreverEvento("ArteAtualizada", { tokenId: 3n, imageURI: "/a.svg", linkUrl: "https://a.com" })?.texto).toBe(
      "O dono do lote #3 trocou a imagem e o link.",
    );
    expect(descreverEvento("Saque", { quem: ana, valor: parseEther("0.1296") })?.texto).toBe("0x3C44…93BC sacou 0,1296 ETH.");
    expect(descreverEvento("OperadorDefinido", { operador: bruno })?.texto).toBe("A carteira operadora agora é 0x90F7…b906.");
  });

  it("multiplicadores com uma casa decimal", () => {
    const d = descreverEvento("MultiplicadorAtualizado", { zonas: [12n, 3n], multiplicadores: [20000n, 15000n] });
    expect(d?.texto).toBe("Preços por zona atualizados: zona 12 2,0x, zona 3 1,5x.");
  });

  it("ignora eventos do ERC-721", () => {
    expect(descreverEvento("Transfer", { from: ana, to: bruno, tokenId: 1n })).toBeNull();
    expect(descreverEvento("Approval", {})).toBeNull();
  });
});

describe("classificarEvento", () => {
  it("separa as categorias dos filtros do histórico", () => {
    expect(classificarEvento("LoteMintado", { dono: ana })?.categoria).toBe("compras");
    expect(classificarEvento("BandeiraConquistada", { atacante: bruno, valorPago: 5n })).toEqual({
      categoria: "conquistas",
      rotulo: "Conquista",
      valor: 5n,
      contas: [bruno.toLowerCase()],
    });
    expect(classificarEvento("LoteVendido", { antigoDono: ana, novoDono: bruno, preco: 7n })?.contas).toEqual([
      ana.toLowerCase(),
      bruno.toLowerCase(),
    ]);
    expect(classificarEvento("MultiplicadorAtualizado", { zonas: [], multiplicadores: [] })?.categoria).toBe("precos");
    expect(classificarEvento("Saque", { quem: ana, valor: 3n })?.valor).toBe(3n);
  });

  it("listagem cancelada não tem valor", () => {
    expect(classificarEvento("LoteListadoVenda", { precoVenda: 0n })).toMatchObject({ rotulo: "Saiu da venda", valor: null });
    expect(classificarEvento("LoteListadoVenda", { precoVenda: 9n })).toMatchObject({ rotulo: "À venda", valor: 9n });
  });

  it("ignora eventos do ERC-721", () => {
    expect(classificarEvento("Transfer", {})).toBeNull();
  });
});

describe("juntarEventos", () => {
  it("põe os novos na frente, do mais recente para o mais antigo", () => {
    expect(juntarEventos([2, 1], [3, 4, 5], 10)).toEqual([5, 4, 3, 2, 1]);
  });

  it("dá o mesmo resultado se rodar duas vezes, como o StrictMode faz com o updater", () => {
    const novos = [3, 4, 5];
    const primeira = juntarEventos([2, 1], novos, 10);
    const segunda = juntarEventos([2, 1], novos, 10);
    expect(segunda).toEqual(primeira);
    expect(novos).toEqual([3, 4, 5]);
  });

  it("corta no máximo, descartando os mais antigos", () => {
    expect(juntarEventos([2, 1], [3, 4], 3)).toEqual([4, 3, 2]);
  });
});

describe("valorVemDaTransacao", () => {
  it("compra de área e conquista sem valor no evento leem o valor da transação", () => {
    expect(valorVemDaTransacao("LoteMintado", null)).toBe(true);
    expect(valorVemDaTransacao("BandeiraConquistada", null)).toBe(true);
  });

  it("evento que já traz o valor, ou que não envolve pagamento, não consulta a transação", () => {
    expect(valorVemDaTransacao("BandeiraConquistada", 5n)).toBe(false);
    expect(valorVemDaTransacao("Saque", null)).toBe(false);
    expect(valorVemDaTransacao("LoteListadoVenda", null)).toBe(false);
  });
});
