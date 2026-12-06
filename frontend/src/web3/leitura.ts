import { Contract, JsonRpcProvider } from "ethers";
import { CHAIN_ID, DEPLOY, RPC_URL, nomeRede } from "../config";
import { faccaoLider } from "../lib/placar";

export type EstadoJogo = {
  placar: bigint[];
  totalOcupado: bigint;
  tesouro: bigint;
  multiplicadores: number[];
  lider: number;
  operador: string | null;
  dono: string;
};

export const provedorLeitura = new JsonRpcProvider(RPC_URL, CHAIN_ID, { staticNetwork: true });

export const contratoLeitura = DEPLOY
  ? new Contract(DEPLOY.endereco, DEPLOY.abi, provedorLeitura)
  : null;

function temFuncao(contrato: Contract, nome: string): boolean {
  return contrato.interface.getFunction(nome) !== null;
}

export async function lerEstado(contrato: Contract): Promise<EstadoJogo> {
  if (temFuncao(contrato, "getEstado")) {
    const [placar, totalOcupado, tesouro, mults, lider, operador, dono] = await contrato.getEstado();
    return {
      placar: [...placar],
      totalOcupado,
      tesouro,
      multiplicadores: [...mults].map(Number),
      lider: Number(lider),
      operador,
      dono,
    };
  }

  const [p1, p2, p3, totalOcupado, tesouro, mults, dono] = await Promise.all([
    contrato.placarFaccoes(1),
    contrato.placarFaccoes(2),
    contrato.placarFaccoes(3),
    contrato.totalCelulasOcupadas(),
    contrato.saldoTesouro(),
    contrato.getMultiplicadores(),
    contrato.owner(),
  ]);
  const operador: string | null = temFuncao(contrato, "operador") ? await contrato.operador() : null;
  const placar = [0n, p1, p2, p3];
  return {
    placar,
    totalOcupado,
    tesouro,
    multiplicadores: [...mults].map(Number),
    lider: faccaoLider(placar),
    operador,
    dono,
  };
}

export async function problemaDeLeitura(): Promise<string | null> {
  if (!DEPLOY) {
    return `Nenhum contrato exportado para a rede ${nomeRede(CHAIN_ID)} (chainId ${CHAIN_ID}). Rode npm run deploy:local.`;
  }
  let codigo: string;
  try {
    codigo = await provedorLeitura.getCode(DEPLOY.endereco);
  } catch {
    return `Não foi possível falar com o nó em ${RPC_URL}. Confira se ele está ligado (npm run node).`;
  }
  if (codigo === "0x") {
    return `Não há contrato no endereço ${DEPLOY.endereco}. Se o nó foi reiniciado, rode npm run deploy:local.`;
  }
  return null;
}
