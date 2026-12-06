// Sobe a API de cliques: npm run backend (na raiz) ou npm start (em backend/).
// Com o backend no ar, o job dos multiplicadores tambem roda todo dia (JOB_CRON, padrao 03:00).
const cron = require("node-cron");
const { carregarConfig } = require("./config");
const { abrirBanco } = require("./banco");
const { criarApp } = require("./app");
const { conectarContrato } = require("./contrato");
const { criarJob } = require("./job");

const config = carregarConfig();
const banco = abrirBanco(config.banco);
const job = criarJob({
  banco,
  conectar: () =>
    conectarContrato({ rpcUrl: config.rpcUrl, endereco: config.enderecoContrato(), chavePrivada: config.chavePrivada }),
});
const app = criarApp({ banco, sal: config.sal, origens: config.origens, job, jobToken: config.jobToken });

let agendamento = null;
if (config.jobCron !== "desligado") {
  if (!cron.validate(config.jobCron)) throw new Error(`JOB_CRON invalido: ${config.jobCron}`);
  agendamento = cron.schedule(
    config.jobCron,
    async () => {
      try {
        const r = await job();
        console.log(`[job agendado] ${r.enviado ? `${r.zonas.length} zona(s) enviada(s), tx ${r.txHash}` : r.motivo}`);
      } catch (erro) {
        console.error(`[job agendado] falhou: ${erro.shortMessage ?? erro.message}`);
      }
    },
    { timezone: config.fuso }
  );
}

const servidor = app.listen(config.porta, () => {
  console.log(`backend de cliques em http://localhost:${config.porta} (banco: ${config.banco})`);
  console.log(`CORS liberado para: ${config.origens.join(", ")}`);
  console.log(`job: ${agendamento ? `agendado (${config.jobCron}, ${config.fuso})` : "agendamento desligado"}; ` +
    `POST /api/job/rodar ${config.jobToken ? "habilitado" : "desabilitado (sem JOB_TOKEN)"}`);
});

function encerrar() {
  agendamento?.stop();
  servidor.close(() => {
    banco.fechar();
    process.exit(0);
  });
}
process.on("SIGINT", encerrar);
process.on("SIGTERM", encerrar);
