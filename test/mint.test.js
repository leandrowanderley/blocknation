const { expect } = require("chai");
const { ethers } = require("hardhat");
const { loadFixture } = require("@nomicfoundation/hardhat-network-helpers");

const VERMELHA = 1;
const AZUL = 2;
const IMG = "https://exemplo.com/anuncio.png";
const LINK = "https://exemplo.com";
const eth = (v) => ethers.parseEther(v);

describe("mintarLote", function () {
  async function deployFixture() {
    const [dono, alice, bob] = await ethers.getSigners();
    const jogo = await ethers.deployContract("PixelWarDomination");
    return { jogo, dono, alice, bob };
  }

  it("1. cobra 0.01 ETH por celula e entrega o NFT", async function () {
    const { jogo, alice } = await loadFixture(deployFixture);
    const preco = eth("0.06"); // 2 x 3 = 6 celulas
    await expect(jogo.connect(alice).mintarLote(0, 0, 2, 3, VERMELHA, IMG, LINK, { value: preco }))
      .to.emit(jogo, "LoteMintado").withArgs(1n, alice.address, 0, 0, 2, 3, VERMELHA);
    expect(await jogo.ownerOf(1)).to.equal(alice.address);
    expect(await jogo.placarFaccoes(VERMELHA)).to.equal(6n);
    expect(await jogo.saldoTesouro()).to.equal(preco);
  });

  it("2. marca as celulas do retangulo no grid", async function () {
    const { jogo, alice } = await loadFixture(deployFixture);
    await jogo.connect(alice).mintarLote(0, 0, 2, 3, VERMELHA, IMG, LINK, { value: eth("0.06") });
    const grid = await jogo.getGrid();
    expect(grid[0]).to.equal(1n);           // (0,0)
    expect(grid[1 * 20 + 1]).to.equal(1n);  // (1,1)
    expect(grid[2]).to.equal(0n);           // (2,0) livre
  });

  it("3. recusa lote sobreposto", async function () {
    const { jogo, alice, bob } = await loadFixture(deployFixture);
    await jogo.connect(alice).mintarLote(0, 0, 2, 3, VERMELHA, IMG, LINK, { value: eth("0.06") });
    await expect(jogo.connect(bob).mintarLote(1, 1, 2, 2, AZUL, IMG, LINK, { value: eth("0.04") }))
      .to.be.revertedWithCustomError(jogo, "CelulaOcupada").withArgs(1, 1);
  });

  it("4. recusa fora do grid, area zero, faccao Nenhuma e valor errado", async function () {
    const { jogo, bob } = await loadFixture(deployFixture);
    const umaCelula = eth("0.01");
    await expect(jogo.connect(bob).mintarLote(19, 0, 2, 1, VERMELHA, IMG, LINK, { value: umaCelula * 2n }))
      .to.be.revertedWithCustomError(jogo, "ForaDoGrid");
    await expect(jogo.connect(bob).mintarLote(0, 0, 0, 1, VERMELHA, IMG, LINK, { value: 0 }))
      .to.be.revertedWithCustomError(jogo, "TamanhoInvalido");
    await expect(jogo.connect(bob).mintarLote(0, 0, 1, 1, 0, IMG, LINK, { value: umaCelula }))
      .to.be.revertedWithCustomError(jogo, "FaccaoInvalida");
    await expect(jogo.connect(bob).mintarLote(0, 0, 1, 1, VERMELHA, IMG, LINK, { value: 1 }))
      .to.be.revertedWithCustomError(jogo, "ValorIncorreto").withArgs(umaCelula, 1);
  });

  it("5. aceita lote encostado na borda (x + w == 20 e y + h == 20)", async function () {
    const { jogo, alice } = await loadFixture(deployFixture);
    await jogo.connect(alice).mintarLote(18, 0, 2, 1, VERMELHA, IMG, LINK, { value: eth("0.02") });
    await jogo.connect(alice).mintarLote(0, 18, 1, 2, VERMELHA, IMG, LINK, { value: eth("0.02") });
    await jogo.connect(alice).mintarLote(19, 19, 1, 1, VERMELHA, IMG, LINK, { value: eth("0.01") });
    const grid = await jogo.getGrid();
    expect(grid[19]).to.equal(1n);           // (19,0)
    expect(grid[19 * 20]).to.equal(2n);      // (0,19)
    expect(grid[19 * 20 + 19]).to.equal(3n); // (19,19)
  });
});

describe("arte e link (TextoInvalido)", function () {
  async function deployFixture() {
    const [dono, alice] = await ethers.getSigners();
    const jogo = await ethers.deployContract("PixelWarDomination");
    return { jogo, dono, alice };
  }

  // Tenta mintar um 1x1 em (0,0) com a imagem e o link dados
  const mintar = (jogo, quem, img, link) =>
    jogo.connect(quem).mintarLote(0, 0, 1, 1, VERMELHA, img, link, { value: eth("0.01") });

  it("link: recusa sem https://, com espaco, com quebra de linha e com 101 bytes", async function () {
    const { jogo, alice } = await loadFixture(deployFixture);
    const ruins = [
      "exemplo.com",
      "http://exemplo.com",
      "javascript:alert(1)",
      "https:/",                              // menor que o prefixo
      "",
      "https://exemplo.com/a b",
      "https://exemplo.com/\n",
      "https://exemplo.com/\t",
      'https://exemplo.com/"',
      "https://exemplo.com/\\",
      "https://" + "a".repeat(93),            // 8 + 93 = 101 bytes
    ];
    for (const link of ruins) {
      await expect(mintar(jogo, alice, IMG, link), JSON.stringify(link))
        .to.be.revertedWithCustomError(jogo, "TextoInvalido");
    }
  });

  it("link: aceita https:// com exatamente 100 bytes", async function () {
    const { jogo, alice } = await loadFixture(deployFixture);
    const link = "https://" + "a".repeat(92);   // 100 bytes
    await mintar(jogo, alice, IMG, link);
    expect((await jogo.getLote(1)).linkUrl).to.equal(link);
  });

  it("imagem: recusa quebra de linha, aspas, barra invertida e mais de 256 bytes", async function () {
    const { jogo, alice } = await loadFixture(deployFixture);
    const ruins = [
      "https://exemplo.com/\n.png",
      "https://exemplo.com/\r.png",
      'https://exemplo.com/".png',
      "https://exemplo.com/\\.png",
      "a".repeat(257),
    ];
    for (const img of ruins) {
      await expect(mintar(jogo, alice, img, LINK), JSON.stringify(img))
        .to.be.revertedWithCustomError(jogo, "TextoInvalido");
    }
  });

  it("imagem: aceita 256 bytes, caminho local, espaco e vazia", async function () {
    const { jogo, alice } = await loadFixture(deployFixture);
    await mintar(jogo, alice, "a".repeat(256), LINK);
    await jogo.connect(alice).mintarLote(1, 0, 1, 1, VERMELHA, "/lotes/exemplo.svg", LINK, { value: eth("0.01") });
    await jogo.connect(alice).mintarLote(2, 0, 1, 1, VERMELHA, "https://exemplo.com/minha imagem.png", LINK, { value: eth("0.01") });
    await jogo.connect(alice).mintarLote(3, 0, 1, 1, VERMELHA, "", LINK, { value: eth("0.01") });
    expect(await jogo.nextTokenId()).to.equal(5n);
  });

  it("atualizarArte usa as mesmas regras", async function () {
    const { jogo, alice } = await loadFixture(deployFixture);
    await mintar(jogo, alice, IMG, LINK);
    await expect(jogo.connect(alice).atualizarArte(1, IMG, "http://exemplo.com"))
      .to.be.revertedWithCustomError(jogo, "TextoInvalido");
    await expect(jogo.connect(alice).atualizarArte(1, "https://x.com/\n", LINK))
      .to.be.revertedWithCustomError(jogo, "TextoInvalido");
    await expect(jogo.connect(alice).atualizarArte(1, "/lotes/novo.svg", "https://novo.com"))
      .to.emit(jogo, "ArteAtualizada").withArgs(1n, "/lotes/novo.svg", "https://novo.com");
  });
});
