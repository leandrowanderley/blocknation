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

export function temFuncao(contrato: Contract, nome: string): boolean {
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

export type ProblemaLeitura = { tipo: "sem-contrato" | "sem-no" | "falha"; texto: string };

export async function problemaDeLeitura(): Promise<ProblemaLeitura | null> {
  if (!DEPLOY) {
    return {
      tipo: "sem-contrato",
      texto: `Nenhum contrato exportado para a rede ${nomeRede(CHAIN_ID)} (chainId ${CHAIN_ID}). Rode npm run deploy:local.`,
    };
  }
  let codigo: string;
  try {
    codigo = await provedorLeitura.getCode(DEPLOY.endereco);
  } catch {
    return {
      tipo: "sem-no",
      texto: `Não foi possível falar com o nó em ${RPC_URL}. Confira se ele está ligado (npm run node).`,
    };
  }
  if (codigo === "0x") {
    return {
      tipo: "sem-contrato",
      texto: `Não há contrato no endereço ${DEPLOY.endereco}. Se o nó foi reiniciado, rode npm run deploy:local.`,
    };
  }
  return null;
}

export type Lote = {
  tokenId: number;
  dono: string;
  x: number;
  y: number;
  w: number;
  h: number;
  faccao: number;
  detentor: string;
  precoBandeira: bigint;
  precoVenda: bigint;
  imageURI: string;
  linkUrl: string;
};

const TAMANHO_PAGINA = 50;

type LoteBruto = {
  x: bigint;
  y: bigint;
  w: bigint;
  h: bigint;
  faccaoDominante: bigint;
  detentorBandeira: string;
  precoAtualBandeira: bigint;
  precoVendaNFT: bigint;
  imageURI: string;
  linkUrl: string;
};

function paraLote(bruto: LoteBruto, tokenId: bigint | number, dono: string): Lote {
  return {
    tokenId: Number(tokenId),
    dono,
    x: Number(bruto.x),
    y: Number(bruto.y),
    w: Number(bruto.w),
    h: Number(bruto.h),
    faccao: Number(bruto.faccaoDominante),
    detentor: bruto.detentorBandeira,
    precoBandeira: bruto.precoAtualBandeira,
    precoVenda: bruto.precoVendaNFT,
    imageURI: bruto.imageURI,
    linkUrl: bruto.linkUrl,
  };
}

export async function lerLotes(contrato: Contract): Promise<Lote[]> {
  if (temFuncao(contrato, "getLotes")) {
    const lotes: Lote[] = [];
    for (let inicio = 1; ; inicio += TAMANHO_PAGINA) {
      const pagina: (LoteBruto & { tokenId: bigint; dono: string })[] = await contrato.getLotes(
        inicio,
        TAMANHO_PAGINA,
      );
      lotes.push(...pagina.map((item) => paraLote(item, item.tokenId, item.dono)));
      if (pagina.length < TAMANHO_PAGINA) return lotes;
    }
  }

  const proximo = Number(await contrato.nextTokenId());
  const ids = Array.from({ length: proximo - 1 }, (_, i) => i + 1);
  return Promise.all(
    ids.map(async (id) => {
      const [bruto, dono] = await Promise.all([contrato.getLote(id), contrato.ownerOf(id)]);
      return paraLote(bruto, id, dono);
    }),
  );
}
