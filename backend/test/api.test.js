// API de verdade (Express numa porta livre) com banco em memoria e relogio controlado.
const { test, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const { criarApp, hashVisitante } = require("../src/app");
const { abrirBanco, UMA_HORA, UM_DIA } = require("../src/banco");

let banco;
let servidor;
let url;
let relogio;

beforeEach(async () => {
  banco = abrirBanco(":memory:");
  relogio = Date.parse("2026-12-06T12:00:00Z");
  const app = criarApp({ banco, sal: "sal-de-teste", origens: ["http://localhost:5173"], agora: () => relogio });
  await new Promise((pronto) => {
    servidor = app.listen(0, "127.0.0.1", pronto);
  });
  url = `http://127.0.0.1:${servidor.address().port}`;
});

afterEach(async () => {
  await new Promise((fim) => servidor.close(fim));
  banco.fechar();
});

const clicar = (corpo, cabecalhos = {}) =>
  fetch(`${url}/api/cliques`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...cabecalhos },
    body: typeof corpo === "string" ? corpo : JSON.stringify(corpo),
  });
const heatmap = async () => (await fetch(`${url}/api/heatmap`)).json();

test("GET /api/saude responde ok", async () => {
  const resposta = await fetch(`${url}/api/saude`);
  assert.equal(resposta.status, 200);
  assert.deepEqual(await resposta.json(), { ok: true });
});

test("POST /api/cliques conta o primeiro clique e ignora o segundo na mesma hora", async () => {
  let r = await clicar({ celula: 42 });
  assert.equal(r.status, 201);
  assert.deepEqual(await r.json(), { contado: true });

  relogio += 59 * 60 * 1000; // 59 minutos depois
  r = await clicar({ celula: 42 });
  assert.equal(r.status, 200);
  const corpo = await r.json();
  assert.equal(corpo.contado, false);
  assert.match(corpo.motivo, /limite/);

  assert.equal((await heatmap()).cliques[42], 1);
});

test("limite e por celula: outra celula na mesma hora conta", async () => {
  assert.equal((await (await clicar({ celula: 1 })).json()).contado, true);
  assert.equal((await (await clicar({ celula: 2 })).json()).contado, true);
});

test("depois de uma hora o mesmo visitante volta a contar na mesma celula", async () => {
  await clicar({ celula: 7 });
  relogio += UMA_HORA + 1;
  assert.equal((await (await clicar({ celula: 7 })).json()).contado, true);
  assert.equal((await heatmap()).cliques[7], 2);
});

test("trocar o X-Forwarded-For nao burla o limite", async () => {
  await clicar({ celula: 9 }, { "X-Forwarded-For": "1.1.1.1" });
  const r = await clicar({ celula: 9 }, { "X-Forwarded-For": "2.2.2.2" });
  assert.equal((await r.json()).contado, false);
});

test("o IP puro nunca e gravado, so o hash com sal", async () => {
  await clicar({ celula: 3 });
  const linhas = banco.db.prepare("SELECT * FROM cliques").all();
  assert.equal(linhas.length, 1);
  assert.match(linhas[0].visitante, /^[0-9a-f]{64}$/);
  const tudo = JSON.stringify(linhas);
  assert.ok(!tudo.includes("127.0.0.1"));
  assert.equal(linhas[0].visitante, hashVisitante("127.0.0.1", "sal-de-teste"));
});

test("corpo invalido responde 400", async () => {
  const invalidos = [
    {},
    { celula: -1 },
    { celula: 400 },
    { celula: 1.5 },
    { celula: "5" },
    { celula: null },
    [5],
    "{nao e json",
  ];
  for (const corpo of invalidos) {
    const r = await clicar(corpo);
    assert.equal(r.status, 400, `esperava 400 para ${JSON.stringify(corpo)}`);
    assert.ok((await r.json()).erro);
  }
  const semJson = await fetch(`${url}/api/cliques`, { method: "POST", body: "celula=5" });
  assert.equal(semJson.status, 400);
  const grande = await clicar({ celula: 1, lixo: "x".repeat(2000) });
  assert.equal(grande.status, 400);
  assert.equal((await heatmap()).totalCliques, 0); // nada foi gravado
});

test("aceita as celulas das pontas, 0 e 399", async () => {
  assert.equal((await clicar({ celula: 0 })).status, 201);
  assert.equal((await clicar({ celula: 399 })).status, 201);
});

test("heatmap: so contam os cliques dos ultimos 30 dias", async () => {
  await clicar({ celula: 100 });           // vai sair da janela
  relogio += 2 * UM_DIA;
  await clicar({ celula: 200 });           // continua dentro
  relogio += 29 * UM_DIA;                  // 31 dias depois do primeiro, 29 do segundo
  const mapa = await heatmap();
  assert.equal(mapa.cliques[100], 0);
  assert.equal(mapa.cliques[200], 1);
  assert.equal(mapa.totalCliques, 1);
  assert.equal(mapa.janelaDias, 30);
});

test("heatmap: formato completo e multiplicador da zona clicada em 3,0x", async () => {
  // um clique em cada celula da zona 12 (centro: x e y de 8 a 11)
  for (let y = 8; y < 12; y++) for (let x = 8; x < 12; x++) await clicar({ celula: y * 20 + x });
  const mapa = await heatmap();
  assert.equal(mapa.cliques.length, 400);
  assert.equal(mapa.calor.length, 400);
  assert.equal(mapa.calorZonas.length, 25);
  assert.equal(mapa.multiplicadoresSugeridos.length, 25);
  assert.equal(mapa.totalCliques, 16);
  assert.equal(mapa.multiplicadoresSugeridos[12], 30000);
  assert.equal(mapa.multiplicadoresSugeridos[0], 10000);
  assert.equal(mapa.ultimoCalculo, null);
  assert.equal(mapa.geradoEm, new Date(relogio).toISOString());
});

test("heatmap sem cliques: tudo em 1,0x", async () => {
  const mapa = await heatmap();
  assert.equal(mapa.totalCliques, 0);
  assert.ok(mapa.multiplicadoresSugeridos.every((m) => m === 10000));
});

test("heatmap mostra a data do ultimo envio do job", async () => {
  banco.registrarEnvio([12], [30000], "0xabc", relogio - 1000);
  const mapa = await heatmap();
  assert.equal(mapa.ultimoCalculo, new Date(relogio - 1000).toISOString());
});

test("CORS liberado para a origem do front e so para ela", async () => {
  const doFront = await fetch(`${url}/api/saude`, { headers: { Origin: "http://localhost:5173" } });
  assert.equal(doFront.headers.get("access-control-allow-origin"), "http://localhost:5173");
  const preflight = await fetch(`${url}/api/cliques`, {
    method: "OPTIONS",
    headers: {
      Origin: "http://localhost:5173",
      "Access-Control-Request-Method": "POST",
      "Access-Control-Request-Headers": "content-type",
    },
  });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get("access-control-allow-origin"), "http://localhost:5173");
  const deFora = await fetch(`${url}/api/saude`, { headers: { Origin: "https://outro-site.com" } });
  assert.equal(deFora.headers.get("access-control-allow-origin"), null);
});

test("rota desconhecida responde 404 em JSON", async () => {
  const r = await fetch(`${url}/api/nada`);
  assert.equal(r.status, 404);
  assert.ok((await r.json()).erro);
});
