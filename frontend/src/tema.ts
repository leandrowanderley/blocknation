export const cores = {
  fundo: "#0B0E11",
  superficie: "#161A1E",
  superficie2: "#1E2329",
  linha: "#2B3139",
  texto: "#EAECEF",
  textoSuave: "#848E9C",
  amarelo: "#F5C542",
  amareloPressionado: "#C99A1E",
  vermelha: "#E8464E",
  azul: "#3B82F6",
  verde: "#16C784",
  erro: "#F6465D",
  sucesso: "#16C784",
} as const;

export const corFaccao: Record<number, string> = {
  1: cores.vermelha,
  2: cores.azul,
  3: cores.verde,
};

export const corEstado = {
  erro: cores.erro,
  sucesso: cores.sucesso,
};

export const corMural = {
  livre: "#12161B",
  grade: "#181D23",
  fundo: cores.superficie2,
  destaque: "#FFFFFF",
  texto: cores.texto,
};

export const paradasCalor: readonly string[] = [cores.azul, cores.amarelo, cores.erro];

export const fontes = {
  interface: '"Geist", system-ui, sans-serif',
  numeros: '"Geist Mono", ui-monospace, monospace',
};

function variavel(nome: string): string {
  return "--" + nome.replace(/[A-Z0-9]/g, (c) => "-" + c.toLowerCase());
}

export function aplicarTema(raiz: HTMLElement) {
  for (const [nome, valor] of Object.entries(cores)) raiz.style.setProperty(variavel(nome), valor);
  raiz.style.setProperty("--fonte", fontes.interface);
  raiz.style.setProperty("--fonte-numeros", fontes.numeros);
}
