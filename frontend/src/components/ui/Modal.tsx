import { useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useEsc, useFocoPreso } from "./foco";

type Props = {
  rotulo: string;
  aoFechar: () => void;
  children: ReactNode;
};

export function Modal({ rotulo, aoFechar, children }: Props) {
  const caixa = useRef<HTMLDivElement>(null);
  useEsc(aoFechar);
  useFocoPreso(caixa);

  return createPortal(
    <div className="modal-fundo" onMouseDown={(e) => e.target === e.currentTarget && aoFechar()}>
      <div ref={caixa} className="modal" role="dialog" aria-modal="true" aria-label={rotulo} tabIndex={-1}>
        {children}
      </div>
    </div>,
    document.body,
  );
}
