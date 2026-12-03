const { expect } = require("chai");
const { ethers } = require("hardhat");
const { loadFixture } = require("@nomicfoundation/hardhat-network-helpers");

const RUBRA = 1;
const COBALTO = 2;
const IMG = "https://exemplo.com/anuncio.png";
const LINK = "https://exemplo.com";

describe("mintarLote", function () {
  async function deployFixture() {
    const [dono, alice, bob] = await ethers.getSigners();
    const jogo = await ethers.deployContract("PixelWarDomination");
    return { jogo, dono, alice, bob };
  }

  it("1. cobra 0.01 ETH por celula e entrega o NFT", async function () {
    const { jogo, alice } = await loadFixture(deployFixture);
    const preco = ethers.parseEther("0.06"); // 2 x 3 = 6 celulas
    await expect(jogo.connect(alice).mintarLote(0, 0, 2, 3, RUBRA, IMG, LINK, { value: preco }))
      .to.emit(jogo, "LoteMintado").withArgs(1n, alice.address, 0, 0, 2, 3, RUBRA);
    expect(await jogo.ownerOf(1)).to.equal(alice.address);
    expect(await jogo.placarFaccoes(RUBRA)).to.equal(6n);
    expect(await jogo.saldoTesouro()).to.equal(preco);
  });

  it("2. marca as celulas do retangulo no grid", async function () {
    const { jogo, alice } = await loadFixture(deployFixture);
    await jogo.connect(alice).mintarLote(0, 0, 2, 3, RUBRA, IMG, LINK, { value: ethers.parseEther("0.06") });
    const grid = await jogo.getGrid();
    expect(grid[0]).to.equal(1n);           // (0,0)
    expect(grid[1 * 20 + 1]).to.equal(1n);  // (1,1)
    expect(grid[2]).to.equal(0n);           // (2,0) livre
  });

  it("3. recusa lote sobreposto", async function () {
    const { jogo, alice, bob } = await loadFixture(deployFixture);
    await jogo.connect(alice).mintarLote(0, 0, 2, 3, RUBRA, IMG, LINK, { value: ethers.parseEther("0.06") });
    await expect(jogo.connect(bob).mintarLote(1, 1, 2, 2, COBALTO, IMG, LINK, { value: ethers.parseEther("0.04") }))
      .to.be.revertedWithCustomError(jogo, "CelulaOcupada").withArgs(1, 1);
  });

  it("4. recusa fora do grid, area zero, faccao Nenhuma e valor errado", async function () {
    const { jogo, bob } = await loadFixture(deployFixture);
    const umaCelula = ethers.parseEther("0.01");
    await expect(jogo.connect(bob).mintarLote(19, 0, 2, 1, RUBRA, IMG, LINK, { value: umaCelula * 2n }))
      .to.be.revertedWithCustomError(jogo, "ForaDoGrid");
    await expect(jogo.connect(bob).mintarLote(0, 0, 0, 1, RUBRA, IMG, LINK, { value: 0 }))
      .to.be.revertedWithCustomError(jogo, "TamanhoInvalido");
    await expect(jogo.connect(bob).mintarLote(0, 0, 1, 1, 0, IMG, LINK, { value: umaCelula }))
      .to.be.revertedWithCustomError(jogo, "FaccaoInvalida");
    await expect(jogo.connect(bob).mintarLote(0, 0, 1, 1, RUBRA, IMG, LINK, { value: 1 }))
      .to.be.revertedWithCustomError(jogo, "ValorIncorreto").withArgs(umaCelula, 1);
  });
});
