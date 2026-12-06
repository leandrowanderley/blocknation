// Le backend/.env (se existir) e monta a configuracao com valores padrao para o no local.
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const PASTA_BACKEND = path.join(__dirname, "..");

function carregarConfig() {
  const arquivoEnv = path.join(PASTA_BACKEND, ".env");
  if (fs.existsSync(arquivoEnv)) process.loadEnvFile(arquivoEnv);

  let sal = process.env.SAL_VISITANTE;
  if (!sal) {
    // Sem sal configurado, o backend ainda sobe (para o teste do zero da demo), mas o
    // sal muda a cada reinicio: o limite de 1 clique por hora recomeca quando reinicia.
    sal = crypto.randomBytes(32).toString("hex");
    console.warn("aviso: SAL_VISITANTE nao definido em backend/.env; usando um sal temporario");
  }

  return {
    porta: Number(process.env.PORTA || 3001),
    sal,
    banco: path.resolve(PASTA_BACKEND, process.env.BANCO_ARQUIVO || "dados/cliques.db"),
    origens: (process.env.ORIGEM_FRONTEND || "http://localhost:5173,http://127.0.0.1:5173")
      .split(",")
      .map((o) => o.trim())
      .filter(Boolean),
  };
}

module.exports = { carregarConfig, PASTA_BACKEND };
