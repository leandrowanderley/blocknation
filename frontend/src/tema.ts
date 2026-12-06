export const corFaccao: Record<number, string> = {
  1: "#d32f2f",
  2: "#1976d2",
  3: "#388e3c",
};

export const corEstado = {
  erro: "#c62828",
  sucesso: "#2e7d32",
};

export const corMural = {
  fundo: "#ffffff",
  grade: "#dddddd",
  destaque: "#000000",
  texto: "#000000",
};

export function aplicarTema(raiz: HTMLElement) {
  raiz.style.setProperty("--cor-erro", corEstado.erro);
  raiz.style.setProperty("--cor-sucesso", corEstado.sucesso);
}
