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

export type ResultadoJob = {
  enviado: boolean;
  motivo?: string;
  zonas?: number[];
  valores?: number[];
  txHash?: string;
};

export async function rodarJob(token: string): Promise<ResultadoJob> {
  let resposta: Response;
  try {
    resposta = await fetch(`${BACKEND_URL}/api/job/rodar`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    throw new Error(`O backend em ${BACKEND_URL} não respondeu. Confira se ele está no ar (npm run backend).`);
  }
  const corpo = await resposta.json().catch(() => ({}));
  if (resposta.status === 401) throw new Error("Token recusado. Use o JOB_TOKEN de backend/.env.");
  if (resposta.status === 503) throw new Error("O job está desabilitado: defina JOB_TOKEN em backend/.env e reinicie o backend.");
  if (!resposta.ok) throw new Error(corpo.erro ?? `O backend respondeu ${resposta.status}.`);
  return corpo;
}
