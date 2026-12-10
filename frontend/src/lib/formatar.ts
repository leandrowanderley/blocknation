import { formatEther } from "ethers";

const NOMES_FACCAO = ["Nenhuma", "Facção Vermelha", "Facção Azul", "Facção Verde"];

export function formatarEth(wei: bigint, casas = 4): string {
  const [inteiro, fracao = ""] = formatEther(wei).split(".");
  const cortada = fracao.slice(0, casas).replace(/0+$/, "");
  const milhar = inteiro.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${milhar}${cortada ? "," + cortada : ""} ETH`;
}

export function encurtarEndereco(endereco: string): string {
  if (endereco.length < 12) return endereco;
  return `${endereco.slice(0, 6)}…${endereco.slice(-4)}`;
}

export function nomeFaccao(faccao: number): string {
  return NOMES_FACCAO[faccao] ?? `Facção ${faccao}`;
}

export function formatarMultiplicador(bps: number): string {
  return `${(bps / 10000).toFixed(1).replace(".", ",")}x`;
}

export function dominio(link: string): string {
  try {
    return new URL(link).hostname.replace(/^www\./, "");
  } catch {
    return link;
  }
}

export function nomeCurtoFaccao(faccao: number): string {
  return nomeFaccao(faccao).replace(/^Facção /, "");
}
