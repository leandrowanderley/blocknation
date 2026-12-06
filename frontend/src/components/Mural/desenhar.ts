import { encaixar, GRID, type Retangulo } from "../../lib/mural";
import type { Lote } from "../../web3/leitura";
import { corEstado, corFaccao, corMural } from "../../tema";

export type Imagens = Map<string, HTMLImageElement | "erro">;

export function desenharMural(
  ctx: CanvasRenderingContext2D,
  lado: number,
  lotes: readonly Lote[],
  imagens: Imagens,
  ocultos: ReadonlySet<number>,
  destaque: Retangulo | null,
  selecao: { area: Retangulo; valida: boolean; soContorno?: boolean } | null,
) {
  const celula = lado / GRID;
  ctx.clearRect(0, 0, lado, lado);

  ctx.strokeStyle = corMural.grade;
  ctx.lineWidth = 1;
  for (let i = 0; i <= GRID; i++) {
    const p = Math.round(i * celula) + 0.5;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, lado);
    ctx.moveTo(0, p);
    ctx.lineTo(lado, p);
    ctx.stroke();
  }

  for (const lote of lotes) {
    const x = lote.x * celula;
    const y = lote.y * celula;
    const w = lote.w * celula;
    const h = lote.h * celula;
    const cor = corFaccao[lote.faccao] ?? corMural.grade;

    ctx.fillStyle = corMural.fundo;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = cor;
    ctx.globalAlpha = 0.2;
    ctx.fillRect(x, y, w, h);
    ctx.globalAlpha = 1;

    const imagem = imagens.get(lote.imageURI);
    const borda = 3;
    if (!ocultos.has(lote.tokenId) && imagem instanceof HTMLImageElement) {
      const caixa = { x: x + borda, y: y + borda, w: w - 2 * borda, h: h - 2 * borda };
      const r = encaixar(imagem.naturalWidth, imagem.naturalHeight, caixa);
      ctx.drawImage(imagem, r.x, r.y, r.w, r.h);
    } else {
      ctx.fillStyle = corMural.texto;
      ctx.font = `${Math.max(10, Math.min(celula * 0.45, h / 2))}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`#${lote.tokenId}`, x + w / 2, y + h / 2, w - 2 * borda);
    }

    ctx.strokeStyle = cor;
    ctx.lineWidth = borda;
    ctx.strokeRect(x + borda / 2, y + borda / 2, w - borda, h - borda);
  }

  if (selecao) {
    const { x, y, w, h } = selecao.area;
    const cor = selecao.valida ? corMural.destaque : corEstado.erro;
    if (!selecao.soContorno) {
      ctx.fillStyle = cor;
      ctx.globalAlpha = 0.15;
      ctx.fillRect(x * celula, y * celula, w * celula, h * celula);
      ctx.globalAlpha = 1;
    }
    ctx.strokeStyle = cor;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(x * celula + 1, y * celula + 1, w * celula - 2, h * celula - 2);
    ctx.setLineDash([]);
  }

  if (destaque) {
    ctx.strokeStyle = corMural.destaque;
    ctx.lineWidth = 2;
    ctx.strokeRect(destaque.x * celula + 1, destaque.y * celula + 1, destaque.w * celula - 2, destaque.h * celula - 2);
  }
}
