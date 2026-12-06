// Copia endereco, chainId, bloco do deploy e ABI de deployments/<rede>.json para o frontend.
// Uso: node scripts/exportar-abi.js [rede]   (padrao: localhost)
const fs = require("fs");
const path = require("path");

const rede = process.argv[2] || "localhost";
const raiz = path.join(__dirname, "..");
const origem = path.join(raiz, "deployments", `${rede}.json`);

if (!fs.existsSync(origem)) {
  console.error(`Nao encontrei ${path.relative(process.cwd(), origem)}. Rode o deploy dessa rede antes.`);
  process.exit(1);
}

const deploy = JSON.parse(fs.readFileSync(origem, "utf8"));
const saida = {
  rede: deploy.rede,
  chainId: deploy.chainId,
  endereco: deploy.endereco,
  bloco: deploy.bloco,
  abi: deploy.abi,
};

const pasta = path.join(raiz, "frontend", "src", "contracts");
fs.mkdirSync(pasta, { recursive: true });
const destino = path.join(pasta, `${rede}.json`);
fs.writeFileSync(destino, JSON.stringify(saida, null, 2) + "\n");
console.log(`ABI e endereco exportados para ${path.relative(process.cwd(), destino)}`);
