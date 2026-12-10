import { BACKEND_URL } from "../config";

export type MapaDeCalor = {
  janelaDias: number;
  totalCliques: number;
  calor: number[];
  ultimoCalculo: string | null;
};

export function registrarClique(celula: number) {
  fetch(`${BACKEND_URL}/api/cliques`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ celula }),
    keepalive: true,
  }).catch(() => {});
}

export async function lerMapaDeCalor(sinal?: AbortSignal): Promise<MapaDeCalor> {
  const resposta = await fetch(`${BACKEND_URL}/api/heatmap`, { signal: sinal });
  if (!resposta.ok) throw new Error(`heatmap respondeu ${resposta.status}`);
  return resposta.json();
}
