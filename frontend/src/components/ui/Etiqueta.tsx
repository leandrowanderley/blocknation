import type { ReactNode } from "react";
import { corFaccao } from "../../tema";

type Props = {
  children: ReactNode;
  tom?: "amarelo" | "neutra";
  faccao?: number;
  title?: string;
};

export function Etiqueta({ children, tom = "neutra", faccao, title }: Props) {
  const cor = faccao ? corFaccao[faccao] : undefined;
  return (
    <span className={`etiqueta etiqueta-${tom}`} style={cor ? { color: cor } : undefined} title={title}>
      {children}
    </span>
  );
}
