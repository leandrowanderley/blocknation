const { expect } = require("chai");
const { ethers } = require("hardhat");
const { loadFixture } = require("@nomicfoundation/hardhat-network-helpers");

const VERMELHA = 1;
const AZUL = 2;
const VERDE = 3;
const IMG = "https://exemplo.com/anuncio.png";
const LINK = "https://exemplo.com";
// URL real usada no teste manual de 06/12: tem "&" na query string
const IMG_COM_E = "https://upload.wikimedia.org/wikipedia/commons/f/fc/Valorant_logo_-_pink_color_version.svg?utm_source=pt.wikipedia.org&utm_campaign=index&utm_content=original";
const eth = (v) => ethers.parseEther(v);

// Decodifica data:application/json;base64,... e o SVG que vem dentro dele
async function lerNFT(jogo, id) {
  const uri = await jogo.tokenURI(id);
  expect(uri.startsWith("data:application/json;base64,")).to.equal(true);
  const json = JSON.parse(Buffer.from(uri.split(",")[1], "base64").toString("utf8")); // lanca se o JSON for invalido
  expect(json.image.startsWith("data:image/svg+xml;base64,")).to.equal(true);
  const svg = Buffer.from(json.image.split(",")[1], "base64").toString("utf8");
  return { json, svg };
}

// Verificador minimo de XML bem formado (o projeto nao tem parser de XML):
// todo "&" abre uma entidade, nenhum "<" ou ">" solto e tags abertas e fechadas em ordem.
function erroXml(xml) {
  const eSolto = xml.match(/&(?!(amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/);
  if (eSolto) return `"&" solto perto de: ${xml.slice(eSolto.index - 10, eSolto.index + 10)}`;
  const tag = /<(\/?)([a-zA-Z][\w:-]*)((?:\s+[\w:-]+="[^"<>]*")*)\s*(\/?)>/g;
  const pilha = [];
  let pos = 0;
  let m;
  while ((m = tag.exec(xml))) {
    const entre = xml.slice(pos, m.index);
    if (/[<>]/.test(entre)) return `"<" ou ">" fora de tag: ${entre}`;
    pos = tag.lastIndex;
    const [, fecha, nome, , auto] = m;
    if (fecha) {
      if (pilha.pop() !== nome) return `fechamento errado de <${nome}>`;
    } else if (!auto) {
      pilha.push(nome);
    }
  }
  if (/[<>]/.test(xml.slice(pos))) return "sobrou tag quebrada no fim";
  if (pilha.length) return `tag sem fechar: <${pilha.at(-1)}>`;
  return null;
}

describe("NFT em SVG (tokenURI)", function () {
  async function deployFixture() {
    const [dono, alice, bob] = await ethers.getSigners();
    const jogo = await ethers.deployContract("PixelWarDomination");
    return { jogo, dono, alice, bob };
  }

  // Alice minta um 2x3 em (0,0) para a Vermelha
  async function comLoteFixture() {
    const ctx = await deployFixture();
    await ctx.jogo.connect(ctx.alice).mintarLote(0, 0, 2, 3, VERMELHA, IMG, LINK, { value: eth("0.06") });
    return ctx;
  }

  it("o verificador de XML pega SVG quebrado (sanidade do proprio teste)", function () {
    expect(erroXml('<svg><image href="a&b"/></svg>')).to.not.equal(null);
    expect(erroXml('<svg><image href="a<b"/></svg>')).to.not.equal(null);
    expect(erroXml("<svg><rect></svg>")).to.not.equal(null);
    expect(erroXml('<svg><image href="a&amp;b"/><text>#1</text></svg>')).to.equal(null);
  });

  it("JSON valido com name, description, external_url, image e attributes", async function () {
    const { jogo } = await loadFixture(comLoteFixture);
    const { json } = await lerNFT(jogo, 1);
    expect(json.name).to.equal("Lote #1");
    expect(json.description).to.be.a("string").and.not.equal("");
    expect(json.external_url).to.equal(LINK);
    expect(json.attributes).to.deep.equal([
      { trait_type: "Facção", value: "Vermelha" },
      { trait_type: "Área", value: 6 },
      { trait_type: "Posição", value: "0,0" },
      { trait_type: "Tamanho", value: "2x3" },
    ]);
  });

  it("SVG na proporcao do lote, com moldura e fundo da faccao, a arte e o numero", async function () {
    const { jogo } = await loadFixture(comLoteFixture);
    const { svg } = await lerNFT(jogo, 1);
    expect(erroXml(svg)).to.equal(null);
    expect(svg).to.contain('viewBox="0 0 200 300"');    // 2x3
    expect(svg).to.contain('fill="#d32f2f"');           // moldura Vermelha
    expect(svg).to.contain('fill="#ffcdd2"');           // fundo Vermelha
    expect(svg).to.contain(`<image href="${IMG}"`);
    expect(svg).to.contain(">#1</text>");
  });

  it("a cor do SVG muda depois de uma conquista", async function () {
    const { jogo, bob } = await loadFixture(comLoteFixture);
    const [, total] = await jogo.precoConquista(1, AZUL);
    await jogo.connect(bob).conquistarBandeira(1, AZUL, { value: total });

    const { json, svg } = await lerNFT(jogo, 1);
    expect(svg).to.contain('fill="#1976d2"');           // moldura Azul
    expect(svg).to.contain('fill="#bbdefb"');
    expect(svg).to.not.contain("#d32f2f");              // a Vermelha sumiu
    expect(json.attributes[0].value).to.equal("Azul");
  });

  it("Verde tem a sua cor e a posicao/tamanho seguem o lote", async function () {
    const { jogo, alice } = await loadFixture(deployFixture);
    await jogo.connect(alice).mintarLote(17, 4, 3, 1, VERDE, IMG, LINK, { value: eth("0.03") });
    const { json, svg } = await lerNFT(jogo, 1);
    expect(svg).to.contain('fill="#388e3c"');
    expect(svg).to.contain('viewBox="0 0 300 100"');
    expect(json.attributes[2].value).to.equal("17,4");
    expect(json.attributes[3].value).to.equal("3x1");
  });

  it("imageURI com & (URL real) gera SVG valido, com &amp;", async function () {
    const { jogo, alice } = await loadFixture(deployFixture);
    await jogo.connect(alice).mintarLote(0, 0, 2, 2, AZUL, IMG_COM_E, LINK, { value: eth("0.04") });
    const { svg } = await lerNFT(jogo, 1);
    expect(erroXml(svg)).to.equal(null);
    expect(svg).to.contain("index&amp;utm_content=original");
    expect(svg).to.not.contain("&utm_");
    expect((await jogo.getLotes(1, 1))[0].imageURI).to.equal(IMG_COM_E); // o dado guardado nao muda
  });

  it("imageURI com < e > tambem e escapado", async function () {
    const { jogo, alice } = await loadFixture(deployFixture);
    await jogo.connect(alice).mintarLote(0, 0, 1, 1, AZUL, "https://x.com/<b>&", LINK, { value: eth("0.01") });
    const { svg } = await lerNFT(jogo, 1);
    expect(erroXml(svg)).to.equal(null);
    expect(svg).to.contain('href="https://x.com/&lt;b&gt;&amp;"');
  });

  it("imageURI vazio: sem <image>, mas com moldura e numero", async function () {
    const { jogo, alice } = await loadFixture(deployFixture);
    await jogo.connect(alice).mintarLote(0, 0, 1, 1, VERMELHA, "", LINK, { value: eth("0.01") });
    const { svg } = await lerNFT(jogo, 1);
    expect(erroXml(svg)).to.equal(null);
    expect(svg).to.not.contain("<image");
    expect(svg).to.contain('fill="#d32f2f"');
    expect(svg).to.contain(">#1</text>");
  });

  it("pior caso: lote 10x10 com 256 bytes de & continua valido", async function () {
    const { jogo, alice } = await loadFixture(deployFixture);
    await jogo.connect(alice).mintarLote(10, 10, 10, 10, VERDE, "&".repeat(256), LINK, { value: eth("1") });
    const { svg } = await lerNFT(jogo, 1);
    expect(erroXml(svg)).to.equal(null);
    expect(svg).to.contain("&amp;".repeat(256));
    console.log("      gas do tokenURI no pior caso:", (await jogo.tokenURI.estimateGas(1)).toString());
  });

  it("lote inexistente reverte com ERC721NonexistentToken", async function () {
    const { jogo } = await loadFixture(comLoteFixture);
    await expect(jogo.tokenURI(2)).to.be.revertedWithCustomError(jogo, "ERC721NonexistentToken").withArgs(2);
  });
});
