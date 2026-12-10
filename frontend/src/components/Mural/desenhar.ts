import { corCalor } from "../../lib/camadas";
import { formatarEth, formatarMultiplicador } from "../../lib/formatar";
import { GRID, type Retangulo } from "../../lib/mural";
import type { Camada } from "../../state/configuracoes";
import { cores, corEstado, corFaccao, corMural, fontes } from "../../tema";
import type { Lote } from "../../web3/leitura";
import { pixelar } from "./pixelar";

export type Imagens = Map<string, HTMLImageElement | "erro">;

export type CenaMural = {
  lado: number;
  camada: Camada;
  lotes: readonly Lote[];
  imagens: Imagens;
  ocultos: ReadonlySet<number>;
  conta: string | null;
  mostrarPrecos: boolean;
  destacarMeus: boolean;
  hover: { area: Retangulo; lote: boolean } | null;
  selecionado: Retangulo | null;
  selecao: { area: Retangulo; valida: boolean } | null;
  calor: readonly number[] | null;
  multiplicadores: readonly number[] | null;
};

const ZONA_LADO = 4;

function camadaCalor(ctx: CanvasRenderingContext2D, cena: CenaMural, celula: number) {
  const { lado } = cena;
  ctx.fillStyle = "rgb(11 14 17 / 0.6)";
  ctx.fillRect(0, 0, lado, lado);
  cena.calor?.forEach((t, i) => {
    if (t <= 0) return;
    const [r, g, b] = corCalor(t);
    ctx.fillStyle = `rgb(${r} ${g} ${b} / ${0.25 + 0.55 * t})`;
    ctx.fillRect((i % GRID) * celula, Math.floor(i / GRID) * celula, celula, celula);
  });

  const zona = celula * ZONA_LADO;
  ctx.strokeStyle = "rgb(234 236 239 / 0.45)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i <= GRID / ZONA_LADO; i++) {
    const p = Math.round(i * zona) + 0.5;
    ctx.moveTo(p, 0);
    ctx.lineTo(p, lado);
    ctx.moveTo(0, p);
    ctx.lineTo(lado, p);
  }
  ctx.stroke();

  cena.multiplicadores?.forEach((bps, z) => {
    const caixa = { x: (z % 5) * zona + 4, y: Math.floor(z / 5) * zona + 4, w: zona, h: zona };
    etiqueta(ctx, [formatarMultiplicador(bps)], "superior-esquerdo", caixa, cores.superficie, cores.texto);
  });
}

function grade(ctx: CanvasRenderingContext2D, lado: number, celula: number, cor: string = corMural.grade) {
  ctx.strokeStyle = cor;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i <= GRID; i++) {
    const p = Math.round(i * celula) + 0.5;
    ctx.moveTo(p, 0);
    ctx.lineTo(p, lado);
    ctx.moveTo(0, p);
    ctx.lineTo(lado, p);
  }
  ctx.stroke();
}

function substituto(ctx: CanvasRenderingContext2D, lote: Lote, x: number, y: number, w: number, h: number, celula: number) {
  ctx.fillStyle = corMural.fundo;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = cores.textoSuave;
  ctx.font = `500 ${Math.max(10, Math.min(celula * 0.4, h / 2.5))}px ${fontes.numeros}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(`#${lote.tokenId}`, x + w / 2, y + h / 2, w - 6);
}

function etiqueta(
  ctx: CanvasRenderingContext2D,
  textos: string[],
  canto: "inferior-direito" | "superior-esquerdo",
  caixa: Retangulo,
  fundo: string,
  frente: string,
) {
  ctx.font = `500 11px ${fontes.numeros}`;
  const texto = textos.find((t) => ctx.measureText(t).width + 8 <= caixa.w - 4);
  if (!texto) return;
  const largura = Math.ceil(ctx.measureText(texto).width) + 8;
  const altura = 16;
  const x = canto === "inferior-direito" ? caixa.x + caixa.w - largura - 2 : caixa.x + 2;
  const y = canto === "inferior-direito" ? caixa.y + caixa.h - altura - 2 : caixa.y + 2;
  ctx.fillStyle = fundo;
  ctx.beginPath();
  ctx.roundRect(x, y, largura, altura, 3);
  ctx.fill();
  ctx.fillStyle = frente;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(texto, x + 4, y + altura / 2 + 0.5);
}

function contornoInterno(ctx: CanvasRenderingContext2D, r: Retangulo, celula: number, cor: string, largura: number) {
  ctx.strokeStyle = cor;
  ctx.lineWidth = largura;
  ctx.strokeRect(
    r.x * celula + largura / 2,
    r.y * celula + largura / 2,
    r.w * celula - largura,
    r.h * celula - largura,
  );
}

export function desenharMural(ctx: CanvasRenderingContext2D, cena: CenaMural) {
  const { lado } = cena;
  const celula = lado / GRID;
  ctx.fillStyle = corMural.livre;
  ctx.fillRect(0, 0, lado, lado);
  grade(ctx, lado, celula);

  const mesmo = (a: string) => !!cena.conta && a.toLowerCase() === cena.conta.toLowerCase();

  for (const lote of cena.lotes) {
    const x = lote.x * celula;
    const y = lote.y * celula;
    const w = lote.w * celula;
    const h = lote.h * celula;
    const imagem = cena.imagens.get(lote.imageURI);
    if (cena.camada === "faccoes") {
      ctx.fillStyle = corFaccao[lote.faccao] ?? corMural.fundo;
      ctx.fillRect(x, y, w, h);
    } else if (!cena.ocultos.has(lote.tokenId) && imagem instanceof HTMLImageElement) {
      const resolucao = Math.ceil(celula * (globalThis.devicePixelRatio || 1));
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(pixelar(imagem, lote.w, lote.h, resolucao), x, y, w, h);
    } else {
      substituto(ctx, lote, x, y, w, h, celula);
    }
  }

  if (cena.camada === "faccoes") {
    ctx.save();
    ctx.globalAlpha = 0.3;
    grade(ctx, lado, celula, cores.fundo);
    ctx.restore();
  }

  if (cena.camada === "calor") camadaCalor(ctx, cena, celula);

  const etiquetas = cena.camada === "calor" ? [] : cena.lotes;
  for (const lote of etiquetas) {
    const caixa = { x: lote.x * celula, y: lote.y * celula, w: lote.w * celula, h: lote.h * celula };
    if (cena.mostrarPrecos && lote.precoVenda > 0n) {
      const preco = formatarEth(lote.precoVenda);
      etiqueta(ctx, [preco, preco.replace(" ETH", "")], "inferior-direito", caixa, cores.amarelo, cores.fundo);
    }
    if (cena.destacarMeus && mesmo(lote.dono)) {
      etiqueta(ctx, ["SEU"], "superior-esquerdo", caixa, cores.texto, cores.fundo);
    }
  }

  if (cena.hover) {
    const { area } = cena.hover;
    if (cena.hover.lote) {
      contornoInterno(ctx, area, celula, "rgb(255 255 255 / 0.45)", 1);
    } else {
      ctx.fillStyle = "rgb(255 255 255 / 0.08)";
      ctx.fillRect(area.x * celula, area.y * celula, area.w * celula, area.h * celula);
    }
  }

  if (cena.selecao) {
    const { x, y, w, h } = cena.selecao.area;
    const cor = cena.selecao.valida ? corMural.destaque : corEstado.erro;
    ctx.fillStyle = cena.selecao.valida ? "rgb(255 255 255 / 0.12)" : "rgb(246 70 93 / 0.18)";
    ctx.fillRect(x * celula, y * celula, w * celula, h * celula);
    ctx.strokeStyle = cor;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(x * celula + 1, y * celula + 1, w * celula - 2, h * celula - 2);
    ctx.setLineDash([]);
  }

  if (cena.selecionado) contornoInterno(ctx, cena.selecionado, celula, corMural.destaque, 2);
}
