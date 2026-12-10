import { useEffect, useState } from "react";
import { lerMapaDeCalor, type MapaDeCalor } from "../api/backend";

const INTERVALO_MS = 30000;

export function useCalor(): { mapa: MapaDeCalor | null; indisponivel: boolean } {
  const [mapa, setMapa] = useState<MapaDeCalor | null>(null);
  const [indisponivel, setIndisponivel] = useState(false);

  useEffect(() => {
    let ativo = true;
    let id: ReturnType<typeof setTimeout>;
    const controle = new AbortController();
    const ciclo = async () => {
      try {
        const lido = await lerMapaDeCalor(controle.signal);
        if (ativo) {
          setMapa(lido);
          setIndisponivel(false);
        }
      } catch {
        if (ativo) setIndisponivel(true);
      }
      if (ativo) id = setTimeout(ciclo, INTERVALO_MS);
    };
    ciclo();
    return () => {
      ativo = false;
      controle.abort();
      clearTimeout(id);
    };
  }, []);

  return { mapa, indisponivel };
}
