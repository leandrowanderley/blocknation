import { useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { LOTES_OCULTOS } from "../../config/ocultos";
import { encurtarEndereco, nomeFaccao } from "../../lib/formatar";
import { celulaNoPonto, GRID, mapaDeCelulas } from "../../lib/mural";
import { useWeb3 } from "../../state/useWeb3";
import { desenharMural } from "./desenhar";
import { useImagens } from "./useImagens";

const LADO = 600;
const ocultos = new Set(LOTES_OCULTOS);

export function Mural() {
  const { lotes } = useWeb3();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [celula, setCelula] = useState<{ x: number; y: number } | null>(null);

  const mapa = useMemo(() => mapaDeCelulas(lotes), [lotes]);
  const enderecos = useMemo(() => lotes.map((l) => l.imageURI), [lotes]);
  const imagens = useImagens(enderecos);
  const sobMouse = celula ? mapa[celula.y * GRID + celula.x] : null;
  const destaque = sobMouse ?? (celula ? { ...celula, w: 1, h: 1 } : null);

  useEffect(() => {
    const elemento = canvas.current;
    const ctx = elemento?.getContext("2d");
    if (!elemento || !ctx) return;
    const escala = window.devicePixelRatio || 1;
    elemento.width = LADO * escala;
    elemento.height = LADO * escala;
    ctx.setTransform(escala, 0, 0, escala, 0, 0);
    desenharMural(ctx, LADO, lotes, imagens, ocultos, destaque);
  });

  function aoMover(evento: MouseEvent<HTMLCanvasElement>) {
    const caixa = evento.currentTarget.getBoundingClientRect();
    const nova = celulaNoPonto(evento.clientX - caixa.left, evento.clientY - caixa.top, caixa.width);
    if (nova?.x !== celula?.x || nova?.y !== celula?.y) setCelula(nova);
  }

  return (
    <section className="mural">
      <h2>Mural</h2>
      <canvas
        ref={canvas}
        className="mural-canvas"
        aria-label={`Mural de ${GRID} por ${GRID} células com ${lotes.length} lotes`}
        onMouseMove={aoMover}
        onMouseLeave={() => setCelula(null)}
      />
      <p className="mural-info">
        {sobMouse ? (
          <>
            Lote #{sobMouse.tokenId} · {nomeFaccao(sobMouse.faccao)} · {sobMouse.w}×{sobMouse.h} em ({sobMouse.x},{" "}
            {sobMouse.y}) · dono {encurtarEndereco(sobMouse.dono)}
            {ocultos.has(sobMouse.tokenId) && " · imagem oculta"}
          </>
        ) : celula ? (
          <>
            Célula livre ({celula.x}, {celula.y})
          </>
        ) : (
          <>{lotes.length} lotes no mural</>
        )}
      </p>
    </section>
  );
}
