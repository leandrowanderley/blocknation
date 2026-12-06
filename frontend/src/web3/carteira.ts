import { BrowserProvider, type Eip1193Provider, type JsonRpcSigner } from "ethers";
import { CHAIN_ID, RPC_URL, nomeRede } from "../config";

type Ouvinte = (...args: never[]) => void;

export type Carteira = Eip1193Provider & {
  isMetaMask?: boolean;
  providers?: Carteira[];
  on?: (evento: string, ouvinte: Ouvinte) => void;
  removeListener?: (evento: string, ouvinte: Ouvinte) => void;
};

declare global {
  interface Window {
    ethereum?: Carteira;
  }
}

export function encontrarCarteira(): Carteira | null {
  const injetada = window.ethereum;
  if (!injetada) return null;
  return injetada.providers?.find((p) => p.isMetaMask) ?? injetada;
}

export function codigoErro(erro: unknown): number | undefined {
  const e = erro as { code?: number; data?: { originalError?: { code?: number } } };
  return e?.data?.originalError?.code ?? e?.code;
}

export async function trocarParaRedeDoJogo(carteira: Carteira) {
  const chainId = "0x" + CHAIN_ID.toString(16);
  try {
    await carteira.request({ method: "wallet_switchEthereumChain", params: [{ chainId }] });
  } catch (erro) {
    if (codigoErro(erro) !== 4902) throw erro;
    await carteira.request({
      method: "wallet_addEthereumChain",
      params: [
        {
          chainId,
          chainName: nomeRede(CHAIN_ID),
          rpcUrls: [RPC_URL],
          nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
        },
      ],
    });
  }
}

export async function obterSigner(carteira: Carteira): Promise<JsonRpcSigner> {
  const provedor = new BrowserProvider(carteira);
  const { chainId } = await provedor.getNetwork();
  if (Number(chainId) !== CHAIN_ID) {
    throw new Error(`A carteira está em outra rede. Troque para ${nomeRede(CHAIN_ID)}.`);
  }
  return provedor.getSigner();
}
