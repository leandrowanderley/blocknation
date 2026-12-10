import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as TeclaReact,
  type PointerEvent,
  type ReactNode,
} from "react";
import {
  ajustarAoTamanho,
  centralizar,
  dentroDoMural,
  LADO_MURAL,
  limitarDeslocamento,
  type Ponto,
  type Tamanho,
} from "../../lib/palco";
import "./Palco.css";

const LIMIAR_ARRASTE = 5;
const PASSO_TECLADO = 45;
const SETAS: Record<string, Ponto> = {
  ArrowLeft: { x: 1, y: 0 },
  ArrowRight: { x: -1, y: 0 },
  ArrowUp: { x: 0, y: 1 },
  ArrowDown: { x: 0, y: -1 },
};
const TOQUE_LONGO_MS = 450;
const CHAVE_DICA = "blocknation:dica-mover";

type Gesto =
  | {
      tipo: "mover";
      id: number;
      inicio: Ponto;
      ultimo: Ponto;
      toque: boolean;
      moveu: boolean;
      clique: Ponto | null;
      timer?: ReturnType<typeof setTimeout>;
    }
  | { tipo: "selecao"; id: number };

export type ControlesPalco = { centralizar: () => void };

type Props = {
  children: ReactNode;
  tipoDoPonto: (p: Ponto) => "lote" | "livre";
  aoIniciarSelecao: (p: Ponto) => void;
  aoArrastarSelecao: (p: Ponto) => void;
  aoSoltarSelecao: () => void;
  aoCancelarSelecao: () => void;
  aoClicar: (p: Ponto) => void;
  aoPairar: (p: Ponto | null) => void;
  cursor?: string;
  controles?: (controles: ControlesPalco) => ReactNode;
};

function campoDeTexto(alvo: EventTarget | null): boolean {
  return alvo instanceof HTMLElement && (alvo.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(alvo.tagName));
}

function dicaJaVista(): boolean {
  try {
    return localStorage.getItem(CHAVE_DICA) === "1";
  } catch {
    return false;
  }
}

export function Palco(props: Props) {
  const palco = useRef<HTMLDivElement>(null);
  const mural = useRef<HTMLDivElement>(null);
  const gesto = useRef<Gesto | null>(null);
  const [tamanho, setTamanho] = useState<Tamanho | null>(null);
  const [desloc, setDesloc] = useState<Ponto | null>(null);
  const [espaco, setEspaco] = useState(false);
  const [movendo, setMovendo] = useState(false);
  const [dica, setDica] = useState(() => !dicaJaVista());
  const [movido, setMovido] = useState(false);
  const atual = useRef({ desloc, tamanho, movido });

  useLayoutEffect(() => {
    atual.current = { desloc, tamanho, movido };
  });

  useLayoutEffect(() => {
    const elemento = palco.current;
    if (!elemento) return;
    const medir = () => {
      const caixa = elemento.getBoundingClientRect();
      if (caixa.width === 0 || caixa.height === 0) return;
      const vista = { largura: caixa.width, altura: caixa.height };
      setTamanho(vista);
      setDesloc((d) => ajustarAoTamanho(d, vista, atual.current.movido));
    };
    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(elemento);
    return () => observador.disconnect();
  }, []);

  function marcarMovido() {
    if (!dica) return;
    setDica(false);
    try {
      localStorage.setItem(CHAVE_DICA, "1");
    } catch {
      // segue sem lembrar a dica
    }
  }

  function moverPara(novo: Ponto): Ponto | null {
    const { desloc: antes, tamanho: vista } = atual.current;
    if (!antes || !vista) return null;
    const limitado = limitarDeslocamento(novo, vista);
    if (limitado.x === antes.x && limitado.y === antes.y) return null;
    atual.current.desloc = limitado;
    atual.current.movido = true;
    setMovido(true);
    setDesloc(limitado);
    marcarMovido();
    return limitado;
  }

  useEffect(() => {
    const elemento = palco.current;
    if (!elemento) return;
    const aoRolar = (evento: WheelEvent) => {
      const d = atual.current.desloc;
      if (!d) return;
      const fator = evento.deltaMode === 1 ? 16 : 1;
      let dx = evento.deltaX * fator;
      let dy = evento.deltaY * fator;
      if (evento.shiftKey && dx === 0) [dx, dy] = [dy, 0];
      if (moverPara({ x: d.x - dx, y: d.y - dy })) evento.preventDefault();
    };
    elemento.addEventListener("wheel", aoRolar, { passive: false });
    return () => elemento.removeEventListener("wheel", aoRolar);
  });

  useEffect(() => {
    const aoPressionar = (evento: KeyboardEvent) => {
      if (evento.code !== "Space" || campoDeTexto(evento.target)) return;
      const alvo = evento.target as Node | null;
      if (alvo === document.body || palco.current?.contains(alvo)) evento.preventDefault();
      setEspaco(true);
    };
    const aoSoltar = (evento: KeyboardEvent) => {
      if (evento.code === "Space") setEspaco(false);
    };
    const aoSair = () => setEspaco(false);
    window.addEventListener("keydown", aoPressionar);
    window.addEventListener("keyup", aoSoltar);
    window.addEventListener("blur", aoSair);
    return () => {
      window.removeEventListener("keydown", aoPressionar);
      window.removeEventListener("keyup", aoSoltar);
      window.removeEventListener("blur", aoSair);
    };
  }, []);

  function pontoNoMural(evento: PointerEvent): Ponto {
    const caixa = mural.current!.getBoundingClientRect();
    return { x: evento.clientX - caixa.left, y: evento.clientY - caixa.top };
  }

  function encerrar() {
    const g = gesto.current;
    if (g?.tipo === "mover") clearTimeout(g.timer);
    gesto.current = null;
    setMovendo(false);
  }

  function aoPressionar(evento: PointerEvent<HTMLDivElement>) {
    if (gesto.current || !mural.current) return;
    if (evento.target !== evento.currentTarget && !mural.current.contains(evento.target as Node)) return;
    if (evento.pointerType === "mouse" && evento.button !== 0 && evento.button !== 1) return;
    const p = pontoNoMural(evento);
    const dentro = dentroDoMural(p);
    const toque = evento.pointerType !== "mouse";
    const esquerdo = evento.button === 0 && !espaco;
    evento.currentTarget.setPointerCapture(evento.pointerId);
    if (evento.button === 1) evento.preventDefault();

    if (esquerdo && dentro && !toque && props.tipoDoPonto(p) === "livre") {
      gesto.current = { tipo: "selecao", id: evento.pointerId };
      props.aoIniciarSelecao(p);
      return;
    }

    const novo: Gesto = {
      tipo: "mover",
      id: evento.pointerId,
      inicio: { x: evento.clientX, y: evento.clientY },
      ultimo: { x: evento.clientX, y: evento.clientY },
      toque,
      moveu: false,
      clique: esquerdo && dentro ? p : null,
    };
    if (toque && esquerdo && dentro && props.tipoDoPonto(p) === "livre") {
      novo.timer = setTimeout(() => {
        if (gesto.current !== novo || novo.moveu) return;
        gesto.current = { tipo: "selecao", id: novo.id };
        props.aoIniciarSelecao(p);
      }, TOQUE_LONGO_MS);
    }
    gesto.current = novo;
  }

  function aoMover(evento: PointerEvent<HTMLDivElement>) {
    const g = gesto.current;
    if (!g) {
      if (evento.pointerType === "mouse" && mural.current) {
        const p = pontoNoMural(evento);
        props.aoPairar(dentroDoMural(p) ? p : null);
      }
      return;
    }
    if (evento.pointerId !== g.id) return;
    if (g.tipo === "selecao") {
      props.aoArrastarSelecao(pontoNoMural(evento));
      return;
    }
    if (!g.moveu) {
      if (Math.hypot(evento.clientX - g.inicio.x, evento.clientY - g.inicio.y) < LIMIAR_ARRASTE) return;
      g.moveu = true;
      clearTimeout(g.timer);
      setMovendo(true);
      props.aoPairar(null);
    }
    const d = atual.current.desloc;
    if (!d) return;
    const dx = evento.clientX - g.ultimo.x;
    const dy = evento.clientY - g.ultimo.y;
    g.ultimo = { x: evento.clientX, y: evento.clientY };
    const novo = { x: d.x + dx, y: d.y + dy };
    const aplicado = moverPara(novo) ?? d;
    if (g.toque && aplicado.y !== novo.y) window.scrollBy(0, aplicado.y - novo.y);
  }

  function aoSoltar(evento: PointerEvent<HTMLDivElement>) {
    const g = gesto.current;
    if (!g || evento.pointerId !== g.id) return;
    if (g.tipo === "selecao") props.aoSoltarSelecao();
    else if (!g.moveu && g.clique) props.aoClicar(g.clique);
    encerrar();
  }

  function aoCancelar(evento: PointerEvent<HTMLDivElement>) {
    const g = gesto.current;
    if (!g || evento.pointerId !== g.id) return;
    if (g.tipo === "selecao") props.aoCancelarSelecao();
    encerrar();
  }

  function aoTeclar(evento: TeclaReact<HTMLDivElement>) {
    const seta = SETAS[evento.key];
    const d = atual.current.desloc;
    if (evento.target !== evento.currentTarget || !d) return;
    if (seta) {
      evento.preventDefault();
      const passo = evento.shiftKey ? PASSO_TECLADO * 4 : PASSO_TECLADO;
      moverPara({ x: d.x + seta.x * passo, y: d.y + seta.y * passo });
    } else if (evento.key === "c") {
      centralizarPalco();
    }
  }

  function centralizarPalco() {
    if (!tamanho) return;
    setMovido(false);
    setDesloc(centralizar(tamanho));
    marcarMovido();
  }

  const classes = ["palco", espaco && "palco-espaco", movendo && "palco-movendo"].filter(Boolean).join(" ");

  return (
    <div
      ref={palco}
      className={classes}
      onPointerDown={aoPressionar}
      onPointerMove={aoMover}
      onPointerUp={aoSoltar}
      onPointerCancel={aoCancelar}
      onPointerLeave={() => !gesto.current && props.aoPairar(null)}
      onAuxClick={(e) => e.button === 1 && e.preventDefault()}
      onKeyDown={aoTeclar}
      tabIndex={0}
      role="region"
      aria-label="Palco do mural. Use as setas para mover e C para centralizar."
    >
      <div
        ref={mural}
        className="palco-mural"
        style={{
          width: LADO_MURAL,
          height: LADO_MURAL,
          transform: desloc ? `translate(${desloc.x}px, ${desloc.y}px)` : undefined,
          visibility: desloc ? undefined : "hidden",
          cursor: espaco || movendo ? undefined : props.cursor,
        }}
      >
        {props.children}
      </div>
      {dica && (
        <p className="palco-dica" aria-hidden="true">
          arraste para mover
        </p>
      )}
      {props.controles?.({ centralizar: centralizarPalco })}
    </div>
  );
}
