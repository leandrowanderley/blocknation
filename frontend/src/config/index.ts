import type { InterfaceAbi } from "ethers";

export type Deploy = {
  rede: string;
  chainId: number;
  endereco: string;
  bloco: number | null;
  abi: InterfaceAbi;
};

const env = import.meta.env;

export const RPC_URL: string = env.VITE_RPC_URL || "http://127.0.0.1:8545";
export const CHAIN_ID = Number(env.VITE_CHAIN_ID || 31337);
export const BACKEND_URL: string = env.VITE_BACKEND_URL || "http://localhost:3001";

const NOMES_REDE: Record<number, string> = {
  31337: "Hardhat Local",
  11155111: "Sepolia",
};

export function nomeRede(chainId: number): string {
  return NOMES_REDE[chainId] ?? `Rede ${chainId}`;
}

const deploys = import.meta.glob<Deploy>("../contracts/*.json", { eager: true, import: "default" });

export const DEPLOY: Deploy | null =
  Object.values(deploys).find((d) => d.chainId === CHAIN_ID) ?? null;

const EXPLORADORES: Record<number, string> = {
  11155111: "https://sepolia.etherscan.io",
};

export function linkTransacao(hash: string): string | null {
  const base = EXPLORADORES[CHAIN_ID];
  return base ? `${base}/tx/${hash}` : null;
}
