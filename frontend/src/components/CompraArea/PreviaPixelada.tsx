import { useEffect, useRef, useState } from "react";
import { pixelar } from "../Mural/pixelar";

const LARGURA_MAX = 280;
const ALTURA_MAX = 160;

export function PreviaPixelada({ src, w, h }: { src: string; w: number; h: number }) {
  const tela = useRef<HTMLCanvasElement>(null);
  const [falhou, setFalhou] = useState<string | null>(null);
  const escala = Math.min(LARGURA_MAX / w, ALTURA_MAX / h);
  const largura = Math.round(w * escala);
  const altura = Math.round(h * escala);

  useEffect(() => {
    const imagem = new Image();
    imagem.onload = () => {
      const ctx = tela.current?.getContext("2d");
      if (!ctx || !tela.current) return;
      const proporcao = window.devicePixelRatio || 1;
      tela.current.width = largura * proporcao;
      tela.current.height = altura * proporcao;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(pixelar(imagem, w, h, Math.ceil(escala * proporcao)), 0, 0, tela.current.width, tela.current.height);
    };
    imagem.onerror = () => setFalhou(src);
    imagem.src = src;
  }, [src, w, h, largura, altura, escala]);

  if (falhou === src) return <p className="nota">A imagem não carregou. Confira o endereço.</p>;
  return (
    <canvas
      ref={tela}
      className="previa-pixelada"
      style={{ width: largura, height: altura }}
      aria-label="Prévia da imagem no tamanho da área"
    />
  );
}
