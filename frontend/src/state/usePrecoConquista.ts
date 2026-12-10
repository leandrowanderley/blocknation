import { useEffect, useState } from "react";
import { previaConquista } from "../lib/precos";
import { contratoLeitura, type EstadoJogo, type Lote } from "../web3/leitura";

export type PrecoConquista = { base: bigint; total: bigint; detentor: bigint; tesouro: bigint; imposto: bigint };

function dividir(base: bigint, total: bigint): PrecoConquista {
  const detentor = (base * 90n) / 100n;
  return { base, total, detentor, tesouro: base - detentor, imposto: total - base };
}

export function usePrecoConquista(lote: Lote, faccao: number, jogo: EstadoJogo | null): PrecoConquista | null {
  const [lido, setLido] = useState<{ chave: string; preco: PrecoConquista } | null>(null);
  const chave = `${lote.tokenId}|${faccao}|${lote.precoBandeira}|${jogo?.placar.join(",")}|${jogo?.totalOcupado}`;

  useEffect(() => {
    if (!contratoLeitura || faccao === lote.faccao) return;
    let ativo = true;
    (contratoLeitura.precoConquista(lote.tokenId, faccao) as Promise<[bigint, bigint]>)
      .then(([base, total]) => ativo && setLido({ chave, preco: dividir(base, total) }))
      .catch(() => {});
    return () => {
      ativo = false;
    };
  }, [chave, lote.tokenId, lote.faccao, faccao]);

  if (faccao === lote.faccao) return null;
  if (lido?.chave === chave) return lido.preco;
  if (!jogo) return null;
  const previa = previaConquista(lote.precoBandeira, faccao, jogo.placar, jogo.totalOcupado);
  return dividir(previa.base, previa.total);
}
