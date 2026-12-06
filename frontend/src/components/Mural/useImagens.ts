import { useEffect, useRef, useState } from "react";
import type { Imagens } from "./desenhar";

export function useImagens(enderecos: readonly string[]): Imagens {
  const [imagens, setImagens] = useState<Imagens>(() => new Map());
  const pedidas = useRef(new Set<string>());

  useEffect(() => {
    for (const endereco of enderecos) {
      if (!endereco || pedidas.current.has(endereco)) continue;
      pedidas.current.add(endereco);
      const imagem = new Image();
      imagem.onload = () => setImagens((atual) => new Map(atual).set(endereco, imagem));
      imagem.onerror = () => setImagens((atual) => new Map(atual).set(endereco, "erro"));
      imagem.src = endereco;
    }
  }, [enderecos]);

  return imagens;
}
