// Faz o deploy do PixelWarDomination e salva endereco + ABI em deployments/<rede>.json.
// O frontend le esse arquivo para saber onde o contrato esta e quais funcoes ele tem.
//
// Local:   npx hardhat node            (num terminal; deixa uma blockchain rodando)
//          npm run deploy:local        (noutro terminal)
// Sepolia: npx hardhat run scripts/deploy.js --network sepolia   (precisa da rede no config)
const fs = require("fs");
const path = require("path");
const hre = require("hardhat");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log(`Rede: ${hre.network.name} | deployer (vira o owner): ${deployer.address}`);

  const jogo = await hre.ethers.deployContract("PixelWarDomination");
  await jogo.waitForDeployment();
  const recibo = await jogo.deploymentTransaction().wait();
  const endereco = await jogo.getAddress();
  console.log(`PixelWarDomination em: ${endereco}`);

  const artefato = await hre.artifacts.readArtifact("PixelWarDomination");
  const { chainId } = await hre.ethers.provider.getNetwork();
  const saida = {
    rede: hre.network.name,
    chainId: Number(chainId),
    endereco,
    owner: deployer.address,
    bloco: recibo?.blockNumber ?? null,
    abi: artefato.abi,
  };

  const pasta = path.join(__dirname, "..", "deployments");
  fs.mkdirSync(pasta, { recursive: true });
  const arquivo = path.join(pasta, `${hre.network.name}.json`);
  fs.writeFileSync(arquivo, JSON.stringify(saida, null, 2));
  console.log(`Salvo em ${path.relative(process.cwd(), arquivo)}`);
}

main().catch((erro) => {
  console.error(erro);
  process.exitCode = 1;
});
