import { cores } from "../../tema";

export function Logo({ tamanho = 24 }: { tamanho?: number }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="16" r="16" fill={cores.amarelo} />
      <circle cx="16" cy="16" r="12.5" fill="none" stroke={cores.fundo} strokeWidth="1.5" />
      <rect x="11" y="8" width="2" height="16" rx="1" fill={cores.fundo} />
      <path d="M13 8.5h9.5l-2.6 3.5 2.6 3.5H13z" fill={cores.fundo} />
    </svg>
  );
}
