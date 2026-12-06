// Le backend/.env (se existir) e monta a configuracao com valores padrao para o no local.
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const PASTA_BACKEND = path.join(__dirname, "..");
const DEPLOY_LOCAL = path.join(PASTA_BACKEND, "..", "deployments", "localhost.json");

// Sem CONTRATO_ENDERECO, usa o endereco do ultimo npm run deploy:local. Lido a cada
// execucao do job, porque o endereco muda quando o no e reiniciado e o deploy refeito.
function enderecoDoDeployLocal() {
  if (!fs.existsSync(DEPLOY_LOCAL)) return null;
  return JSON.parse(fs.readFileSync(DEPLOY_LOCAL, "utf8")).endereco ?? null;
}

// `avisarSal`: so a API usa o sal; o npm run job nao precisa do aviso.
function carregarConfig({ avisarSal = true } = {}) {
  const arquivoEnv = path.join(PASTA_BACKEND, ".env");
  if (fs.existsSync(arquivoEnv)) process.loadEnvFile(arquivoEnv);

  let sal = process.env.SAL_VISITANTE;
  if (!sal) {
    // Sem sal configurado, o backend ainda sobe (para o teste do zero da demo), mas o
    // sal muda a cada reinicio: o limite de 1 clique por hora recomeca quando reinicia.
    sal = crypto.randomBytes(32).toString("hex");
    if (avisarSal) console.warn("aviso: SAL_VISITANTE nao definido em backend/.env; usando um sal temporario");
  }

  return {
    porta: Number(process.env.PORTA || 3001),
    sal,
    banco: path.resolve(PASTA_BACKEND, process.env.BANCO_ARQUIVO || "dados/cliques.db"),
    origens: (process.env.ORIGEM_FRONTEND || "http://localhost:5173,http://127.0.0.1:5173")
      .split(",")
      .map((o) => o.trim())
      .filter(Boolean),

    // Job dos multiplicadores
    rpcUrl: process.env.RPC_URL || "http://127.0.0.1:8545",
    enderecoContrato: () => process.env.CONTRATO_ENDERECO || enderecoDoDeployLocal(),
    chavePrivada: process.env.OPERADOR_PRIVATE_KEY || null,
    jobToken: process.env.JOB_TOKEN || null,
    jobCron: process.env.JOB_CRON || "0 3 * * *", // todo dia as 03:00; "desligado" desativa
    fuso: "America/Maceio",
  };
}

module.exports = { carregarConfig, PASTA_BACKEND };
