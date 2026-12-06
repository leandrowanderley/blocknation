const { expect } = require("chai");
const { ethers } = require("hardhat");
const { loadFixture } = require("@nomicfoundation/hardhat-network-helpers");

const VERMELHA = 1;
const AZUL = 2;
const VERDE = 3;
const IMG = "https://exemplo.com/anuncio.png";
const LINK = "https://exemplo.com";
const eth = (v) => ethers.parseEther(v);

describe("PixelWarDomination: o resto do jogo", function () {
  async function deployFixture() {
    const [dono, alice, bob, carol, operador] = await ethers.getSigners();
    const jogo = await ethers.deployContract("PixelWarDomination");
    return { jogo, dono, alice, bob, carol, operador };
  }

  // Alice minta um lote 2x3 em (0,0) para a Vermelha: 6 celulas = 0,06 ETH
  async function comLoteFixture() {
    const ctx = await deployFixture();
    const [, total] = await ctx.jogo.precoMint(0, 0, 2, 3, VERMELHA);
    await ctx.jogo.connect(ctx.alice).mintarLote(0, 0, 2, 3, VERMELHA, IMG, LINK, { value: total });
    return ctx;
  }

  // Lote 1 como acima e, depois dele, Carol minta um 7x7 da Azul em (10,10).
  // O 7x7 nao paga imposto (o mapa tinha 6 celulas, menos que 40). Depois dele:
  // 55 celulas ocupadas, 49 da Azul -> a Azul esta em hegemonia.
  async function comHegemoniaAzulFixture() {
    const ctx = await comLoteFixture();
    const [base, total] = await ctx.jogo.precoMint(10, 10, 7, 7, AZUL);
    expect(total).to.equal(base);
    await ctx.jogo.connect(ctx.carol).mintarLote(10, 10, 7, 7, AZUL, IMG, LINK, { value: total });
    return ctx;
  }

  describe("conquistarBandeira", function () {
    it("cobra +20%, credita 90% da base ao defensor e move os pontos", async function () {
      const { jogo, alice, bob } = await loadFixture(comLoteFixture);
      const [base, total] = await jogo.precoConquista(1, AZUL);
      expect(base).to.equal(eth("0.072")); // 0,06 x 1,2

      await expect(jogo.connect(bob).conquistarBandeira(1, AZUL, { value: total }))
        .to.emit(jogo, "BandeiraConquistada").withArgs(1n, bob.address, VERMELHA, AZUL, total, base);

      expect(await jogo.saquesPendentes(alice.address)).to.equal((base * 90n) / 100n);
      expect(await jogo.placarFaccoes(VERMELHA)).to.equal(0n);
      expect(await jogo.placarFaccoes(AZUL)).to.equal(6n);
    });

    it("conta exata sem hegemonia: paga 0,072, detentor 0,0648, tesouro 0,0072", async function () {
      const { jogo, alice, bob } = await loadFixture(comLoteFixture);
      const tesouroAntes = await jogo.saldoTesouro();
      const [base, total] = await jogo.precoConquista(1, AZUL);
      expect(base).to.equal(eth("0.072"));
      expect(total).to.equal(eth("0.072"));

      await expect(jogo.connect(bob).conquistarBandeira(1, AZUL, { value: total }))
        .to.changeEtherBalances([bob, jogo], [-eth("0.072"), eth("0.072")]);
      expect(await jogo.saquesPendentes(alice.address)).to.equal(eth("0.0648"));
      expect((await jogo.saldoTesouro()) - tesouroAntes).to.equal(eth("0.0072"));
      expect((await jogo.getLote(1)).precoAtualBandeira).to.equal(eth("0.072"));
    });

    it("conta exata com hegemonia da atacante: paga 0,108, detentor 0,0648, tesouro 0,0432", async function () {
      const { jogo, alice, bob } = await loadFixture(comHegemoniaAzulFixture);
      expect(await jogo.emHegemonia(AZUL)).to.equal(true);
      const tesouroAntes = await jogo.saldoTesouro();
      const [base, total] = await jogo.precoConquista(1, AZUL);
      expect(base).to.equal(eth("0.072"));
      expect(total).to.equal(eth("0.108")); // 0,072 x 1,5

      await expect(jogo.connect(bob).conquistarBandeira(1, AZUL, { value: total }))
        .to.emit(jogo, "BandeiraConquistada")
        .withArgs(1n, bob.address, VERMELHA, AZUL, eth("0.108"), eth("0.072"));
      expect(await jogo.saquesPendentes(alice.address)).to.equal(eth("0.0648")); // sem o imposto
      expect((await jogo.saldoTesouro()) - tesouroAntes).to.equal(eth("0.0432")); // 0,0072 + imposto 0,036
    });

    it("com imposto: cobra x1,5 e guarda o preco da bandeira sem o imposto", async function () {
      const { jogo, bob, carol } = await loadFixture(comHegemoniaAzulFixture);
      const [, total] = await jogo.precoConquista(1, AZUL);
      await jogo.connect(bob).conquistarBandeira(1, AZUL, { value: total });
      expect((await jogo.getLote(1)).precoAtualBandeira).to.equal(eth("0.072"));

      // a proxima conquista parte de 0,072 (e nao de 0,108): 0,072 x 1,2 = 0,0864
      const [base2] = await jogo.precoConquista(1, VERDE);
      expect(base2).to.equal(eth("0.0864"));
      await jogo.connect(carol).conquistarBandeira(1, VERDE, { value: base2 });
    });

    it("NAO muda o dono do NFT, so o detentor da bandeira", async function () {
      const { jogo, alice, bob } = await loadFixture(comLoteFixture);
      const [, total] = await jogo.precoConquista(1, AZUL);
      await jogo.connect(bob).conquistarBandeira(1, AZUL, { value: total });

      expect(await jogo.ownerOf(1)).to.equal(alice.address);
      expect((await jogo.getLote(1)).detentorBandeira).to.equal(bob.address);
    });

    it("cada conquista encarece a seguinte em 20%", async function () {
      const { jogo, bob, carol } = await loadFixture(comLoteFixture);
      const [, t1] = await jogo.precoConquista(1, AZUL);
      await jogo.connect(bob).conquistarBandeira(1, AZUL, { value: t1 });
      const [base2] = await jogo.precoConquista(1, VERDE);
      expect(base2).to.equal(eth("0.0864")); // 0,072 x 1,2
      await jogo.connect(carol).conquistarBandeira(1, VERDE, { value: base2 });
      expect((await jogo.getLote(1)).precoAtualBandeira).to.equal(base2);
    });

    it("tres conquistas seguidas seguem 0,06 x 1,2^n", async function () {
      const { jogo, alice, bob, carol } = await loadFixture(comLoteFixture);
      const esperados = [eth("0.072"), eth("0.0864"), eth("0.10368")];
      const rodadas = [[bob, AZUL], [carol, VERDE], [alice, VERMELHA]];
      for (let n = 0; n < 3; n++) {
        const [quem, faccao] = rodadas[n];
        const [base, total] = await jogo.precoConquista(1, faccao);
        expect(base).to.equal(esperados[n]);
        await jogo.connect(quem).conquistarBandeira(1, faccao, { value: total });
        expect((await jogo.getLote(1)).precoAtualBandeira).to.equal(esperados[n]);
      }
    });

    it("o dono do NFT pode conquistar o proprio lote", async function () {
      const { jogo, alice } = await loadFixture(comLoteFixture);
      const [base, total] = await jogo.precoConquista(1, AZUL);
      await expect(jogo.connect(alice).conquistarBandeira(1, AZUL, { value: total }))
        .to.emit(jogo, "BandeiraConquistada").withArgs(1n, alice.address, VERMELHA, AZUL, total, base);
      const lote = await jogo.getLote(1);
      expect(lote.faccaoDominante).to.equal(AZUL);
      expect(lote.detentorBandeira).to.equal(alice.address);
      expect(await jogo.ownerOf(1)).to.equal(alice.address);
      // ela era a detentora anterior: os 90% voltam para ela mesma
      expect(await jogo.saquesPendentes(alice.address)).to.equal(eth("0.0648"));
    });

    it("recusa a mesma faccao, Nenhuma, valor errado e lote inexistente (inclusive o id 0)", async function () {
      const { jogo, bob } = await loadFixture(comLoteFixture);
      const [, total] = await jogo.precoConquista(1, AZUL);
      await expect(jogo.connect(bob).conquistarBandeira(1, VERMELHA, { value: total }))
        .to.be.revertedWithCustomError(jogo, "FaccaoInvalida");
      await expect(jogo.connect(bob).conquistarBandeira(1, 0, { value: total }))
        .to.be.revertedWithCustomError(jogo, "FaccaoInvalida");
      await expect(jogo.connect(bob).conquistarBandeira(1, AZUL, { value: total - 1n }))
        .to.be.revertedWithCustomError(jogo, "ValorIncorreto").withArgs(total, total - 1n);
      await expect(jogo.connect(bob).conquistarBandeira(99, AZUL, { value: total }))
        .to.be.revertedWithCustomError(jogo, "ERC721NonexistentToken").withArgs(99);
      await expect(jogo.connect(bob).conquistarBandeira(0, AZUL, { value: 0 }))
        .to.be.revertedWithCustomError(jogo, "ERC721NonexistentToken").withArgs(0);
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

    it("compra nao muda a bandeira, a faccao nem o preco da bandeira", async function () {
      const { jogo, alice, bob } = await loadFixture(comLoteFixture);
      const antes = await jogo.getLote(1);
      await jogo.connect(alice).listarLoteParaVenda(1, eth("1"));
      await jogo.connect(bob).comprarLoteNFT(1, { value: eth("1") });
      const depois = await jogo.getLote(1);
      expect(depois.faccaoDominante).to.equal(antes.faccaoDominante);
      expect(depois.detentorBandeira).to.equal(alice.address);
      expect(depois.precoAtualBandeira).to.equal(antes.precoAtualBandeira);
    });

    it("o dono nao compra o proprio lote (CompraPropria)", async function () {
      const { jogo, alice } = await loadFixture(comLoteFixture);
      await jogo.connect(alice).listarLoteParaVenda(1, eth("1"));
      await expect(jogo.connect(alice).comprarLoteNFT(1, { value: eth("1") }))
        .to.be.revertedWithCustomError(jogo, "CompraPropria");
    });

    it("venda emite LoteListadoVenda(id, 0) porque a listagem acabou", async function () {
      const { jogo, alice, bob } = await loadFixture(comLoteFixture);
      await jogo.connect(alice).listarLoteParaVenda(1, eth("1"));
      await expect(jogo.connect(bob).comprarLoteNFT(1, { value: eth("1") }))
        .to.emit(jogo, "LoteListadoVenda").withArgs(1n, 0n);
    });

    it("transferir o NFT por fora cancela a listagem e emite LoteListadoVenda(id, 0)", async function () {
      const { jogo, alice, bob, carol } = await loadFixture(comLoteFixture);
      await jogo.connect(alice).listarLoteParaVenda(1, eth("1"));
      await expect(jogo.connect(alice).transferFrom(alice.address, bob.address, 1))
        .to.emit(jogo, "LoteListadoVenda").withArgs(1n, 0n);
      await expect(jogo.connect(carol).comprarLoteNFT(1, { value: eth("1") }))
        .to.be.revertedWithCustomError(jogo, "NaoEstaAVenda");
    });

    it("mint e transferencia sem listagem nao emitem LoteListadoVenda", async function () {
      const { jogo, alice, bob } = await loadFixture(deployFixture);
      await expect(jogo.connect(alice).mintarLote(0, 0, 1, 1, VERMELHA, IMG, LINK, { value: eth("0.01") }))
        .not.to.emit(jogo, "LoteListadoVenda");
      await expect(jogo.connect(alice).transferFrom(alice.address, bob.address, 1))
        .not.to.emit(jogo, "LoteListadoVenda");
    });

    it("so o dono do NFT troca a arte, mesmo sem ter a bandeira", async function () {
      const { jogo, alice, bob } = await loadFixture(comLoteFixture);
      const [, total] = await jogo.precoConquista(1, AZUL);
      await jogo.connect(bob).conquistarBandeira(1, AZUL, { value: total });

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
      const [, t1] = await jogo.precoConquista(1, AZUL);
      await jogo.connect(bob).conquistarBandeira(1, AZUL, { value: t1 });
      const [, t2] = await jogo.precoConquista(1, VERDE);
      await jogo.connect(carol).conquistarBandeira(1, VERDE, { value: t2 });

      const saldo = await ethers.provider.getBalance(await jogo.getAddress());
      const devido = (await jogo.saldoTesouro())
        + (await jogo.saquesPendentes(alice.address))
        + (await jogo.saquesPendentes(bob.address));
      expect(saldo).to.equal(devido);
    });

    it("invariante vale depois de mints, conquistas com imposto, venda e saques", async function () {
      const { jogo, dono, alice, bob, carol } = await loadFixture(comHegemoniaAzulFixture);
      const contas = [dono, alice, bob, carol];
      const confere = async () => {
        const saldo = await ethers.provider.getBalance(await jogo.getAddress());
        let devido = await jogo.saldoTesouro();
        for (const c of contas) devido += await jogo.saquesPendentes(c.address);
        expect(saldo).to.equal(devido);
      };

      const [, t1] = await jogo.precoConquista(1, AZUL);        // com imposto (Azul em hegemonia)
      await jogo.connect(bob).conquistarBandeira(1, AZUL, { value: t1 });
      await confere();
      const [, t2] = await jogo.precoConquista(2, VERDE);       // o 7x7 da Carol
      await jogo.connect(alice).conquistarBandeira(2, VERDE, { value: t2 });
      await confere();
      await jogo.connect(alice).listarLoteParaVenda(1, eth("0.3"));
      await jogo.connect(carol).comprarLoteNFT(1, { value: eth("0.3") });
      await confere();
      await jogo.connect(alice).sacarRecompensas();
      await confere();
      await jogo.connect(dono).sacarTesouro();
      await confere();
    });

    it("bloqueia o saque duplo: o atacante nao consegue sacar duas vezes", async function () {
      const { jogo, bob } = await loadFixture(comLoteFixture);
      const atacante = await ethers.deployContract("AtacanteSaqueDuplo", [await jogo.getAddress()]);

      // o atacante vira detentor da bandeira, e Bob conquista dele: o atacante passa a ter saldo
      const [, t1] = await jogo.precoConquista(1, AZUL);
      await atacante.conquistar(1, AZUL, { value: t1 });
      const [, t2] = await jogo.precoConquista(1, VERDE);
      await jogo.connect(bob).conquistarBandeira(1, VERDE, { value: t2 });
      const endAtacante = await atacante.getAddress();
      const devido = await jogo.saquesPendentes(endAtacante);
      expect(devido).to.be.greaterThan(0n);
      const tesouro = await jogo.saldoTesouro();

      // no receive() ele tenta sacar de novo UMA vez: a reentrada e recusada (nonReentrant e saldo ja
      // zerado), mas o primeiro saque termina normalmente e ele recebe exatamente o que tinha
      await expect(atacante.sacar()).to.changeEtherBalances([atacante, jogo], [devido, -devido]);
      expect(await atacante.entradas()).to.equal(1n);          // o receive rodou uma vez so
      expect(await atacante.reentradaFalhou()).to.equal(true);  // a segunda retirada foi recusada
      expect(await jogo.saquesPendentes(endAtacante)).to.equal(0n);
      expect(await jogo.saldoTesouro()).to.equal(tesouro);      // nada saiu do tesouro
    });

    it("o atacante do teste acima rouba de verdade um saque vulneravel (prova que o teste nao passa por acaso)", async function () {
      const [, alice] = await ethers.getSigners();
      const banco = await ethers.deployContract("BancoVulneravel");
      const atacante = await ethers.deployContract("AtacanteSaqueDuplo", [await banco.getAddress()]);
      await banco.depositarPara(alice.address, { value: ethers.parseEther("1") }); // dinheiro de outra pessoa
      await atacante.conquistar(1, 2, { value: ethers.parseEther("0.1") });      // saldo do atacante: 0,1

      // o mesmo atacante, contra um saque que envia antes de zerar: leva 0,2 em vez de 0,1
      await expect(atacante.sacar()).to.changeEtherBalance(atacante, ethers.parseEther("0.2"));
      expect(await atacante.reentradaFalhou()).to.equal(false);
    });
  });

  describe("imposto de hegemonia", function () {
    it("+50% para a faccao com mais da metade do mapa (depois de 40 celulas)", async function () {
      const { jogo, alice } = await loadFixture(deployFixture);
      const [, t] = await jogo.precoMint(0, 0, 7, 7, VERMELHA); // 49 celulas
      await jogo.connect(alice).mintarLote(0, 0, 7, 7, VERMELHA, IMG, LINK, { value: t });

      const [baseR, totalR] = await jogo.precoMint(10, 10, 1, 1, VERMELHA);
      const [baseA, totalA] = await jogo.precoMint(10, 10, 1, 1, AZUL);
      expect(totalR).to.equal(baseR + baseR / 2n);
      expect(totalA).to.equal(baseA);
    });

    it("emHegemonia: so vale a partir de 40 celulas e com mais da metade", async function () {
      const { jogo, alice } = await loadFixture(deployFixture);
      await jogo.connect(alice).mintarLote(0, 0, 6, 6, VERMELHA, IMG, LINK, { value: eth("0.36") });
      expect(await jogo.emHegemonia(VERMELHA)).to.equal(false); // 36 de 36, mas menos de 40 no mapa

      await jogo.connect(alice).mintarLote(10, 0, 2, 2, VERMELHA, IMG, LINK, { value: eth("0.04") });
      expect(await jogo.emHegemonia(VERMELHA)).to.equal(true);  // 40 de 40
      expect(await jogo.emHegemonia(AZUL)).to.equal(false);
      expect(await jogo.emHegemonia(0)).to.equal(false);        // Nenhuma nunca

      // entra um 6x6 da Azul: a Vermelha fica com 40 de 76 (52%) e continua em hegemonia
      await jogo.connect(alice).mintarLote(0, 10, 6, 6, AZUL, IMG, LINK, { value: eth("0.36") });
      expect(await jogo.emHegemonia(VERMELHA)).to.equal(true);
      // mais 4 celulas da Azul: 40 x 40 de 80, exatamente metade nao e hegemonia
      await jogo.connect(alice).mintarLote(10, 10, 2, 2, AZUL, IMG, LINK, { value: eth("0.04") });
      expect(await jogo.emHegemonia(VERMELHA)).to.equal(false);
      expect(await jogo.emHegemonia(AZUL)).to.equal(false);
    });
  });

  describe("operador e preco por zona (cliques)", function () {
    it("o dono e o operador inicial, e o deploy emite OperadorDefinido", async function () {
      const { jogo, dono } = await loadFixture(deployFixture);
      expect(await jogo.operador()).to.equal(dono.address);
      await expect(jogo.deploymentTransaction()).to.emit(jogo, "OperadorDefinido").withArgs(dono.address);
    });

    it("toda zona comeca em 1x", async function () {
      const { jogo } = await loadFixture(deployFixture);
      const mults = await jogo.getMultiplicadores();
      expect(mults.every((m) => m === 10000n)).to.equal(true);
    });

    it("so o dono define o operador", async function () {
      const { jogo, dono, alice, operador } = await loadFixture(deployFixture);
      await expect(jogo.connect(alice).definirOperador(alice.address))
        .to.be.revertedWithCustomError(jogo, "OwnableUnauthorizedAccount").withArgs(alice.address);
      await expect(jogo.connect(dono).definirOperador(operador.address))
        .to.emit(jogo, "OperadorDefinido").withArgs(operador.address);
      expect(await jogo.operador()).to.equal(operador.address);
      // o operador nao vira dono: continua sem poder trocar o operador
      await expect(jogo.connect(operador).definirOperador(alice.address))
        .to.be.revertedWithCustomError(jogo, "OwnableUnauthorizedAccount");
    });

    it("so o operador muda multiplicadores, nem o dono depois da troca", async function () {
      const { jogo, dono, alice, operador } = await loadFixture(deployFixture);
      await jogo.connect(dono).definirOperador(operador.address);

      await expect(jogo.connect(dono).setMultiplicadores([0], [20000]))
        .to.be.revertedWithCustomError(jogo, "NaoAutorizado");
      await expect(jogo.connect(alice).setMultiplicadores([0], [20000]))
        .to.be.revertedWithCustomError(jogo, "NaoAutorizado");
      await expect(jogo.connect(operador).setMultiplicadores([0, 24], [20000, 30000]))
        .to.emit(jogo, "MultiplicadorAtualizado").withArgs([0, 24], [20000, 30000]);
      expect((await jogo.getMultiplicadores())[0]).to.equal(20000n);
      expect((await jogo.getMultiplicadores())[24]).to.equal(30000n);
    });

    it("operador = endereco zero desliga o job ate o dono religar", async function () {
      const { jogo, dono, operador } = await loadFixture(deployFixture);
      await jogo.connect(dono).definirOperador(ethers.ZeroAddress);
      await expect(jogo.connect(dono).setMultiplicadores([0], [20000]))
        .to.be.revertedWithCustomError(jogo, "NaoAutorizado");
      await jogo.connect(dono).definirOperador(operador.address);
      await jogo.connect(operador).setMultiplicadores([0], [20000]);
    });

    it("recusa 9999, 30001, 15500, a zona 25 e listas de tamanho diferente", async function () {
      const { jogo, dono } = await loadFixture(deployFixture); // dono = operador inicial
      await expect(jogo.connect(dono).setMultiplicadores([0], [9999]))
        .to.be.revertedWithCustomError(jogo, "MultiplicadorForaDoLimite").withArgs(9999);
      await expect(jogo.connect(dono).setMultiplicadores([0], [30001]))
        .to.be.revertedWithCustomError(jogo, "MultiplicadorForaDoLimite").withArgs(30001);
      await expect(jogo.connect(dono).setMultiplicadores([0], [15500]))
        .to.be.revertedWithCustomError(jogo, "MultiplicadorForaDoLimite").withArgs(15500);
      await expect(jogo.connect(dono).setMultiplicadores([25], [20000]))
        .to.be.revertedWithCustomError(jogo, "ZonaInvalida").withArgs(25);
      await expect(jogo.connect(dono).setMultiplicadores([0, 1], [20000]))
        .to.be.revertedWithCustomError(jogo, "ListasDeTamanhoDiferente");
      // se uma zona da lista falha, nenhuma muda (o revert desfaz tudo)
      await expect(jogo.connect(dono).setMultiplicadores([0, 1], [20000, 15500]))
        .to.be.revertedWithCustomError(jogo, "MultiplicadorForaDoLimite");
      expect((await jogo.getMultiplicadores())[0]).to.equal(10000n);
    });

    it("aceita os extremos e os passos de 0,1x", async function () {
      const { jogo, dono } = await loadFixture(deployFixture);
      await jogo.connect(dono).setMultiplicadores([0, 1, 2], [10000, 12000, 30000]);
      const mults = await jogo.getMultiplicadores();
      expect([mults[0], mults[1], mults[2]]).to.deep.equal([10000n, 12000n, 30000n]);
    });

    it("soma celula a celula: um 2x2 em (3,3) cruza 4 zonas", async function () {
      const { jogo, dono, bob } = await loadFixture(deployFixture);
      await expect(jogo.connect(dono).setMultiplicadores([0], [20000]))
        .to.emit(jogo, "MultiplicadorAtualizado");
      // (3,3) esta na zona 0 (2x); (4,3), (3,4), (4,4) nas zonas 1, 5 e 6 (1x)
      const [base] = await jogo.precoMint(3, 3, 2, 2, VERMELHA);
      expect(base).to.equal(eth("0.05")); // 0,02 + 0,01 + 0,01 + 0,01

      await jogo.connect(bob).mintarLote(3, 3, 2, 2, VERMELHA, IMG, LINK, { value: base });
      expect((await jogo.getLote(1)).precoAtualBandeira).to.equal(base);
    });
  });

  describe("leituras", function () {
    it("tokenURI devolve JSON com a faccao atual", async function () {
      const { jogo, bob } = await loadFixture(comLoteFixture);
      const ler = async () => JSON.parse(Buffer.from((await jogo.tokenURI(1)).split(",")[1], "base64").toString());
      expect((await ler()).attributes[0].value).to.equal("Vermelha");

      const [, total] = await jogo.precoConquista(1, AZUL);
      await jogo.connect(bob).conquistarBandeira(1, AZUL, { value: total });
      expect((await ler()).attributes[0].value).to.equal("Azul");
    });

    it("recusa lote maior que 10x10", async function () {
      const { jogo, alice } = await loadFixture(deployFixture);
      await expect(jogo.connect(alice).mintarLote(0, 0, 11, 1, VERMELHA, IMG, LINK, { value: eth("0.11") }))
        .to.be.revertedWithCustomError(jogo, "TamanhoInvalido");
    });

    it("gas de um lote 10x10", async function () {
      const { jogo, alice } = await loadFixture(deployFixture);
      const [, total] = await jogo.precoMint(0, 0, 10, 10, VERMELHA);
      const tx = await jogo.connect(alice).mintarLote(0, 0, 10, 10, VERMELHA, IMG, LINK, { value: total });
      const gas = (await tx.wait()).gasUsed;
      console.log("      gas do mint 10x10:", gas.toString());
      // o maior lote possivel precisa caber com folga num bloco (30 milhoes de gas no no local e na Sepolia)
      expect(gas).to.be.lessThan(5_000_000n);
    });
  });
});
