import { corFaccao } from "../../tema";

export const SIMBOLO_FACCAO: Record<number, string> = { 1: "■", 2: "●", 3: "▲" };

export function FormaFaccao({ faccao, tamanho = 10 }: { faccao: number; tamanho?: number }) {
  const cor = corFaccao[faccao];
  if (!cor) return null;
  return (
    <svg className="forma-faccao" width={tamanho} height={tamanho} viewBox="0 0 10 10" aria-hidden="true">
      {faccao === 1 && <rect x="1" y="1" width="8" height="8" fill={cor} />}
      {faccao === 2 && <circle cx="5" cy="5" r="4.2" fill={cor} />}
      {faccao === 3 && <polygon points="5,0.8 9.4,9 0.6,9" fill={cor} />}
    </svg>
  );
}
