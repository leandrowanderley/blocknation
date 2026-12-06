import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { LOTES_OCULTOS } from "../../config/ocultos";
import { encurtarEndereco, nomeFaccao } from "../../lib/formatar";
import {
  celulaNoPonto,
  GRID,
  limitarArraste,
  limitarAoGrid,
  mapaDeCelulas,
  primeiraOcupada,
  retanguloEntre,
  type Celula,
  type Retangulo,
} from "../../lib/mural";
import { useWeb3 } from "../../state/useWeb3";
import { desenharMural } from "./desenhar";
import { useImagens } from "./useImagens";

const LADO = 600;
const ocultos = new Set(LOTES_OCULTOS);

type Props = {
  selecao: Retangulo | null;
  loteSelecionado: number | null;
  aoSelecionar: (area: Retangulo | null) => void;
  aoSelecionarLote: (tokenId: number) => void;
};

function posicao(evento: PointerEvent<HTMLCanvasElement>) {
  const caixa = evento.currentTarget.getBoundingClientRect();
  return { px: evento.clientX - caixa.left, py: evento.clientY - caixa.top, largura: caixa.width };
}

export function Mural({ selecao, loteSelecionado, aoSelecionar, aoSelecionarLote }: Props) {
  const { lotes, jogo, erroLeitura } = useWeb3();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [celula, setCelula] = useState<Celula | null>(null);
  const [arraste, setArraste] = useState<{ inicio: Celula; fim: Celula } | null>(null);

  const mapa = useMemo(() => mapaDeCelulas(lotes), [lotes]);
  const enderecos = useMemo(() => lotes.map((l) => l.imageURI), [lotes]);
  const imagens = useImagens(enderecos);
  const sobMouse = celula ? mapa[celula.y * GRID + celula.x] : null;
  const destaque = arraste ? null : (sobMouse ?? (celula ? { ...celula, w: 1, h: 1 } : null));
  const area = arraste ? retanguloEntre(arraste.inicio, arraste.fim) : selecao;
  const valida = area ? primeiraOcupada(area, mapa) === null : true;
  const lote = loteSelecionado !== null ? lotes.find((l) => l.tokenId === loteSelecionado) : undefined;
  const marcado = area ? { area, valida } : lote ? { area: lote, valida: true, soContorno: true } : null;

  useEffect(() => {
    const elemento = canvas.current;
    const ctx = elemento?.getContext("2d");
    if (!elemento || !ctx) return;
    const escala = window.devicePixelRatio || 1;
    elemento.width = LADO * escala;
    elemento.height = LADO * escala;
    ctx.setTransform(escala, 0, 0, escala, 0, 0);
    desenharMural(ctx, LADO, lotes, imagens, ocultos, destaque, marcado);
  });

  function aoPressionar(evento: PointerEvent<HTMLCanvasElement>) {
    const { px, py, largura } = posicao(evento);
    const inicio = celulaNoPonto(px, py, largura);
    if (!inicio) return;
    const clicado = mapa[inicio.y * GRID + inicio.x];
    if (clicado) {
      aoSelecionarLote(clicado.tokenId);
      return;
    }
    evento.currentTarget.setPointerCapture(evento.pointerId);
    setArraste({ inicio, fim: inicio });
  }

  function aoMover(evento: PointerEvent<HTMLCanvasElement>) {
    const { px, py, largura } = posicao(evento);
    if (arraste) {
      const fim = limitarArraste(arraste.inicio, limitarAoGrid(px, py, largura));
      if (fim.x !== arraste.fim.x || fim.y !== arraste.fim.y) setArraste({ ...arraste, fim });
      return;
    }
    const nova = celulaNoPonto(px, py, largura);
    if (nova?.x !== celula?.x || nova?.y !== celula?.y) setCelula(nova);
  }

  function aoSoltar() {
    if (!arraste) return;
    aoSelecionar(retanguloEntre(arraste.inicio, arraste.fim));
    setArraste(null);
  }

  return (
    <section className="mural">
      <h2>Mural</h2>
      <canvas
        ref={canvas}
        className="mural-canvas"
        aria-label={`Mural de ${GRID} por ${GRID} células com ${lotes.length} lotes`}
        onPointerDown={aoPressionar}
        onPointerMove={aoMover}
        onPointerUp={aoSoltar}
        onPointerCancel={() => setArraste(null)}
        onPointerLeave={() => setCelula(null)}
      />
      <p className="mural-info">
        {arraste && area ? (
          <>
            Seleção {area.w}×{area.h} em ({area.x}, {area.y}){!valida && " · sobrepõe outro lote"}
          </>
        ) : sobMouse ? (
          <>
            Lote #{sobMouse.tokenId} · {nomeFaccao(sobMouse.faccao)} · {sobMouse.w}×{sobMouse.h} em ({sobMouse.x},{" "}
            {sobMouse.y}) · dono {encurtarEndereco(sobMouse.dono)}
            {ocultos.has(sobMouse.tokenId) && " · imagem oculta"}
          </>
        ) : celula ? (
          <>
            Célula livre ({celula.x}, {celula.y}) · arraste para selecionar uma área
          </>
        ) : (
          <>{jogo ? `${lotes.length} lotes no mural` : erroLeitura ? "Sem conexão com o contrato." : "Carregando o mural..."}</>
        )}
      </p>
    </section>
  );
}
