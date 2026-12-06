// POST /api/job/rodar: protegido por JOB_TOKEN, com um job falso.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { criarApp } = require("../src/app");
const { abrirBanco } = require("../src/banco");
const { JobOcupado } = require("../src/job");

async function subir(opcoes) {
  const banco = abrirBanco(":memory:");
  const app = criarApp({ banco, sal: "s", ...opcoes });
  const servidor = await new Promise((pronto) => {
    const s = app.listen(0, "127.0.0.1", () => pronto(s));
  });
  const url = `http://127.0.0.1:${servidor.address().port}/api/job/rodar`;
  const rodar = (token) =>
    fetch(url, { method: "POST", headers: token ? { Authorization: `Bearer ${token}` } : {} });
  const descer = () => new Promise((fim) => servidor.close(() => (banco.fechar(), fim())));
  return { rodar, descer };
}

test("sem JOB_TOKEN configurado, a rota fica desabilitada (503)", async () => {
  const { rodar, descer } = await subir({ job: async () => ({ enviado: true }), jobToken: null });
  const r = await rodar("qualquer");
  assert.equal(r.status, 503);
  assert.match((await r.json()).erro, /JOB_TOKEN/);
  await descer();
});

test("token ausente ou errado responde 401 e nao roda o job", async () => {
  let rodou = 0;
  const { rodar, descer } = await subir({ job: async () => (rodou++, { enviado: true }), jobToken: "segredo" });
  assert.equal((await rodar()).status, 401);
  assert.equal((await rodar("errado")).status, 401);
  assert.equal((await rodar("segred")).status, 401);
  assert.equal(rodou, 0);
  await descer();
});

test("token certo roda o job e devolve o resultado", async () => {
  const resultado = { enviado: true, zonas: [12], valores: [30000], txHash: "0xabc" };
  const { rodar, descer } = await subir({ job: async () => resultado, jobToken: "segredo" });
  const r = await rodar("segredo");
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), resultado);
  await descer();
});

test("job ja rodando responde 409; falha na blockchain responde 502 com a mensagem", async () => {
  const ocupado = await subir({ job: async () => { throw new JobOcupado(); }, jobToken: "t" });
  assert.equal((await ocupado.rodar("t")).status, 409);
  await ocupado.descer();

  const fora = await subir({ job: async () => { throw new Error("blockchain fora do ar em x"); }, jobToken: "t" });
  const r = await fora.rodar("t");
  assert.equal(r.status, 502);
  assert.match((await r.json()).erro, /fora do ar/);
  await fora.descer();
});
