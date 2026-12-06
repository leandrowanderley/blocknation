// Job dos multiplicadores com um contrato falso (sem blockchain): o que ele decide enviar.
// O caminho com o no de verdade e conferido pelo npm run job (ver o PR).
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { rodarJob, criarJob, JobOcupado } = require("../src/job");
const { abrirBanco } = require("../src/banco");
const { chainIdDoRpc, conectarContrato } = require("../src/contrato");

const AGORA = Date.parse("2026-12-06T12:00:00Z");

// Contrato falso: guarda os multiplicadores e as transacoes enviadas
function contratoFalso(multiplicadores = new Array(25).fill(10000)) {
  const enviados = [];
  return {
    enviados,
    multiplicadores,
    async getMultiplicadores() {
      return this.multiplicadores.map(BigInt); // o ethers devolve bigint
    },
    async setMultiplicadores(zonas, valores) {
      enviados.push({ zonas, valores });
      zonas.forEach((z, i) => (this.multiplicadores[z] = valores[i]));
      return { hash: `0xtx${enviados.length}`, wait: async () => ({ blockNumber: 7 }) };
    },
  };
}

function bancoComCliquesNoCentro() {
  const banco = abrirBanco(":memory:");
  for (let y = 8; y < 12; y++) for (let x = 8; x < 12; x++) banco.registrarClique(y * 20 + x, "v1", AGORA - 1000);
  return banco;
}

test("envia so as zonas que mudaram e grava o envio com o hash", async () => {
  const banco = bancoComCliquesNoCentro();
  const contrato = contratoFalso();
  const r = await rodarJob({ banco, conectar: async () => ({ contrato }), agora: () => AGORA });

  assert.equal(r.enviado, true);
  assert.equal(contrato.enviados.length, 1);
  assert.ok(r.zonas.includes(12));
  assert.equal(r.valores[r.zonas.indexOf(12)], 30000);
  assert.ok(!r.zonas.includes(0)); // zona 0 continua em 1,0x: nao vai na transacao
  assert.ok(r.zonas.every((z) => r.sugeridos[z] !== 10000));
  assert.equal(contrato.multiplicadores[12], 30000);

  const envio = banco.ultimoEnvio();
  assert.deepEqual(envio.zonas, r.zonas);
  assert.deepEqual(envio.valores, r.valores);
  assert.equal(envio.txHash, "0xtx1");
});

test("sem mudancas, nao envia transacao nem grava envio", async () => {
  const banco = bancoComCliquesNoCentro();
  const contrato = contratoFalso();
  const conectar = async () => ({ contrato });
  await rodarJob({ banco, conectar, agora: () => AGORA });
  const segunda = await rodarJob({ banco, conectar, agora: () => AGORA });

  assert.equal(segunda.enviado, false);
  assert.match(segunda.motivo, /nenhuma zona mudou/);
  assert.equal(contrato.enviados.length, 1); // so a primeira
  assert.equal(banco.db.prepare("SELECT COUNT(*) AS n FROM envios_multiplicador").get().n, 1);
});

test("so manda a diferenca: zona que ja esta certa no contrato fica de fora", async () => {
  const banco = bancoComCliquesNoCentro();
  const { multiplicadores: sugeridos } = require("../src/calor").calcularMapa(banco.cliquesPorCelula(30, AGORA));
  const atuais = [...sugeridos];
  atuais[12] = 10000; // so a zona 12 esta diferente
  const contrato = contratoFalso(atuais);
  const r = await rodarJob({ banco, conectar: async () => ({ contrato }), agora: () => AGORA });
  assert.deepEqual(r.zonas, [12]);
  assert.deepEqual(r.valores, [30000]);
});

test("sem cliques na janela, os precos ficam como estao (nem conecta ao contrato)", async () => {
  const banco = abrirBanco(":memory:");
  banco.registrarClique(5, "v1", AGORA - 31 * 24 * 3600 * 1000); // fora dos 30 dias
  let conectou = false;
  const r = await rodarJob({
    banco,
    conectar: async () => {
      conectou = true;
      return { contrato: contratoFalso() };
    },
    agora: () => AGORA,
  });
  assert.equal(r.enviado, false);
  assert.match(r.motivo, /sem cliques/);
  assert.equal(conectou, false);
});

test("baixa uma zona que esfriou (o job tambem devolve zonas para 1,0x)", async () => {
  const banco = bancoComCliquesNoCentro();
  const atuais = new Array(25).fill(10000);
  atuais[0] = 25000; // canto caro de antes, sem cliques agora
  const contrato = contratoFalso(atuais);
  const r = await rodarJob({ banco, conectar: async () => ({ contrato }), agora: () => AGORA });
  assert.equal(r.valores[r.zonas.indexOf(0)], 10000);
  assert.equal(contrato.multiplicadores[0], 10000);
});

test("uma execucao por vez: a segunda chamada simultanea recebe JobOcupado", async () => {
  const banco = bancoComCliquesNoCentro();
  let liberar;
  const travado = new Promise((r) => (liberar = r));
  const contrato = contratoFalso();
  const job = criarJob({
    banco,
    conectar: async () => {
      await travado;
      return { contrato };
    },
    agora: () => AGORA,
  });
  const primeira = job();
  await assert.rejects(job(), JobOcupado);
  liberar();
  assert.equal((await primeira).enviado, true);
  assert.equal((await job()).enviado, false); // depois de terminar, roda de novo
});

test("blockchain fora do ar: erro claro e rapido, sem ficar tentando para sempre", async () => {
  const inicio = Date.now();
  await assert.rejects(chainIdDoRpc("http://127.0.0.1:1"), /blockchain fora do ar/);
  await assert.rejects(
    conectarContrato({ rpcUrl: "http://127.0.0.1:1", endereco: "0x0000000000000000000000000000000000000001" }),
    /blockchain fora do ar/
  );
  assert.ok(Date.now() - inicio < 8000);
});
