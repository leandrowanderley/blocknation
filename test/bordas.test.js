const { expect } = require("chai");
const { ethers } = require("hardhat");
const { loadFixture } = require("@nomicfoundation/hardhat-network-helpers");

// Bordas e regras que a revisao independente de 06/12 apontou sem teste ou com comportamento a corrigir
// (Blocknation-Docs/gestao/REVISAO_CONTRATO.md, achados M-01 a B-06).

const VERMELHA = 1;
const AZUL = 2;
const VERDE = 3;
const IMG = "https://exemplo.com/anuncio.png";
const LINK = "https://exemplo.com";
const eth = (v) => ethers.parseEther(v);

describe("Bordas e regras apontadas na revisao", function () {
  async function deployFixture() {
    const [dono, alice, bob, carol, dave] = await ethers.getSigners();
    const jogo = await ethers.deployContract("PixelWarDomination");
    return { jogo, dono, alice, bob, carol, dave };
  }

  // Alice minta um 2x3 da Vermelha em (0,0) por 0,06 ETH
  async function comLoteFixture() {
    const ctx = await deployFixture();
    await ctx.jogo.connect(ctx.alice).mintarLote(0, 0, 2, 3, VERMELHA, IMG, LINK, { value: eth("0.06") });
    return ctx;
  }

  // Lote 1 como acima e um 7x7 da Azul (Carol): 55 celulas, 49 Azuis -> Azul em hegemonia
  async function comHegemoniaAzulFixture() {
    const ctx = await comLoteFixture();
    await ctx.jogo.connect(ctx.carol).mintarLote(10, 10, 7, 7, AZUL, IMG, LINK, { value: eth("0.49") });
    return ctx;
  }

  // Lote 1 listado por Alice por 0,5 ETH
  async function listadoFixture() {
    const ctx = await comLoteFixture();
    await ctx.jogo.connect(ctx.alice).listarLoteParaVenda(1, eth("0.5"));
    return ctx;
  }

  describe("precoMint e precoConquista validam a entrada (M-02)", function () {
    it("precoMint recusa retangulo fora do mapa em vez de somar a zona errada", async function () {
      const { jogo } = await loadFixture(deployFixture);
      await expect(jogo.precoMint(19, 0, 2, 1, VERMELHA)).to.be.revertedWithCustomError(jogo, "ForaDoGrid");
      await expect(jogo.precoMint(0, 19, 1, 2, VERMELHA)).to.be.revertedWithCustomError(jogo, "ForaDoGrid");
      await expect(jogo.precoMint(0, 208, 1, 1, VERMELHA)).to.be.revertedWithCustomError(jogo, "ForaDoGrid");
      await expect(jogo.precoMint(0, 0, 0, 1, VERMELHA)).to.be.revertedWithCustomError(jogo, "TamanhoInvalido");
      await expect(jogo.precoMint(0, 0, 1, 11, VERMELHA)).to.be.revertedWithCustomError(jogo, "TamanhoInvalido");
      await expect(jogo.precoMint(0, 0, 1, 1, 0)).to.be.revertedWithCustomError(jogo, "FaccaoInvalida");
      const [base] = await jogo.precoMint(18, 19, 2, 1, VERMELHA); // borda valida continua funcionando
      expect(base).to.equal(eth("0.02"));
    });

    it("precoConquista recusa lote inexistente, Nenhuma e a mesma faccao", async function () {
      const { jogo } = await loadFixture(comLoteFixture);
      await expect(jogo.precoConquista(999, AZUL)).to.be.revertedWithCustomError(jogo, "ERC721NonexistentToken").withArgs(999);
      await expect(jogo.precoConquista(0, AZUL)).to.be.revertedWithCustomError(jogo, "ERC721NonexistentToken").withArgs(0);
      await expect(jogo.precoConquista(1, VERMELHA)).to.be.revertedWithCustomError(jogo, "FaccaoInvalida");
      await expect(jogo.precoConquista(1, 0)).to.be.revertedWithCustomError(jogo, "FaccaoInvalida");
    });

    it("mintarLote: ordem das checagens e bordas de altura", async function () {
      const { jogo, alice } = await loadFixture(deployFixture);
      const mint = (x, y, w, h, f, img = IMG, link = LINK) => jogo.connect(alice).mintarLote(x, y, w, h, f, img, link, { value: 0 });
      await expect(mint(0, 0, 1, 0, VERMELHA)).to.be.revertedWithCustomError(jogo, "TamanhoInvalido");
      await expect(mint(0, 0, 1, 11, VERMELHA)).to.be.revertedWithCustomError(jogo, "TamanhoInvalido");
      await expect(mint(0, 15, 1, 6, VERMELHA)).to.be.revertedWithCustomError(jogo, "ForaDoGrid");
      // varios problemas juntos: tamanho > grid > faccao > arte > valor
      await expect(mint(19, 0, 11, 1, 0, "\n", "x")).to.be.revertedWithCustomError(jogo, "TamanhoInvalido");
      await expect(mint(19, 0, 2, 1, 0, "\n", "x")).to.be.revertedWithCustomError(jogo, "ForaDoGrid");
      await expect(mint(0, 0, 1, 1, 0, "\n", "x")).to.be.revertedWithCustomError(jogo, "FaccaoInvalida");
      await expect(mint(0, 0, 1, 1, VERMELHA, "\n", "x")).to.be.revertedWithCustomError(jogo, "TextoInvalido");
      await expect(mint(0, 0, 1, 1, VERMELHA)).to.be.revertedWithCustomError(jogo, "ValorIncorreto");
    });
  });

  describe("mercado", function () {
    it("comprar lote inexistente da o erro do ERC-721 (B-01)", async function () {
      const { jogo, bob } = await loadFixture(listadoFixture);
      await expect(jogo.connect(bob).comprarLoteNFT(999, { value: 1 })).to.be.revertedWithCustomError(jogo, "ERC721NonexistentToken").withArgs(999);
      await expect(jogo.connect(bob).comprarLoteNFT(0, { value: 1 })).to.be.revertedWithCustomError(jogo, "ERC721NonexistentToken").withArgs(0);
    });

    it("contrato comprador que nao sabe receber NFT e recusado, sem mexer em nada (M-01)", async function () {
      const { jogo, alice } = await loadFixture(listadoFixture);
      const comprador = await ethers.deployContract("CompradorSemReceiver");
      await expect(comprador.comprar(await jogo.getAddress(), 1, { value: eth("0.5") }))
        .to.be.revertedWithCustomError(jogo, "ERC721InvalidReceiver")
        .withArgs(await comprador.getAddress());
      expect(await jogo.ownerOf(1)).to.equal(alice.address);
      expect((await jogo.getLote(1)).precoVendaNFT).to.equal(eth("0.5")); // continua a venda
      expect(await jogo.saquesPendentes(alice.address)).to.equal(0n);
    });

    it("compra com valor a menor ou a maior reverte com ValorIncorreto", async function () {
      const { jogo, bob } = await loadFixture(listadoFixture);
      await expect(jogo.connect(bob).comprarLoteNFT(1, { value: eth("0.4") }))
        .to.be.revertedWithCustomError(jogo, "ValorIncorreto").withArgs(eth("0.5"), eth("0.4"));
      await expect(jogo.connect(bob).comprarLoteNFT(1, { value: eth("0.6") }))
        .to.be.revertedWithCustomError(jogo, "ValorIncorreto").withArgs(eth("0.5"), eth("0.6"));
    });

    it("listar por 0 cancela a venda", async function () {
      const { jogo, alice, bob } = await loadFixture(listadoFixture);
      await expect(jogo.connect(alice).listarLoteParaVenda(1, 0)).to.emit(jogo, "LoteListadoVenda").withArgs(1, 0);
      await expect(jogo.connect(bob).comprarLoteNFT(1, { value: eth("0.5") })).to.be.revertedWithCustomError(jogo, "NaoEstaAVenda");
    });

    it("safeTransferFrom tambem cancela a listagem", async function () {
      const { jogo, alice, bob } = await loadFixture(listadoFixture);
      await expect(jogo.connect(alice)["safeTransferFrom(address,address,uint256)"](alice.address, bob.address, 1))
        .to.emit(jogo, "LoteListadoVenda").withArgs(1, 0);
      expect((await jogo.getLote(1)).precoVendaNFT).to.equal(0n);
    });

    it("aprovacao do ERC-721 nao da direito de listar nem de trocar a arte, e a compra limpa a aprovacao", async function () {
      const { jogo, alice, bob, carol } = await loadFixture(listadoFixture);
      await jogo.connect(alice).approve(bob.address, 1);
      await jogo.connect(alice).setApprovalForAll(bob.address, true);
      await expect(jogo.connect(bob).listarLoteParaVenda(1, 1)).to.be.revertedWithCustomError(jogo, "NaoEhODono");
      await expect(jogo.connect(bob).atualizarArte(1, IMG, LINK)).to.be.revertedWithCustomError(jogo, "NaoEhODono");
      await jogo.connect(carol).comprarLoteNFT(1, { value: eth("0.5") });
      expect(await jogo.getApproved(1)).to.equal(ethers.ZeroAddress);
    });

    it("depois da compra, so o novo dono troca a arte, e a arte fica gravada", async function () {
      const { jogo, alice, bob } = await loadFixture(listadoFixture);
      await jogo.connect(bob).comprarLoteNFT(1, { value: eth("0.5") });
      await expect(jogo.connect(alice).atualizarArte(1, IMG, LINK)).to.be.revertedWithCustomError(jogo, "NaoEhODono");
      await jogo.connect(bob).atualizarArte(1, "/lotes/bob.svg", "https://bob.example");
      const lote = await jogo.getLote(1);
      expect(lote.imageURI).to.equal("/lotes/bob.svg");
      expect(lote.linkUrl).to.equal("https://bob.example");
    });
  });

  describe("valores e precos", function () {
    it("mint sob hegemonia cobra o imposto, mas guarda como preco da bandeira so a base", async function () {
      const { jogo, dave } = await loadFixture(comHegemoniaAzulFixture);
      const [base, total] = await jogo.precoMint(0, 10, 1, 1, AZUL);
      expect(total).to.equal((base * 3n) / 2n);
      await jogo.connect(dave).mintarLote(0, 10, 1, 1, AZUL, IMG, LINK, { value: total });
      expect((await jogo.getLote(3)).precoAtualBandeira).to.equal(base);
    });

    it("mint e conquista com valor a maior revertem (valor exato, sem troco)", async function () {
      const { jogo, bob } = await loadFixture(comLoteFixture);
      await expect(jogo.connect(bob).mintarLote(5, 5, 1, 1, VERDE, IMG, LINK, { value: eth("0.02") }))
        .to.be.revertedWithCustomError(jogo, "ValorIncorreto").withArgs(eth("0.01"), eth("0.02"));
      const [, total] = await jogo.precoConquista(1, AZUL);
      await expect(jogo.connect(bob).conquistarBandeira(1, AZUL, { value: total + 1n }))
        .to.be.revertedWithCustomError(jogo, "ValorIncorreto").withArgs(total, total + 1n);
    });

    it("multiplicador de zona nao muda o preco da conquista (so o do mint)", async function () {
      const { jogo, dono } = await loadFixture(comLoteFixture);
      const [antes] = await jogo.precoConquista(1, AZUL);
      await jogo.connect(dono).setMultiplicadores([0], [30000]);
      const [depois] = await jogo.precoConquista(1, AZUL);
      expect(depois).to.equal(antes);
    });

    it("ETH enviado direto ao contrato e recusado", async function () {
      const { jogo, alice } = await loadFixture(deployFixture);
      await expect(alice.sendTransaction({ to: await jogo.getAddress(), value: 1 })).to.be.reverted;
    });
  });

  describe("saques e posse do contrato", function () {
    it("saques emitem Saque com quem recebeu; tesouro zerado reverte NadaASacar", async function () {
      const { jogo, dono, alice, bob } = await loadFixture(comLoteFixture);
      await expect(jogo.connect(dono).sacarTesouro()).to.emit(jogo, "Saque").withArgs(dono.address, eth("0.06"));
      await expect(jogo.connect(dono).sacarTesouro()).to.be.revertedWithCustomError(jogo, "NadaASacar");

      const [base, total] = await jogo.precoConquista(1, AZUL);
      await jogo.connect(bob).conquistarBandeira(1, AZUL, { value: total });
      await expect(jogo.connect(alice).sacarRecompensas()).to.emit(jogo, "Saque").withArgs(alice.address, (base * 90n) / 100n);
    });

    it("o evento do saque do tesouro registra quem recebeu, mesmo se a posse mudar durante o envio (B-02)", async function () {
      const { jogo, alice, bob } = await loadFixture(comLoteFixture);
      const donoContrato = await ethers.deployContract("DonoQueTransfereNoSaque");
      await donoContrato.configurar(await jogo.getAddress(), bob.address);
      await jogo.transferOwnership(await donoContrato.getAddress());

      await expect(donoContrato.sacar()).to.emit(jogo, "Saque").withArgs(await donoContrato.getAddress(), eth("0.06"));
      expect(await jogo.owner()).to.equal(bob.address); // a posse mudou, mas o ETH foi para quem sacou
    });

    it("renunciar a posse e recusado: o tesouro nunca fica sem dono (B-05)", async function () {
      const { jogo, dono, alice } = await loadFixture(deployFixture);
      await expect(jogo.connect(dono).renounceOwnership()).to.be.revertedWithCustomError(jogo, "NaoAutorizado");
      await expect(jogo.connect(alice).renounceOwnership()).to.be.revertedWithCustomError(jogo, "NaoAutorizado");
      expect(await jogo.owner()).to.equal(dono.address);
    });
  });

  it("LoteMintado sai antes do Transfer do NFT (B-03)", async function () {
    const { jogo, alice } = await loadFixture(deployFixture);
    const tx = await jogo.connect(alice).mintarLote(0, 0, 1, 1, VERMELHA, IMG, LINK, { value: eth("0.01") });
    const nomes = (await tx.wait()).logs.map((log) => jogo.interface.parseLog(log)?.name);
    expect(nomes.indexOf("LoteMintado")).to.be.lessThan(nomes.indexOf("Transfer"));
  });
});
