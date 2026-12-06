// Popula o nó local: lotes de empresas e jogadores, conquistas, uma venda e lotes à venda.
//
//   npm run node          (num terminal; nó novo, vazio)
//   npm run deploy:local  (noutro terminal)
//   npm run seed:local
//
// Se o backend de cliques estiver no ar (BACKEND_URL, padrão http://localhost:3001),
// também manda cliques para alguns lotes. Sem backend, só avisa e segue.
const fs = require("fs");
const path = require("path");
const hre = require("hardhat");
const { NOMES_FACCAO, popularMundo, celulasClicadas } = require("./mundo");

const BACKEND_URL = (process.env.BACKEND_URL || "http://localhost:3001").replace(/\/$/, "");

async function backendNoAr() {
  try {
    const resposta = await fetch(`${BACKEND_URL}/api/saude`, { signal: AbortSignal.timeout(1500) });
    return resposta.ok;
  } catch {
    return false;
  }
}

// Um clique por célula: o backend conta no máximo 1 por visitante, por célula, por hora,
// e o seed é um visitante só (um IP).
async function enviarCliques() {
  if (!(await backendNoAr())) {
    console.log(`cliques: backend fora do ar em ${BACKEND_URL}, pulados`);
    return;
  }
  let contados = 0;
  const celulas = celulasClicadas();
  for (const celula of celulas) {
    try {
      const resposta = await fetch(`${BACKEND_URL}/api/cliques`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ celula }),
        signal: AbortSignal.timeout(1500),
      });
      if (resposta.ok) contados++;
    } catch {
      // clique perdido não interrompe o seed
    }
  }
  console.log(`cliques: ${contados} de ${celulas.length} enviados para ${BACKEND_URL}`);
}

async function main() {
  const arquivo = path.join(__dirname, "..", "deployments", `${hre.network.name}.json`);
  if (!fs.existsSync(arquivo)) throw new Error(`não achei ${arquivo}: rode npm run deploy:local antes`);
  const { endereco } = JSON.parse(fs.readFileSync(arquivo, "utf8"));

  if ((await hre.ethers.provider.getCode(endereco)) === "0x") {
    throw new Error(`não há contrato em ${endereco}: o nó foi reiniciado? Rode npm run deploy:local de novo`);
  }
  const jogo = await hre.ethers.getContractAt("PixelWarDomination", endereco);
  const contas = await hre.ethers.getSigners();
  if ((await jogo.owner()) !== contas[0].address) {
    throw new Error("o dono do contrato não é a conta #0 do nó: o seed precisa do deploy feito pelo deploy:local");
  }

  console.log(`Seed em ${hre.network.name}, contrato ${endereco}`);
  await popularMundo(jogo, contas, (msg) => console.log(`- ${msg}`));
  await enviarCliques();

  // Resumo lido do próprio contrato
  const { formatEther } = hre.ethers;
  const [placar, totalOcupado, tesouro, , lider] = await jogo.getEstado();
  const lotes = await jogo.getLotes(1, 100);
  const total = Number(totalOcupado);
  const pct = (n) => `${((Number(n) * 100) / 400).toFixed(1)}%`;

  console.log("\nResumo");
  console.log(`  lotes:     ${lotes.length}`);
  console.log(`  ocupação:  ${total} de 400 células (${pct(total)})`);
  for (let f = 1; f <= 3; f++) {
    const parte = total ? ((Number(placar[f]) * 100) / total).toFixed(1) : "0.0";
    const hegemonia = (await jogo.emHegemonia(f)) ? "  (hegemonia: imposto de 50%)" : "";
    console.log(`  ${NOMES_FACCAO[f].padEnd(9)}  ${String(placar[f]).padStart(3)} células, ${parte}% do ocupado${hegemonia}`);
  }
  console.log(`  líder:     ${NOMES_FACCAO[Number(lider)]}`);
  console.log(`  tesouro:   ${formatEther(tesouro)} ETH`);
  const aVenda = lotes.filter((l) => l.precoVendaNFT > 0n).map((l) => `#${l.tokenId} por ${formatEther(l.precoVendaNFT)} ETH`);
  console.log(`  à venda:   ${aVenda.join(", ")}`);
}

main().catch((erro) => {
  console.error(erro.message ?? erro);
  process.exitCode = 1;
});
