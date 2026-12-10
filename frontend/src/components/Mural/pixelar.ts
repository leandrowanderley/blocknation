import { corDoCanto, encaixeInteiro, tamanhoPixelado } from "../../lib/pixelar";
import { corMural } from "../../tema";

const cache = new Map<string, HTMLCanvasElement>();

function corDaBorda(reduzida: HTMLCanvasElement): string | null {
  try {
    return corDoCanto(reduzida.getContext("2d")!.getImageData(0, 0, 1, 1).data);
  } catch {
    return null;
  }
}

export function pixelar(imagem: HTMLImageElement, w: number, h: number, pixelsPorCelula?: number): HTMLCanvasElement {
  const chave = `${imagem.src}|${w}x${h}|${pixelsPorCelula ?? "padrao"}`;
  const pronto = cache.get(chave);
  if (pronto) return pronto;

  const { largura, altura } = tamanhoPixelado(w, h, pixelsPorCelula);
  const encaixe = encaixeInteiro(imagem.naturalWidth, imagem.naturalHeight, largura, altura) ?? {
    x: 0,
    y: 0,
    largura,
    altura,
  };

  const reduzida = document.createElement("canvas");
  reduzida.width = encaixe.largura;
  reduzida.height = encaixe.altura;
  const ctxReduzida = reduzida.getContext("2d")!;
  ctxReduzida.imageSmoothingEnabled = true;
  ctxReduzida.imageSmoothingQuality = "high";
  ctxReduzida.drawImage(imagem, 0, 0, encaixe.largura, encaixe.altura);

  const tela = document.createElement("canvas");
  tela.width = largura;
  tela.height = altura;
  const ctx = tela.getContext("2d")!;
  ctx.fillStyle = corDaBorda(reduzida) ?? corMural.fundo;
  ctx.fillRect(0, 0, largura, altura);
  ctx.drawImage(reduzida, encaixe.x, encaixe.y);
  cache.set(chave, tela);
  return tela;
}
