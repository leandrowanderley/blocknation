import { useCallback, useState, type ReactNode } from "react";
import {
  CHAVE_CONFIGURACOES,
  ConfiguracoesContext,
  lerConfiguracoes,
  type Configuracoes,
} from "./configuracoes";

function carregar(): Configuracoes {
  try {
    return lerConfiguracoes(localStorage.getItem(CHAVE_CONFIGURACOES));
  } catch {
    return lerConfiguracoes(null);
  }
}

export function ConfiguracoesProvider({ children }: { children: ReactNode }) {
  const [configuracoes, setConfiguracoes] = useState(carregar);

  const alterar = useCallback((mudanca: Partial<Configuracoes>) => {
    setConfiguracoes((atual) => {
      const nova = { ...atual, ...mudanca };
      try {
        localStorage.setItem(CHAVE_CONFIGURACOES, JSON.stringify(nova));
      } catch {
        // sem localStorage a configuração vale só até recarregar
      }
      return nova;
    });
  }, []);

  return <ConfiguracoesContext.Provider value={{ configuracoes, alterar }}>{children}</ConfiguracoesContext.Provider>;
}
