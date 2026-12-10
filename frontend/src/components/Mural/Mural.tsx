import { useEffect, useMemo, useRef, useState } from "react";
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
import { LADO_MURAL, type Ponto } from "../../lib/palco";
import { useWeb3 } from "../../state/useWeb3";
import { Botao } from "../ui/Botao";
import { desenharMural } from "./desenhar";
import { Palco } from "./Palco";
import { useImagens } from "./useImagens";

const LADO = LADO_MURAL;
const ocultos = new Set(LOTES_OCULTOS);

type Props = {
  selecao: Retangulo | null;
  loteSelecionado: number | null;
  aoSelecionar: (area: Retangulo | null) => void;
  aoSelecionarLote: (tokenId: number) => void;
};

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

  const celulaEm = (p: Ponto) => celulaNoPonto(p.x, p.y, LADO);
  const loteEm = (p: Ponto) => {
    const c = celulaEm(p);
    return c ? mapa[c.y * GRID + c.x] : null;
  };

  function pairar(p: Ponto | null) {
    const nova = p ? celulaEm(p) : null;
    if (nova?.x !== celula?.x || nova?.y !== celula?.y) setCelula(nova);
  }

  function iniciarSelecao(p: Ponto) {
    const inicio = celulaEm(p);
    if (inicio) setArraste({ inicio, fim: inicio });
  }

  function arrastarSelecao(p: Ponto) {
    if (!arraste) return;
    const fim = limitarArraste(arraste.inicio, limitarAoGrid(p.x, p.y, LADO));
    if (fim.x !== arraste.fim.x || fim.y !== arraste.fim.y) setArraste({ ...arraste, fim });
  }

  function soltarSelecao() {
    if (!arraste) return;
    aoSelecionar(retanguloEntre(arraste.inicio, arraste.fim));
    setArraste(null);
  }

  function clicar(p: Ponto) {
    const clicado = loteEm(p);
    if (clicado) aoSelecionarLote(clicado.tokenId);
  }

  let info: string;
  if (arraste && area) {
    info = `Seleção ${area.w}×${area.h} em (${area.x}, ${area.y})${valida ? "" : " · sobrepõe outro lote"}`;
  } else if (sobMouse) {
    info = `Lote #${sobMouse.tokenId} · ${nomeFaccao(sobMouse.faccao)} · ${sobMouse.w}×${sobMouse.h} · dono ${encurtarEndereco(sobMouse.dono)}`;
  } else if (celula) {
    info = `Célula livre (${celula.x}, ${celula.y}) · arraste para selecionar uma área`;
  } else {
    info = jogo ? `${lotes.length} lotes no mural` : erroLeitura ? "Sem conexão com o contrato." : "Carregando o mural...";
  }

  return (
    <Palco
      tipoDoPonto={(p) => (loteEm(p) ? "lote" : "livre")}
      aoIniciarSelecao={iniciarSelecao}
      aoArrastarSelecao={arrastarSelecao}
      aoSoltarSelecao={soltarSelecao}
      aoCancelarSelecao={() => setArraste(null)}
      aoClicar={clicar}
      aoPairar={pairar}
      cursor={sobMouse ? "pointer" : celula ? "crosshair" : undefined}
      controles={({ centralizar }) => (
        <div className="palco-controles">
          <span className="mural-info">{info}</span>
          <Botao onClick={centralizar}>Centralizar</Botao>
        </div>
      )}
    >
      <canvas
        ref={canvas}
        className="mural-canvas"
        style={{ width: LADO, height: LADO }}
        aria-label={`Mural de ${GRID} por ${GRID} células com ${lotes.length} lotes`}
      />
    </Palco>
  );
}
