const { expect } = require("chai");
const { ethers } = require("hardhat");
const { loadFixture } = require("@nomicfoundation/hardhat-network-helpers");
const { JOGADORES, OPERADOR, AZUL, popularMundo, celulasClicadas } = require("../scripts/mundo");

// Roda o mesmo roteiro do npm run seed:local num deploy limpo e confere o card J-S1.
describe("Seed (mundo populado)", function () {
  async function mundoFixture() {
    const contas = await ethers.getSigners();
    const jogo = await ethers.deployContract("PixelWarDomination");
    await popularMundo(jogo, contas);
    const [placar, totalOcupado, tesouro, multiplicadores, lider, operador] = await jogo.getEstado();
    const lotes = await jogo.getLotes(1, 100);
    return { jogo, contas, placar, totalOcupado, tesouro, multiplicadores, lider, operador, lotes };
  }

  it("de 14 a 20 lotes, de 1x1 a 6x5, ocupando de 45% a 65% do mapa", async function () {
    const { lotes, totalOcupado } = await loadFixture(mundoFixture);
    expect(lotes.length).to.be.within(14, 20);
    for (const l of lotes) {
      expect(Number(l.w)).to.be.within(1, 6);
      expect(Number(l.h)).to.be.within(1, 5);
    }
    expect(Number(totalOcupado)).to.be.within(180, 260); // 45% e 65% de 400
  });

  it("deixa areas livres em varias zonas", async function () {
    const { jogo } = await loadFixture(mundoFixture);
    const grid = await jogo.getGrid();
    const zonasComLivre = new Set();
    grid.forEach((token, i) => {
      if (token === 0n) zonasComLivre.add(Math.floor(Math.floor(i / 20) / 4) * 5 + Math.floor((i % 20) / 4));
    });
    expect(zonasComLivre.size).to.be.at.least(10);
  });

  it("as tres faccoes tem area e uma fica perto de 50% (Azul, com o imposto ativo)", async function () {
    const { jogo, placar, totalOcupado, lider } = await loadFixture(mundoFixture);
    for (let f = 1; f <= 3; f++) expect(placar[f]).to.be.greaterThan(0n);
    expect(placar[1] + placar[2] + placar[3]).to.equal(totalOcupado);
    expect(lider).to.equal(BigInt(AZUL));
    const parte = Number(placar[AZUL]) / Number(totalOcupado);
    expect(parte).to.be.within(0.5, 0.55);
    expect(await jogo.emHegemonia(AZUL)).to.equal(true);
  });

  it("o operador e a conta #1 e o centro ficou mais caro", async function () {
    const { contas, operador, multiplicadores } = await loadFixture(mundoFixture);
    expect(operador).to.equal(contas[OPERADOR].address);
    expect(multiplicadores[12]).to.equal(25000n);
    expect(multiplicadores[0]).to.equal(10000n);
  });

  it("de 10 a 15 conquistas, com uma sequencia no mesmo lote", async function () {
    const { jogo } = await loadFixture(mundoFixture);
    const eventos = await jogo.queryFilter(jogo.filters.BandeiraConquistada());
    expect(eventos.length).to.be.within(10, 15);
    const porLote = {};
    for (const e of eventos) porLote[e.args.tokenId] = (porLote[e.args.tokenId] ?? 0) + 1;
    expect(Math.max(...Object.values(porLote))).to.be.at.least(3);
  });

  it("3 lotes a venda, um deles de jogador, e uma venda real aconteceu", async function () {
    const { jogo, contas, lotes } = await loadFixture(mundoFixture);
    const aVenda = lotes.filter((l) => l.precoVendaNFT > 0n);
    expect(aVenda.length).to.equal(3);
    const jogadores = JOGADORES.map((i) => contas[i].address);
    expect(aVenda.some((l) => jogadores.includes(l.dono))).to.equal(true);
    expect((await jogo.queryFilter(jogo.filters.LoteVendido())).length).to.equal(1);
  });

  it("cada jogador tem lote e bandeira, e algum tem saque pendente", async function () {
    const { jogo, contas, lotes } = await loadFixture(mundoFixture);
    let comSaque = 0;
    for (const i of JOGADORES) {
      const endereco = contas[i].address;
      expect(lotes.some((l) => l.dono === endereco), `jogador #${i} sem lote`).to.equal(true);
      expect(lotes.some((l) => l.detentorBandeira === endereco), `jogador #${i} sem bandeira`).to.equal(true);
      if ((await jogo.saquesPendentes(endereco)) > 0n) comSaque++;
    }
    expect(comSaque).to.be.at.least(1);
  });

  it("invariante: saldo do contrato = tesouro + saques pendentes", async function () {
    const { jogo, contas, tesouro } = await loadFixture(mundoFixture);
    let pendentes = 0n;
    for (const c of contas) pendentes += await jogo.saquesPendentes(c.address);
    expect(await ethers.provider.getBalance(await jogo.getAddress())).to.equal(tesouro + pendentes);
  });

  it("imagens locais (sem hotlink) e links https", async function () {
    const { lotes } = await loadFixture(mundoFixture);
    for (const l of lotes) {
      expect(l.imageURI).to.match(/^\/lotes\/[a-z0-9-]+\.svg$/);
      expect(l.linkUrl.startsWith("https://")).to.equal(true);
    }
  });

  it("rodar o seed de novo no mesmo contrato para com mensagem clara", async function () {
    const { jogo, contas } = await loadFixture(mundoFixture);
    await expect(popularMundo(jogo, contas)).to.be.rejectedWith(/reinicie o no/);
  });

  it("as celulas clicadas pertencem aos lotes escolhidos", async function () {
    const { jogo } = await loadFixture(mundoFixture);
    const celulas = celulasClicadas();
    expect(new Set(celulas).size).to.equal(celulas.length); // sem repetir celula
    for (const c of celulas) {
      expect(c).to.be.within(0, 399);
      expect(await jogo.celulaParaToken(c)).to.not.equal(0n);
    }
  });
});
