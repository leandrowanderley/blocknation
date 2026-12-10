import { useEffect, useRef, type ReactNode } from "react";
import { useEsc } from "./foco";

type Props = {
  rotulo: string;
  aoFechar: () => void;
  children: ReactNode;
};

export function PainelFlutuante({ rotulo, aoFechar, children }: Props) {
  const painel = useRef<HTMLElement>(null);
  useEsc(aoFechar);

  useEffect(() => {
    painel.current?.focus({ preventScroll: true });
  }, []);

  return (
    <aside ref={painel} className="painel-flutuante" role="dialog" aria-modal="false" aria-label={rotulo} tabIndex={-1}>
      {children}
    </aside>
  );
}
