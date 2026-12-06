const { expect } = require("chai");
const { ethers } = require("hardhat");
const { loadFixture } = require("@nomicfoundation/hardhat-network-helpers");

const VERMELHA = 1;
const AZUL = 2;
const VERDE = 3;
const IMG = "https://exemplo.com/anuncio.png";
const LINK = "https://exemplo.com";
const eth = (v) => ethers.parseEther(v);

describe("leituras para o frontend (getLotes e getEstado)", function () {
  async function deployFixture() {
    const [dono, alice, bob, carol, operador] = await ethers.getSigners();
    const jogo = await ethers.deployContract("PixelWarDomination");
    return { jogo, dono, alice, bob, carol, operador };
  }

  // Tres lotes: #1 2x3 Vermelha (alice), #2 1x1 Azul (bob), #3 2x2 Verde (carol)
  async function tresLotesFixture() {
    const ctx = await deployFixture();
    const { jogo, alice, bob, carol } = ctx;
    await jogo.connect(alice).mintarLote(0, 0, 2, 3, VERMELHA, IMG, LINK, { value: eth("0.06") });
    await jogo.connect(bob).mintarLote(5, 5, 1, 1, AZUL, "/lotes/b.svg", "https://b.com", { value: eth("0.01") });
    await jogo.connect(carol).mintarLote(10, 10, 2, 2, VERDE, "", "https://c.com", { value: eth("0.04") });
    return ctx;
  }

  const ids = (lista) => lista.map((l) => Number(l.tokenId));

  describe("getLotes", function () {
    it("devolve os campos com os nomes que o front le", async function () {
      const { jogo, alice } = await loadFixture(tresLotesFixture);
      const [l] = await jogo.getLotes(1, 1);
      expect(l.tokenId).to.equal(1n);
      expect(l.dono).to.equal(alice.address);
      expect([l.x, l.y, l.w, l.h]).to.deep.equal([0n, 0n, 2n, 3n]);
      expect(l.faccaoDominante).to.equal(BigInt(VERMELHA));
      expect(l.detentorBandeira).to.equal(alice.address);
      expect(l.precoAtualBandeira).to.equal(eth("0.06"));
      expect(l.precoVendaNFT).to.equal(0n);
      expect(l.imageURI).to.equal(IMG);
      expect(l.linkUrl).to.equal(LINK);
    });

    it("comeca no meio e para no ultimo lote quando a quantidade passa do resto", async function () {
      const { jogo } = await loadFixture(tresLotesFixture);
      expect(ids(await jogo.getLotes(2, 50))).to.deep.equal([2, 3]);
      expect(ids(await jogo.getLotes(1, 2))).to.deep.equal([1, 2]);
      expect(ids(await jogo.getLotes(3, 1))).to.deep.equal([3]);
      expect(ids(await jogo.getLotes(1, ethers.MaxUint256))).to.deep.equal([1, 2, 3]); // sem estouro
    });

    it("lista vazia: inicio depois do fim, quantidade 0 e mapa vazio", async function () {
      const { jogo } = await loadFixture(tresLotesFixture);
      expect(await jogo.getLotes(4, 50)).to.deep.equal([]);
      expect(await jogo.getLotes(1000, 1)).to.deep.equal([]);
      expect(await jogo.getLotes(1, 0)).to.deep.equal([]);

      const { jogo: vazio } = await loadFixture(deployFixture);
      expect(await vazio.getLotes(1, 50)).to.deep.equal([]);
    });

    it("inicio 0 vale como 1", async function () {
      const { jogo } = await loadFixture(tresLotesFixture);
      expect(ids(await jogo.getLotes(0, 2))).to.deep.equal([1, 2]);
    });

    it("paginacao como o front faz: pede a proxima pagina enquanto a anterior vem cheia", async function () {
      const { jogo } = await loadFixture(tresLotesFixture);
      const todos = [];
      for (let inicio = 1; ; inicio += 2) {
        const pagina = await jogo.getLotes(inicio, 2);
        todos.push(...ids(pagina));
        if (pagina.length < 2) break;
      }
      expect(todos).to.deep.equal([1, 2, 3]);
    });

    it("acompanha conquista, listagem e venda", async function () {
      const { jogo, alice, bob, carol } = await loadFixture(tresLotesFixture);
      const [, total] = await jogo.precoConquista(1, AZUL);
      await jogo.connect(bob).conquistarBandeira(1, AZUL, { value: total });
      await jogo.connect(alice).listarLoteParaVenda(1, eth("1"));

      let [l] = await jogo.getLotes(1, 1);
      expect(l.faccaoDominante).to.equal(BigInt(AZUL));
      expect(l.detentorBandeira).to.equal(bob.address);
      expect(l.precoAtualBandeira).to.equal(eth("0.072"));
      expect(l.precoVendaNFT).to.equal(eth("1"));

      await jogo.connect(carol).comprarLoteNFT(1, { value: eth("1") });
      [l] = await jogo.getLotes(1, 1);
      expect(l.dono).to.equal(carol.address);
      expect(l.precoVendaNFT).to.equal(0n);
      expect(l.detentorBandeira).to.equal(bob.address); // a bandeira nao muda com a venda
    });
  });

  describe("getEstado", function () {
    it("devolve os campos na ordem que o front desestrutura", async function () {
      const { jogo, dono } = await loadFixture(tresLotesFixture);
      const [placar, totalOcupado, tesouro, mults, lider, operador, donoContrato] = await jogo.getEstado();
      expect([...placar]).to.deep.equal([0n, 6n, 1n, 4n]);
      expect(totalOcupado).to.equal(11n);
      expect(tesouro).to.equal(eth("0.11"));
      expect(mults.length).to.equal(25);
      expect(mults.every((m) => m === 10000n)).to.equal(true);
      expect(lider).to.equal(BigInt(VERMELHA));
      expect(operador).to.equal(dono.address);
      expect(donoContrato).to.equal(dono.address);
    });

    it("reflete mint e conquista", async function () {
      const { jogo, alice, bob } = await loadFixture(deployFixture);
      let [placar, total, tesouro, , lider] = await jogo.getEstado();
      expect([...placar]).to.deep.equal([0n, 0n, 0n, 0n]);
      expect([total, tesouro, lider]).to.deep.equal([0n, 0n, 0n]);

      await jogo.connect(alice).mintarLote(0, 0, 2, 3, VERMELHA, IMG, LINK, { value: eth("0.06") });
      [placar, total, tesouro, , lider] = await jogo.getEstado();
      expect([...placar]).to.deep.equal([0n, 6n, 0n, 0n]);
      expect(total).to.equal(6n);
      expect(tesouro).to.equal(eth("0.06"));
      expect(lider).to.equal(BigInt(VERMELHA));

      const [, preco] = await jogo.precoConquista(1, AZUL);
      await jogo.connect(bob).conquistarBandeira(1, AZUL, { value: preco });
      [placar, total, tesouro, , lider] = await jogo.getEstado();
      expect([...placar]).to.deep.equal([0n, 0n, 6n, 0n]);
      expect(total).to.equal(6n);                         // conquista nao muda a ocupacao
      expect(tesouro).to.equal(eth("0.06") + eth("0.0072"));
      expect(lider).to.equal(BigInt(AZUL));
    });

    it("reflete a troca de operador e os multiplicadores que ele publica", async function () {
      const { jogo, dono, operador } = await loadFixture(deployFixture);
      await jogo.connect(dono).definirOperador(operador.address);
      await jogo.connect(operador).setMultiplicadores([3, 24], [20000, 30000]);

      const estado = await jogo.getEstado();
      const mults = estado[3];
      expect(mults[3]).to.equal(20000n);
      expect(mults[24]).to.equal(30000n);
      expect(mults[0]).to.equal(10000n);
      expect(estado[5]).to.equal(operador.address);
      expect(estado.operadorAtual).to.equal(operador.address); // tambem da para ler pelo nome
      expect(estado[6]).to.equal(dono.address);              // o dono nao muda
    });

    it("lider 0 com empate no topo; empate abaixo do topo nao conta", async function () {
      const { jogo, alice } = await loadFixture(deployFixture);
      const lider = async () => (await jogo.getEstado())[4];
      expect(await lider()).to.equal(0n); // mapa vazio

      await jogo.connect(alice).mintarLote(0, 0, 2, 2, VERMELHA, IMG, LINK, { value: eth("0.04") });
      await jogo.connect(alice).mintarLote(5, 0, 2, 2, AZUL, IMG, LINK, { value: eth("0.04") });
      expect(await lider()).to.equal(0n); // Vermelha 4 x Azul 4

      await jogo.connect(alice).mintarLote(10, 0, 5, 1, VERDE, IMG, LINK, { value: eth("0.05") });
      expect(await lider()).to.equal(BigInt(VERDE)); // Verde 5 passa o empate de 4

      await jogo.connect(alice).mintarLote(0, 5, 1, 1, VERMELHA, IMG, LINK, { value: eth("0.01") });
      expect(await lider()).to.equal(0n); // Vermelha 5 x Verde 5
    });
  });
});
