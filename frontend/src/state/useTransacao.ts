import { useState } from "react";
import type { Contract, ContractTransactionResponse } from "ethers";
import { traduzirErro } from "../web3/erros";
import { contratoLeitura } from "../web3/leitura";
import { useWeb3 } from "./useWeb3";

export type StatusTransacao = { tipo: "info" | "erro" | "sucesso"; texto: string };

type Passos = (contrato: Contract, avisar: (texto: string) => void) => Promise<string>;

export async function aguardar(tx: ContractTransactionResponse, avisar: (texto: string) => void) {
  avisar("Transação enviada. Aguardando confirmação...");
  return tx.wait();
}

export function useTransacao() {
  const { signer, atualizar } = useWeb3();
  const [enviando, setEnviando] = useState(false);
  const [status, setStatus] = useState<StatusTransacao | null>(null);

  async function enviar(passos: Passos): Promise<string | null> {
    if (!contratoLeitura) return null;
    const avisar = (texto: string) => setStatus({ tipo: "info", texto });
    setEnviando(true);
    try {
      const contrato = contratoLeitura.connect(await signer()) as Contract;
      const mensagem = await passos(contrato, avisar);
      await atualizar();
      setStatus({ tipo: "sucesso", texto: mensagem });
      return mensagem;
    } catch (erro) {
      setStatus({ tipo: "erro", texto: traduzirErro(erro, contratoLeitura.interface) });
      return null;
    } finally {
      setEnviando(false);
    }
  }

  return { enviando, status, enviar };
}
