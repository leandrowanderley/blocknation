import { createContext, useContext } from "react";

export type Camada = "mural" | "faccoes" | "calor";

export type Configuracoes = {
  camadaInicial: Camada;
  mostrarPrecos: boolean;
  destacarMeus: boolean;
};

export const CONFIGURACOES_PADRAO: Configuracoes = {
  camadaInicial: "mural",
  mostrarPrecos: true,
  destacarMeus: true,
};

export const CHAVE_CONFIGURACOES = "blocknation:configuracoes";

const CAMADAS: readonly Camada[] = ["mural", "faccoes", "calor"];

export function lerConfiguracoes(texto: string | null): Configuracoes {
  if (!texto) return CONFIGURACOES_PADRAO;
  try {
    const salvo = JSON.parse(texto) as Partial<Record<keyof Configuracoes, unknown>>;
    return {
      camadaInicial: CAMADAS.includes(salvo.camadaInicial as Camada)
        ? (salvo.camadaInicial as Camada)
        : CONFIGURACOES_PADRAO.camadaInicial,
      mostrarPrecos:
        typeof salvo.mostrarPrecos === "boolean" ? salvo.mostrarPrecos : CONFIGURACOES_PADRAO.mostrarPrecos,
      destacarMeus: typeof salvo.destacarMeus === "boolean" ? salvo.destacarMeus : CONFIGURACOES_PADRAO.destacarMeus,
    };
  } catch {
    return CONFIGURACOES_PADRAO;
  }
}

export type ContextoConfiguracoes = {
  configuracoes: Configuracoes;
  alterar: (mudanca: Partial<Configuracoes>) => void;
};

export const ConfiguracoesContext = createContext<ContextoConfiguracoes | null>(null);

export function useConfiguracoes(): ContextoConfiguracoes {
  const valor = useContext(ConfiguracoesContext);
  if (!valor) throw new Error("useConfiguracoes fora do ConfiguracoesProvider");
  return valor;
}
