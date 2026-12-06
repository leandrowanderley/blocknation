const { expect } = require("chai");
const { ethers } = require("hardhat");
const { loadFixture } = require("@nomicfoundation/hardhat-network-helpers");

const RUBRA = 1;
const COBALTO = 2;
const ESMERALDA = 3;
const IMG = "https://exemplo.com/anuncio.png";
const LINK = "https://exemplo.com";
const eth = (v) => ethers.parseEther(v);

describe("PixelWarDomination: o resto do jogo", function () {
  async function deployFixture() {
    const [dono, alice, bob, carol] = await ethers.getSigners();
    const jogo = await ethers.deployContract("PixelWarDomination");
    return { jogo, dono, alice, bob, carol };
  }

  // Alice minta um lote 2x3 em (0,0) para a Rubra: 6 celulas = 0,06 ETH
  async function comLoteFixture() {
    const ctx = await deployFixture();
    const [, total] = await ctx.jogo.precoMint(0, 0, 2, 3, RUBRA);
    await ctx.jogo.connect(ctx.alice).mintarLote(0, 0, 2, 3, RUBRA, IMG, LINK, { value: total });
    return ctx;
  }

  describe("conquistarBandeira", function () {
    it("cobra +20%, credita 90% da base ao defensor e move os pontos", async function () {
      const { jogo, alice, bob } = await loadFixture(comLoteFixture);
      const [base, total] = await jogo.precoConquista(1, COBALTO);
      expect(base).to.equal(eth("0.072")); // 0,06 x 1,2

      await expect(jogo.connect(bob).conquistarBandeira(1, COBALTO, { value: total }))
        .to.emit(jogo, "BandeiraConquistada").withArgs(1n, bob.address, COBALTO, base);

      expect(await jogo.saquesPendentes(alice.address)).to.equal((base * 90n) / 100n);
      expect(await jogo.placarFaccoes(RUBRA)).to.equal(0n);
      expect(await jogo.placarFaccoes(COBALTO)).to.equal(6n);
    });

    it("NAO muda o dono do NFT, so o detentor da bandeira", async function () {
      const { jogo, alice, bob } = await loadFixture(comLoteFixture);
      const [, total] = await jogo.precoConquista(1, COBALTO);
      await jogo.connect(bob).conquistarBandeira(1, COBALTO, { value: total });

      expect(await jogo.ownerOf(1)).to.equal(alice.address);
      expect((await jogo.getLote(1)).detentorBandeira).to.equal(bob.address);
    });

    it("cada conquista encarece a seguinte em 20%", async function () {
      const { jogo, bob, carol } = await loadFixture(comLoteFixture);
      const [, t1] = await jogo.precoConquista(1, COBALTO);
      await jogo.connect(bob).conquistarBandeira(1, COBALTO, { value: t1 });
      const [base2] = await jogo.precoConquista(1, ESMERALDA);
      expect(base2).to.equal(eth("0.0864")); // 0,072 x 1,2
      await jogo.connect(carol).conquistarBandeira(1, ESMERALDA, { value: base2 });
      expect((await jogo.getLote(1)).precoAtualBandeira).to.equal(base2);
    });

    it("recusa a mesma faccao, Nenhuma, valor errado e lote inexistente", async function () {
      const { jogo, bob } = await loadFixture(comLoteFixture);
      const [, total] = await jogo.precoConquista(1, COBALTO);
      await expect(jogo.connect(bob).conquistarBandeira(1, RUBRA, { value: total }))
        .to.be.revertedWithCustomError(jogo, "FaccaoInvalida");
      await expect(jogo.connect(bob).conquistarBandeira(1, 0, { value: total }))
        .to.be.revertedWithCustomError(jogo, "FaccaoInvalida");
      await expect(jogo.connect(bob).conquistarBandeira(1, COBALTO, { value: total - 1n }))
        .to.be.revertedWithCustomError(jogo, "ValorIncorreto").withArgs(total, total - 1n);
      await expect(jogo.connect(bob).conquistarBandeira(99, COBALTO, { value: total }))
        .to.be.revertedWithCustomError(jogo, "ERC721NonexistentToken");
    });
  });

  describe("mercado secundario", function () {
    it("so o dono do NFT lista", async function () {
      const { jogo, bob } = await loadFixture(comLoteFixture);
      await expect(jogo.connect(bob).listarLoteParaVenda(1, eth("1")))
        .to.be.revertedWithCustomError(jogo, "NaoEhODono");
    });

    it("compra: 95% para o vendedor sacar, 5% para o tesouro, NFT muda de dono", async function () {
      const { jogo, alice, bob } = await loadFixture(comLoteFixture);
      await jogo.connect(alice).listarLoteParaVenda(1, eth("1"));
      const tesouroAntes = await jogo.saldoTesouro();

      await expect(jogo.connect(bob).comprarLoteNFT(1, { value: eth("1") }))
        .to.emit(jogo, "LoteVendido").withArgs(1n, alice.address, bob.address, eth("1"));

      expect(await jogo.ownerOf(1)).to.equal(bob.address);
      expect(await jogo.saquesPendentes(alice.address)).to.equal(eth("0.95"));
      expect((await jogo.saldoTesouro()) - tesouroAntes).to.equal(eth("0.05"));
      expect((await jogo.getLote(1)).precoVendaNFT).to.equal(0n); // a listagem acabou
    });

    it("transferir o NFT por fora cancela a listagem", async function () {
      const { jogo, alice, bob, carol } = await loadFixture(comLoteFixture);
      await jogo.connect(alice).listarLoteParaVenda(1, eth("1"));
      await jogo.connect(alice).transferFrom(alice.address, bob.address, 1);
      await expect(jogo.connect(carol).comprarLoteNFT(1, { value: eth("1") }))
        .to.be.revertedWithCustomError(jogo, "NaoEstaAVenda");
    });

    it("so o dono do NFT troca a arte, mesmo sem ter a bandeira", async function () {
      const { jogo, alice, bob } = await loadFixture(comLoteFixture);
      const [, total] = await jogo.precoConquista(1, COBALTO);
      await jogo.connect(bob).conquistarBandeira(1, COBALTO, { value: total });

      await expect(jogo.connect(bob).atualizarArte(1, IMG, LINK))
        .to.be.revertedWithCustomError(jogo, "NaoEhODono");
      await expect(jogo.connect(alice).atualizarArte(1, "https://nova.png", LINK))
        .to.emit(jogo, "ArteAtualizada");
      await expect(jogo.connect(alice).atualizarArte(1, 'quebra"json', LINK))
        .to.be.revertedWithCustomError(jogo, "TextoInvalido");
    });
  });

  describe("saques", function () {
    it("sacarRecompensas envia o ETH e zera o saldo", async function () {
      const { jogo, alice, bob } = await loadFixture(comLoteFixture);
      await jogo.connect(alice).listarLoteParaVenda(1, eth("1"));
      await jogo.connect(bob).comprarLoteNFT(1, { value: eth("1") });

      await expect(jogo.connect(alice).sacarRecompensas())
        .to.changeEtherBalances([alice, jogo], [eth("0.95"), -eth("0.95")]);
      await expect(jogo.connect(alice).sacarRecompensas())
        .to.be.revertedWithCustomError(jogo, "NadaASacar");
    });

    it("so o dono do contrato saca o tesouro", async function () {
      const { jogo, dono, alice } = await loadFixture(comLoteFixture);
      await expect(jogo.connect(alice).sacarTesouro())
        .to.be.revertedWithCustomError(jogo, "OwnableUnauthorizedAccount").withArgs(alice.address);
      await expect(jogo.connect(dono).sacarTesouro())
        .to.changeEtherBalances([dono, jogo], [eth("0.06"), -eth("0.06")]);
    });

    it("saldo do contrato = tesouro + saques pendentes", async function () {
      const { jogo, alice, bob, carol } = await loadFixture(comLoteFixture);
      const [, t1] = await jogo.precoConquista(1, COBALTO);
      await jogo.connect(bob).conquistarBandeira(1, COBALTO, { value: t1 });
      const [, t2] = await jogo.precoConquista(1, ESMERALDA);
      await jogo.connect(carol).conquistarBandeira(1, ESMERALDA, { value: t2 });

      const saldo = await ethers.provider.getBalance(await jogo.getAddress());
      const devido = (await jogo.saldoTesouro())
        + (await jogo.saquesPendentes(alice.address))
        + (await jogo.saquesPendentes(bob.address));
      expect(saldo).to.equal(devido);
    });

    it("bloqueia o saque duplo: o atacante nao consegue sacar duas vezes", async function () {
      const { jogo, bob } = await loadFixture(comLoteFixture);
      const atacante = await ethers.deployContract("AtacanteSaqueDuplo", [await jogo.getAddress()]);

      // o atacante vira detentor da bandeira, e Bob conquista dele: o atacante passa a ter saldo
      const [, t1] = await jogo.precoConquista(1, COBALTO);
      await atacante.conquistar(1, COBALTO, { value: t1 });
      const [, t2] = await jogo.precoConquista(1, ESMERALDA);
      await jogo.connect(bob).conquistarBandeira(1, ESMERALDA, { value: t2 });
      expect(await jogo.saquesPendentes(await atacante.getAddress())).to.be.greaterThan(0n);

      // no receive() ele chama sacarRecompensas de novo: a reentrada reverte, o envio falha
      await expect(atacante.sacar()).to.be.revertedWithCustomError(jogo, "FalhaNoEnvio");
    });
  });

  describe("imposto de hegemonia", function () {
    it("+50% para a faccao com mais da metade do mapa (depois de 40 celulas)", async function () {
      const { jogo, alice } = await loadFixture(deployFixture);
      const [, t] = await jogo.precoMint(0, 0, 7, 7, RUBRA); // 49 celulas
      await jogo.connect(alice).mintarLote(0, 0, 7, 7, RUBRA, IMG, LINK, { value: t });

      const [baseR, totalR] = await jogo.precoMint(10, 10, 1, 1, RUBRA);
      const [baseC, totalC] = await jogo.precoMint(10, 10, 1, 1, COBALTO);
      expect(totalR).to.equal(baseR + baseR / 2n);
      expect(totalC).to.equal(baseC);
    });
  });

  describe("preco por zona (cliques)", function () {
    it("toda zona comeca em 1x", async function () {
      const { jogo } = await loadFixture(deployFixture);
      const mults = await jogo.getMultiplicadores();
      expect(mults.every((m) => m === 10000n)).to.equal(true);
    });

    it("soma celula a celula: um 2x2 em (3,3) cruza 4 zonas", async function () {
      const { jogo, dono, bob } = await loadFixture(deployFixture);
      await expect(jogo.connect(dono).setMultiplicadores([0], [20000]))
        .to.emit(jogo, "MultiplicadorAtualizado");
      // (3,3) esta na zona 0 (2x); (4,3), (3,4), (4,4) nas zonas 1, 5 e 6 (1x)
      const [base] = await jogo.precoMint(3, 3, 2, 2, RUBRA);
      expect(base).to.equal(eth("0.05")); // 0,02 + 0,01 + 0,01 + 0,01

      await jogo.connect(bob).mintarLote(3, 3, 2, 2, RUBRA, IMG, LINK, { value: base });
      expect((await jogo.getLote(1)).precoAtualBandeira).to.equal(base);
    });

    it("so o dono muda, entre 1x e 3x, em zonas que existem", async function () {
      const { jogo, dono, alice } = await loadFixture(deployFixture);
      await expect(jogo.connect(alice).setMultiplicadores([0], [20000]))
        .to.be.revertedWithCustomError(jogo, "OwnableUnauthorizedAccount");
      await expect(jogo.connect(dono).setMultiplicadores([0], [9999]))
        .to.be.revertedWithCustomError(jogo, "MultiplicadorForaDoLimite").withArgs(9999);
      await expect(jogo.connect(dono).setMultiplicadores([0], [30001]))
        .to.be.revertedWithCustomError(jogo, "MultiplicadorForaDoLimite").withArgs(30001);
      await expect(jogo.connect(dono).setMultiplicadores([25], [20000]))
        .to.be.revertedWithCustomError(jogo, "ZonaInvalida").withArgs(25);
      await expect(jogo.connect(dono).setMultiplicadores([0, 1], [20000]))
        .to.be.revertedWithCustomError(jogo, "ListasDeTamanhoDiferente");
    });
  });

  describe("leituras", function () {
    it("tokenURI devolve JSON com a faccao atual", async function () {
      const { jogo, bob } = await loadFixture(comLoteFixture);
      const ler = async () => JSON.parse(Buffer.from((await jogo.tokenURI(1)).split(",")[1], "base64").toString());
      expect((await ler()).attributes[0].value).to.equal("Rubra");

      const [, total] = await jogo.precoConquista(1, COBALTO);
      await jogo.connect(bob).conquistarBandeira(1, COBALTO, { value: total });
      expect((await ler()).attributes[0].value).to.equal("Cobalto");
    });

    it("recusa lote maior que 10x10", async function () {
      const { jogo, alice } = await loadFixture(deployFixture);
      await expect(jogo.connect(alice).mintarLote(0, 0, 11, 1, RUBRA, IMG, LINK, { value: eth("0.11") }))
        .to.be.revertedWithCustomError(jogo, "TamanhoInvalido");
    });

    it("gas de um lote 10x10", async function () {
      const { jogo, alice } = await loadFixture(deployFixture);
      const [, total] = await jogo.precoMint(0, 0, 10, 10, RUBRA);
      const tx = await jogo.connect(alice).mintarLote(0, 0, 10, 10, RUBRA, IMG, LINK, { value: total });
      console.log("      gas do mint 10x10:", (await tx.wait()).gasUsed.toString());
    });
  });
});
