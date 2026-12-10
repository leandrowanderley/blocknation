import type { ReactNode } from "react";
import { CHAIN_ID, nomeRede } from "../../config";
import { useWeb3 } from "../../state/useWeb3";
import { Botao } from "../ui/Botao";

export function AcaoCarteira({ children }: { children: ReactNode }) {
  const { carteira, conta, redeCorreta, conectar, trocarRede } = useWeb3();

  if (!carteira) return <p className="nota">Instale a MetaMask para jogar.</p>;
  if (!conta) {
    return (
      <Botao variante="principal" largo onClick={conectar}>
        Conectar carteira
      </Botao>
    );
  }
  if (!redeCorreta) {
    return (
      <Botao variante="principal" largo onClick={trocarRede}>
        Trocar para {nomeRede(CHAIN_ID)}
      </Botao>
    );
  }
  return <>{children}</>;
}
