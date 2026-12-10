import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { Feed } from "../components/Feed/Feed";
import { MinhaConta } from "../components/MinhaConta/MinhaConta";
import { Mural } from "../components/Mural/Mural";
import { PainelContextual } from "../components/PainelContextual/PainelContextual";
import { Placar } from "../components/Placar/Placar";
import type { Retangulo } from "../lib/mural";

export function PaginaMural() {
  const [selecao, setSelecao] = useState<Retangulo | null>(null);
  const [loteSelecionado, setLoteSelecionado] = useState<number | null>(null);
  const { hash, key } = useLocation();

  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [hash, key]);

  function selecionarArea(area: Retangulo | null) {
    setSelecao(area);
    setLoteSelecionado(null);
  }

  function selecionarLote(tokenId: number) {
    setLoteSelecionado(tokenId);
    setSelecao(null);
  }

  function limpar() {
    setSelecao(null);
    setLoteSelecionado(null);
  }

  return (
    <main>
      <Mural
        selecao={selecao}
        loteSelecionado={loteSelecionado}
        aoSelecionar={selecionarArea}
        aoSelecionarLote={selecionarLote}
      />
      <div className="layout">
        <div className="area-mural">
          <PainelContextual selecao={selecao} loteSelecionado={loteSelecionado} aoLimpar={limpar} />
        </div>
        <aside className="area-lateral">
          <Placar />
          <MinhaConta aoSelecionarLote={selecionarLote} />
        </aside>
        <div className="area-extras">
          <Feed aoSelecionarLote={selecionarLote} />
        </div>
      </div>
    </main>
  );
}
