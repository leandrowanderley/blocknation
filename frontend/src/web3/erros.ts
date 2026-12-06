import type { Interface } from "ethers";
import { formatarEth } from "../lib/formatar";

type Revert = { name: string; args: readonly unknown[] };

const MENSAGENS: Record<string, (args: readonly unknown[]) => string> = {
  TamanhoInvalido: () => "Cada lado do lote precisa ter de 1 a 10 células.",
  ForaDoGrid: () => "O lote não cabe no mural.",
  CelulaOcupada: ([x, y]) => `A célula (${x}, ${y}) já está ocupada. Escolha outra área.`,
  FaccaoInvalida: () => "Facção inválida.",
  ValorIncorreto: ([esperado]) =>
    `O preço mudou para ${formatarEth(esperado as bigint)}. Confira o valor e tente de novo.`,
  TextoInvalido: () => "Imagem ou link inválido.",
  NaoEhODono: () => "Só o dono do NFT pode fazer isso.",
  NaoEstaAVenda: () => "Este lote não está à venda.",
  CompraPropria: () => "Você já é o dono deste lote.",
  NadaASacar: () => "Não há nada para sacar.",
  FalhaNoEnvio: () => "O envio de ETH falhou.",
  ListasDeTamanhoDiferente: () => "Zonas e multiplicadores com tamanhos diferentes.",
  ZonaInvalida: ([zona]) => `A zona ${zona} não existe.`,
  MultiplicadorForaDoLimite: ([mult]) => `Multiplicador ${mult} fora do limite (1,0x a 3,0x em passos de 0,1x).`,
  NaoAutorizado: () => "Esta conta não tem permissão para isso.",
  TemporadaEmAndamento: () => "A temporada ainda não terminou.",
  ERC721NonexistentToken: () => "Este lote não existe.",
  OwnableUnauthorizedAccount: () => "Só o dono do contrato pode fazer isso.",
};

function procurarDados(erro: unknown, profundidade = 0): string | null {
  if (!erro || typeof erro !== "object" || profundidade > 4) return null;
  const e = erro as Record<string, unknown>;
  if (typeof e.data === "string" && e.data.startsWith("0x") && e.data.length >= 10) return e.data;
  for (const chave of ["data", "error", "info", "cause"]) {
    const achado = procurarDados(e[chave], profundidade + 1);
    if (achado) return achado;
  }
  return null;
}

function mensagensInternas(erro: unknown, profundidade = 0): string[] {
  if (!erro || typeof erro !== "object" || profundidade > 5) return [];
  const e = erro as Record<string, unknown>;
  const proprias = typeof e.message === "string" ? [e.message] : [];
  return [
    ...proprias,
    ...["error", "info", "cause", "data", "payload"].flatMap((chave) => mensagensInternas(e[chave], profundidade + 1)),
  ];
}

function revertDoErro(erro: unknown, abi: Interface): Revert | null {
  const e = erro as { revert?: Revert };
  if (e?.revert?.name) return e.revert;
  const dados = procurarDados(erro);
  if (!dados) return null;
  try {
    const decodificado = abi.parseError(dados);
    return decodificado ? { name: decodificado.name, args: [...decodificado.args] } : null;
  } catch {
    return null;
  }
}

export function traduzirErro(erro: unknown, abi: Interface): string {
  const e = erro as { code?: unknown; shortMessage?: string; message?: string };
  if (e?.code === "ACTION_REJECTED" || e?.code === 4001) return "Transação recusada na MetaMask.";
  if (e?.code === "INSUFFICIENT_FUNDS") return "Saldo insuficiente para pagar o valor e o gás.";

  const revert = revertDoErro(erro, abi);
  if (revert) return MENSAGENS[revert.name]?.(revert.args) ?? `O contrato recusou: ${revert.name}.`;

  const internas = mensagensInternas(erro);
  if (internas.some((m) => /nonce/i.test(m))) {
    return "A MetaMask está com o histórico de um nó anterior. Em Configurações → Avançado, use Limpar dados da guia de atividade e tente de novo.";
  }

  return e?.shortMessage ?? e?.message ?? "Erro desconhecido.";
}
