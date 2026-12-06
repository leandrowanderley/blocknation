// Conexao com o contrato para o job: le os multiplicadores e envia setMultiplicadores
// assinando como o operador.
const { ethers } = require("ethers");

// So o que o job usa. ABI minima escrita a mao: nao depende do deployments/*.json nem de
// recompilar, e funciona com o contrato antigo (sem operador) e com o novo.
const ABI = [
  "function getMultiplicadores() view returns (uint16[25])",
  "function setMultiplicadores(uint8[] zonas, uint16[] mults)",
  "function owner() view returns (address)",
  "function operador() view returns (address)",
];
const CHAIN_LOCAL = 31337;

// Pergunta o chainId direto ao RPC, com prazo. Sem isso o ethers fica tentando
// reconectar para sempre quando o no esta desligado.
async function chainIdDoRpc(rpcUrl) {
  let resposta;
  try {
    resposta = await fetch(rpcUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_chainId", params: [] }),
      signal: AbortSignal.timeout(3000),
    });
  } catch {
    throw new Error(`blockchain fora do ar em ${rpcUrl} (o no esta rodando? npm run node)`);
  }
  const { result } = await resposta.json();
  return Number(result);
}

// Contrato antigo nao tem operador(): quem muda os multiplicadores e o dono.
async function operadorDoContrato(contrato) {
  try {
    return await contrato.operador();
  } catch {
    return contrato.owner();
  }
}

async function conectarContrato({ rpcUrl, endereco, chavePrivada }) {
  const chainId = await chainIdDoRpc(rpcUrl);
  const provider = new ethers.JsonRpcProvider(rpcUrl, undefined, { staticNetwork: ethers.Network.from(chainId) });

  if (!endereco) throw new Error("endereco do contrato desconhecido: defina CONTRATO_ENDERECO ou rode npm run deploy:local");
  if ((await provider.getCode(endereco)) === "0x") {
    throw new Error(`nao ha contrato em ${endereco} (o no foi reiniciado? rode npm run deploy:local)`);
  }

  const leitura = new ethers.Contract(endereco, ABI, provider);
  const operador = await operadorDoContrato(leitura);

  let assinante;
  if (chavePrivada) {
    assinante = new ethers.Wallet(chavePrivada, provider);
  } else if (chainId === CHAIN_LOCAL) {
    // No no local, as contas de teste ja estao destravadas: o proprio no assina pelo operador.
    assinante = await provider.getSigner(operador);
  } else {
    throw new Error("defina OPERADOR_PRIVATE_KEY em backend/.env para enviar fora do no local");
  }

  const endAssinante = await assinante.getAddress();
  if (endAssinante.toLowerCase() !== operador.toLowerCase()) {
    throw new Error(`a chave configurada e de ${endAssinante}, mas o operador do contrato e ${operador}`);
  }

  return { contrato: leitura.connect(assinante), operador, chainId };
}

module.exports = { ABI, conectarContrato, chainIdDoRpc };
