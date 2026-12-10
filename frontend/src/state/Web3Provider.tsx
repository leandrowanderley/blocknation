import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { getAddress } from "ethers";
import { CHAIN_ID } from "../config";
import { codigoErro, encontrarCarteira, obterSigner, trocarParaRedeDoJogo } from "../web3/carteira";
import {
  contratoLeitura,
  lerEstado,
  lerLotes,
  problemaDeLeitura,
  provedorLeitura,
  type EstadoJogo,
  type Lote,
  type ProblemaLeitura,
} from "../web3/leitura";
import { Web3Context, type Web3 } from "./useWeb3";

const INTERVALO_MS = 4000;

function mensagemCarteira(erro: unknown): string {
  switch (codigoErro(erro)) {
    case 4001:
      return "Pedido recusado na MetaMask.";
    case -32002:
      return "Já existe um pedido aberto na MetaMask. Abra a extensão para responder.";
    default:
      return erro instanceof Error ? erro.message : "Erro na carteira.";
  }
}

function primeiraConta(contas: unknown): string | null {
  return Array.isArray(contas) && contas.length > 0 ? getAddress(contas[0]) : null;
}

export function Web3Provider({ children }: { children: ReactNode }) {
  const [carteira] = useState(encontrarCarteira);
  const [conta, setConta] = useState<string | null>(null);
  const [chainCarteira, setChainCarteira] = useState<number | null>(null);
  const [saldo, setSaldo] = useState<bigint | null>(null);
  const [aSacar, setASacar] = useState<bigint | null>(null);
  const [jogo, setJogo] = useState<EstadoJogo | null>(null);
  const [lotes, setLotes] = useState<Lote[]>([]);
  const ultimoBloco = useRef<number | null>(null);
  const [erroLeitura, setErroLeitura] = useState<ProblemaLeitura | null>(null);
  const [erroCarteira, setErroCarteira] = useState<string | null>(null);
  const [conectando, setConectando] = useState(false);

  const atualizar = useCallback(async () => {
    const problema = await problemaDeLeitura();
    if (problema || !contratoLeitura) {
      setErroLeitura(problema);
      setJogo(null);
      setLotes([]);
      setSaldo(null);
      setASacar(null);
      ultimoBloco.current = null;
      return;
    }
    try {
      const [estado, saldoConta, pendente, bloco] = await Promise.all([
        lerEstado(contratoLeitura),
        conta ? provedorLeitura.getBalance(conta) : Promise.resolve(null),
        conta ? (contratoLeitura.saquesPendentes(conta) as Promise<bigint>) : Promise.resolve(null),
        provedorLeitura.getBlockNumber(),
      ]);
      if (bloco !== ultimoBloco.current) {
        setLotes(await lerLotes(contratoLeitura));
        ultimoBloco.current = bloco;
      }
      setJogo(estado);
      setSaldo(saldoConta);
      setASacar(pendente);
      setErroLeitura(null);
    } catch (erro) {
      setErroLeitura({
        tipo: "falha",
        texto: `Falha ao ler o contrato: ${erro instanceof Error ? erro.message : String(erro)}`,
      });
    }
  }, [conta]);

  useEffect(() => {
    let ativo = true;
    let id: ReturnType<typeof setTimeout>;
    const ciclo = async () => {
      await atualizar();
      if (ativo) id = setTimeout(ciclo, INTERVALO_MS);
    };
    id = setTimeout(ciclo, 0);
    return () => {
      ativo = false;
      clearTimeout(id);
    };
  }, [atualizar]);

  useEffect(() => {
    if (!carteira) return;
    carteira.request({ method: "eth_accounts" }).then((contas) => setConta(primeiraConta(contas)));
    carteira.request({ method: "eth_chainId" }).then((id) => setChainCarteira(Number(id)));

    const aoTrocarConta = (contas: string[]) => setConta(primeiraConta(contas));
    const aoTrocarRede = (id: string) => setChainCarteira(Number(id));
    carteira.on?.("accountsChanged", aoTrocarConta);
    carteira.on?.("chainChanged", aoTrocarRede);
    return () => {
      carteira.removeListener?.("accountsChanged", aoTrocarConta);
      carteira.removeListener?.("chainChanged", aoTrocarRede);
    };
  }, [carteira]);

  const conectar = useCallback(async () => {
    if (!carteira) return;
    setConectando(true);
    setErroCarteira(null);
    try {
      setConta(primeiraConta(await carteira.request({ method: "eth_requestAccounts" })));
      setChainCarteira(Number(await carteira.request({ method: "eth_chainId" })));
    } catch (erro) {
      setErroCarteira(mensagemCarteira(erro));
    } finally {
      setConectando(false);
    }
  }, [carteira]);

  const trocarRede = useCallback(async () => {
    if (!carteira) return;
    setErroCarteira(null);
    try {
      await trocarParaRedeDoJogo(carteira);
    } catch (erro) {
      setErroCarteira(mensagemCarteira(erro));
    }
  }, [carteira]);

  const signer = useCallback(async () => {
    if (!carteira) throw new Error("MetaMask não encontrada.");
    return obterSigner(carteira);
  }, [carteira]);

  const valor: Web3 = {
    carteira,
    conta,
    chainCarteira,
    redeCorreta: chainCarteira === CHAIN_ID,
    saldo,
    aSacar,
    jogo,
    lotes,
    erroLeitura: erroLeitura?.texto ?? null,
    tipoErroLeitura: erroLeitura?.tipo ?? null,
    erroCarteira,
    conectando,
    ehDono: !!conta && !!jogo && conta.toLowerCase() === jogo.dono.toLowerCase(),
    conectar,
    trocarRede,
    atualizar,
    signer,
  };

  return <Web3Context.Provider value={valor}>{children}</Web3Context.Provider>;
}
