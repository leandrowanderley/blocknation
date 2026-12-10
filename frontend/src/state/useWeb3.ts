import { createContext, useContext } from "react";
import type { JsonRpcSigner } from "ethers";
import type { Carteira } from "../web3/carteira";
import type { EstadoJogo, Lote, ProblemaLeitura } from "../web3/leitura";

export type Web3 = {
  carteira: Carteira | null;
  conta: string | null;
  chainCarteira: number | null;
  redeCorreta: boolean;
  saldo: bigint | null;
  aSacar: bigint | null;
  jogo: EstadoJogo | null;
  lotes: Lote[];
  erroLeitura: string | null;
  tipoErroLeitura: ProblemaLeitura["tipo"] | null;
  erroCarteira: string | null;
  conectando: boolean;
  ehDono: boolean;
  conectar: () => Promise<void>;
  trocarRede: () => Promise<void>;
  atualizar: () => Promise<void>;
  signer: () => Promise<JsonRpcSigner>;
};

export const Web3Context = createContext<Web3 | null>(null);

export function useWeb3(): Web3 {
  const valor = useContext(Web3Context);
  if (!valor) throw new Error("useWeb3 fora do Web3Provider");
  return valor;
}
