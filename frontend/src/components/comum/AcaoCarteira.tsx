import type { ReactNode } from "react";
import { CHAIN_ID, nomeRede } from "../../config";
import { useWeb3 } from "../../state/useWeb3";

export function AcaoCarteira({ children }: { children: ReactNode }) {
  const { carteira, conta, redeCorreta, conectar, trocarRede } = useWeb3();

  if (!carteira) return <p>Instale a MetaMask para jogar.</p>;
  if (!conta) {
    return (
      <button type="button" onClick={conectar}>
        Conectar carteira
      </button>
    );
  }
  if (!redeCorreta) {
    return (
      <button type="button" onClick={trocarRede}>
        Trocar para {nomeRede(CHAIN_ID)}
      </button>
    );
  }
  return <>{children}</>;
}
