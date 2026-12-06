// Sobe a API de cliques: npm run backend (na raiz) ou npm start (em backend/).
const { carregarConfig } = require("./config");
const { abrirBanco } = require("./banco");
const { criarApp } = require("./app");

const config = carregarConfig();
const banco = abrirBanco(config.banco);
const app = criarApp({ banco, sal: config.sal, origens: config.origens });

const servidor = app.listen(config.porta, () => {
  console.log(`backend de cliques em http://localhost:${config.porta} (banco: ${config.banco})`);
  console.log(`CORS liberado para: ${config.origens.join(", ")}`);
});

function encerrar() {
  servidor.close(() => {
    banco.fechar();
    process.exit(0);
  });
}
process.on("SIGINT", encerrar);
process.on("SIGTERM", encerrar);
