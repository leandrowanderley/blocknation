import { useState } from "react";
import { Feed } from "../components/Feed/Feed";
import { MinhaConta } from "../components/MinhaConta/MinhaConta";
import { Mural } from "../components/Mural/Mural";
import { PainelContextual } from "../components/PainelContextual/PainelContextual";
import { Placar } from "../components/Placar/Placar";
import type { Retangulo } from "../lib/mural";

export function PaginaMural() {
  const [selecao, setSelecao] = useState<Retangulo | null>(null);
  const [loteSelecionado, setLoteSelecionado] = useState<number | null>(null);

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
    <main className="layout">
      <div className="area-mural">
        <Mural
          selecao={selecao}
          loteSelecionado={loteSelecionado}
          aoSelecionar={selecionarArea}
          aoSelecionarLote={selecionarLote}
        />
      </div>
      <aside className="area-lateral">
        <PainelContextual selecao={selecao} loteSelecionado={loteSelecionado} aoLimpar={limpar} />
        <Placar />
        <MinhaConta aoSelecionarLote={selecionarLote} />
      </aside>
      <div className="area-extras">
        <Feed aoSelecionarLote={selecionarLote} />
      </div>
    </main>
  );
}
