import { useEffect, type RefObject } from "react";

const FOCAVEIS =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function focaveis(raiz: HTMLElement): HTMLElement[] {
  return [...raiz.querySelectorAll<HTMLElement>(FOCAVEIS)].filter((el) => !el.hidden);
}

export function useEsc(aoFechar: () => void, ativo = true) {
  useEffect(() => {
    if (!ativo) return;
    const aoTeclar = (evento: KeyboardEvent) => {
      if (evento.key === "Escape") aoFechar();
    };
    document.addEventListener("keydown", aoTeclar);
    return () => document.removeEventListener("keydown", aoTeclar);
  }, [aoFechar, ativo]);
}

export function useFocoPreso(raiz: RefObject<HTMLElement | null>, ativo = true) {
  useEffect(() => {
    const elemento = raiz.current;
    if (!ativo || !elemento) return;
    const anterior = document.activeElement as HTMLElement | null;
    (focaveis(elemento)[0] ?? elemento).focus();

    const aoTeclar = (evento: KeyboardEvent) => {
      if (evento.key !== "Tab") return;
      const lista = focaveis(elemento);
      if (lista.length === 0) {
        evento.preventDefault();
        return;
      }
      const primeiro = lista[0];
      const ultimo = lista[lista.length - 1];
      if (evento.shiftKey && document.activeElement === primeiro) {
        evento.preventDefault();
        ultimo.focus();
      } else if (!evento.shiftKey && document.activeElement === ultimo) {
        evento.preventDefault();
        primeiro.focus();
      }
    };
    elemento.addEventListener("keydown", aoTeclar);
    return () => {
      elemento.removeEventListener("keydown", aoTeclar);
      anterior?.focus?.();
    };
  }, [raiz, ativo]);
}
