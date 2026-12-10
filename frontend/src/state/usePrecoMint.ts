import { useEffect, useState } from "react";
import type { Retangulo } from "../lib/mural";
import { previaMint } from "../lib/precos";
import { contratoLeitura, type EstadoJogo } from "../web3/leitura";

export type PrecoMint = { base: bigint; total: bigint; confirmado: boolean };

export function usePrecoMint(area: Retangulo, faccao: number, jogo: EstadoJogo | null, valida: boolean): PrecoMint | null {
  const [lido, setLido] = useState<{ chave: string; preco: PrecoMint } | null>(null);
  const chave = `${area.x},${area.y},${area.w},${area.h}|${faccao}|${jogo?.multiplicadores.join(",")}|${jogo?.placar.join(",")}`;

  useEffect(() => {
    if (!contratoLeitura || !valida) return;
    let ativo = true;
    (contratoLeitura.precoMint(area.x, area.y, area.w, area.h, faccao) as Promise<[bigint, bigint]>)
      .then(([base, total]) => ativo && setLido({ chave, preco: { base, total, confirmado: true } }))
      .catch(() => {});
    return () => {
      ativo = false;
    };
  }, [chave, area.x, area.y, area.w, area.h, faccao, valida]);

  if (lido?.chave === chave) return lido.preco;
  if (!jogo) return null;
  const previa = previaMint(area, faccao, jogo.multiplicadores, jogo.placar, jogo.totalOcupado);
  return { base: previa.base, total: previa.total, confirmado: false };
}
