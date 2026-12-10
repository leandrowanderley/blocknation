import { useEffect, useRef, useState } from "react";
import { EventLog } from "ethers";
import { DEPLOY } from "../config";
import {
  classificarEvento,
  descreverEvento,
  juntarEventos,
  valorVemDaTransacao,
  type ClassificacaoEvento,
  type DescricaoEvento,
} from "../lib/feed";
import { contratoLeitura, provedorLeitura } from "../web3/leitura";

export type ItemFeed = DescricaoEvento & ClassificacaoEvento & { id: string; bloco: number; hora: number; hash: string };

const INTERVALO_MS = 4000;
const MAX_ITENS = 1000;
const BLOCOS_POR_CONSULTA = 1000;

async function lerEventos(de: number, ate: number): Promise<ItemFeed[]> {
  const itens: ItemFeed[] = [];
  const horas = new Map<number, number>();
  for (let inicio = de; inicio <= ate; inicio += BLOCOS_POR_CONSULTA) {
    const fim = Math.min(ate, inicio + BLOCOS_POR_CONSULTA - 1);
    const logs = await contratoLeitura!.queryFilter("*", inicio, fim);
    for (const log of logs) {
      if (!(log instanceof EventLog)) continue;
      const args = Object.fromEntries(log.fragment.inputs.map((input, i) => [input.name, log.args[i]]));
      const descricao = descreverEvento(log.eventName, args);
      const classificacao = classificarEvento(log.eventName, args);
      if (!descricao || !classificacao) continue;
      if (!horas.has(log.blockNumber)) {
        horas.set(log.blockNumber, (await provedorLeitura.getBlock(log.blockNumber))?.timestamp ?? 0);
      }
      const valor = valorVemDaTransacao(log.eventName, classificacao.valor)
        ? ((await provedorLeitura.getTransaction(log.transactionHash))?.value ?? null)
        : classificacao.valor;
      itens.push({
        ...descricao,
        ...classificacao,
        valor,
        id: `${log.blockNumber}-${log.index}`,
        bloco: log.blockNumber,
        hora: horas.get(log.blockNumber)!,
        hash: log.transactionHash,
      });
    }
  }
  return itens;
}

export function useFeed(): { itens: ItemFeed[]; carregado: boolean } {
  const [itens, setItens] = useState<ItemFeed[]>([]);
  const [carregado, setCarregado] = useState(false);
  const ultimo = useRef<{ numero: number; hash: string } | null>(null);

  useEffect(() => {
    let ativo = true;
    let id: ReturnType<typeof setTimeout>;

    const ciclo = async () => {
      try {
        if (contratoLeitura && DEPLOY) {
          if (ultimo.current) {
            const visto = await provedorLeitura.getBlock(ultimo.current.numero);
            if (visto?.hash !== ultimo.current.hash) {
              ultimo.current = null;
              setItens([]);
            }
          }
          const atual = await provedorLeitura.getBlock("latest");
          const de = ultimo.current ? ultimo.current.numero + 1 : (DEPLOY.bloco ?? 0);
          if (atual && atual.hash && atual.number >= de) {
            const novos = await lerEventos(de, atual.number);
            ultimo.current = { numero: atual.number, hash: atual.hash };
            if (ativo && novos.length > 0) setItens((antigos) => juntarEventos(antigos, novos, MAX_ITENS));
          }
        }
      } catch {
        ultimo.current = null;
        if (ativo) setItens([]);
      }
      if (ativo) {
        setCarregado(true);
        id = setTimeout(ciclo, INTERVALO_MS);
      }
    };

    id = setTimeout(ciclo, 0);
    return () => {
      ativo = false;
      clearTimeout(id);
    };
  }, []);

  return { itens, carregado };
}
