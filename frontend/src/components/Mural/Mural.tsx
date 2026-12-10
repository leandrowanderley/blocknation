import { useEffect, useMemo, useRef, useState } from "react";
import { registrarClique } from "../../api/backend";
import { LOTES_OCULTOS } from "../../config/ocultos";
import { escalaCalor } from "../../lib/camadas";
import {
  celulaNoPonto,
  GRID,
  limitarAoGrid,
  mapaDeCelulas,
  problemaDaSelecao,
  retanguloEntre,
  type Celula,
  type Retangulo,
} from "../../lib/mural";
import { CELULA_PX, LADO_MURAL, type Ponto } from "../../lib/palco";
import { useCalor } from "../../state/useCalor";
import { useConfiguracoes, type Camada } from "../../state/configuracoes";
import { useWeb3 } from "../../state/useWeb3";
import { BarraCamadas } from "./BarraCamadas";
import { DicaLote } from "./DicaLote";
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
  const { lotes, jogo, conta, erroLeitura, tipoErroLeitura } = useWeb3();
  const { configuracoes } = useConfiguracoes();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [celula, setCelula] = useState<Celula | null>(null);
  const [arraste, setArraste] = useState<{ inicio: Celula; fim: Celula } | null>(null);
  const [escolhida, setCamada] = useState<Camada>(configuracoes.camadaInicial);
  const { mapa: mapaCalor, indisponivel } = useCalor();
  const camada = escolhida === "calor" && (indisponivel || !mapaCalor) ? "mural" : escolhida;
  const calor = useMemo(() => (mapaCalor ? escalaCalor(mapaCalor.calor) : null), [mapaCalor]);
  const [, setFontesProntas] = useState(false);

  useEffect(() => {
    document.fonts?.ready.then(() => setFontesProntas(true));
  }, []);

  const mapa = useMemo(() => mapaDeCelulas(lotes), [lotes]);
  const enderecos = useMemo(() => lotes.map((l) => l.imageURI), [lotes]);
  const imagens = useImagens(enderecos);
  const sobMouse = celula ? mapa[celula.y * GRID + celula.x] : null;
  const hover = arraste || !celula ? null : { area: sobMouse ?? { ...celula, w: 1, h: 1 }, lote: !!sobMouse };
  const area = arraste ? retanguloEntre(arraste.inicio, arraste.fim) : selecao;
  const valida = area ? problemaDaSelecao(area, mapa) === null : true;
  const selecionado = loteSelecionado !== null ? (lotes.find((l) => l.tokenId === loteSelecionado) ?? null) : null;

  useEffect(() => {
    const elemento = canvas.current;
    const ctx = elemento?.getContext("2d");
    if (!elemento || !ctx) return;
    const escala = window.devicePixelRatio || 1;
    elemento.width = LADO * escala;
    elemento.height = LADO * escala;
    ctx.setTransform(escala, 0, 0, escala, 0, 0);
    desenharMural(ctx, {
      lado: LADO,
      camada,
      lotes,
      imagens,
      ocultos,
      conta,
      mostrarPrecos: configuracoes.mostrarPrecos,
      destacarMeus: configuracoes.destacarMeus,
      hover,
      selecionado,
      selecao: area ? { area, valida } : null,
      calor,
      multiplicadores: jogo?.multiplicadores ?? null,
    });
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
    const fim = limitarAoGrid(p.x, p.y, LADO);
    if (fim.x !== arraste.fim.x || fim.y !== arraste.fim.y) setArraste({ ...arraste, fim });
  }

  function soltarSelecao() {
    if (!arraste) return;
    aoSelecionar(retanguloEntre(arraste.inicio, arraste.fim));
    setArraste(null);
  }

  function clicar(p: Ponto) {
    const c = celulaEm(p);
    const clicado = c ? mapa[c.y * GRID + c.x] : null;
    if (!c || !clicado) return;
    registrarClique(c.y * GRID + c.x);
    aoSelecionarLote(clicado.tokenId);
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
        <>
          {!jogo && (
            <div className="palco-estado" role="status">
              {tipoErroLeitura === "sem-no"
                ? "Sem conexão com o nó."
                : tipoErroLeitura
                  ? (erroLeitura ?? "Contrato indisponível.")
                  : "Carregando o mural..."}
            </div>
          )}
          <BarraCamadas
          camada={camada}
          aoMudar={setCamada}
          aoCentralizar={centralizar}
          jogo={jogo}
          calorIndisponivel={indisponivel}
          janelaDias={mapaCalor?.janelaDias ?? 30}
          />
        </>
      )}
    >
      <canvas
        ref={canvas}
        className="mural-canvas"
        role="img"
        style={{ width: LADO, height: LADO }}
        aria-label={`Mural de ${GRID} por ${GRID} células com ${lotes.length} lotes`}
      />
      {sobMouse && celula && (
        <DicaLote lote={sobMouse} celula={celula} jogo={jogo} oculto={ocultos.has(sobMouse.tokenId)} />
      )}
      {arraste && area && (
        <span
          className={valida ? "selecao-medida" : "selecao-medida selecao-medida-invalida"}
          style={{ left: area.x * CELULA_PX, top: (area.y + area.h) * CELULA_PX + 6 }}
        >
          {area.w}×{area.h} · {area.w * area.h} células
        </span>
      )}
    </Palco>
  );
}
