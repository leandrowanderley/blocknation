import { recorteCobrir, tamanhoPixelado } from "../../lib/pixelar";

const cache = new Map<string, HTMLCanvasElement>();

export function pixelar(imagem: HTMLImageElement, w: number, h: number): HTMLCanvasElement {
  const chave = `${imagem.src}|${w}x${h}`;
  const pronto = cache.get(chave);
  if (pronto) return pronto;

  const { largura, altura } = tamanhoPixelado(w, h);
  const tela = document.createElement("canvas");
  tela.width = largura;
  tela.height = altura;
  const ctx = tela.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  const recorte = recorteCobrir(imagem.naturalWidth, imagem.naturalHeight, largura, altura);
  if (recorte) {
    ctx.drawImage(imagem, recorte.x, recorte.y, recorte.largura, recorte.altura, 0, 0, largura, altura);
  } else {
    ctx.drawImage(imagem, 0, 0, largura, altura);
  }
  cache.set(chave, tela);
  return tela;
}
