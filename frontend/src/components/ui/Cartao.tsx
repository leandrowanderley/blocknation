import type { HTMLAttributes, ReactNode } from "react";

type Props = Omit<HTMLAttributes<HTMLElement>, "title"> & {
  titulo?: ReactNode;
  acao?: ReactNode;
};

export function Cartao({ titulo, acao, children, className, ...resto }: Props) {
  return (
    <section className={className ? `cartao ${className}` : "cartao"} {...resto}>
      {(titulo || acao) && (
        <header className="cartao-topo">
          {titulo && <h2>{titulo}</h2>}
          {acao}
        </header>
      )}
      {children}
    </section>
  );
}
