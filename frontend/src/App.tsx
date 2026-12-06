import { useState } from "react";
import { Administracao } from "./components/Administracao/Administracao";
import { Cabecalho } from "./components/Cabecalho/Cabecalho";
import { ComoFunciona } from "./components/ComoFunciona/ComoFunciona";
import { Feed } from "./components/Feed/Feed";
import { MinhaConta } from "./components/MinhaConta/MinhaConta";
import { Mural } from "./components/Mural/Mural";
import { PainelContextual } from "./components/PainelContextual/PainelContextual";
import { Placar } from "./components/Placar/Placar";
import type { Retangulo } from "./lib/mural";
import { useWeb3 } from "./state/useWeb3";

export default function App() {
  const { erroLeitura } = useWeb3();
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
    <>
      <Cabecalho />
      {erroLeitura && (
        <p className="erro" role="alert">
          {erroLeitura}
        </p>
      )}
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
          <Administracao />
        </aside>
        <div className="area-extras">
          <Feed aoSelecionarLote={selecionarLote} />
          <ComoFunciona />
        </div>
      </main>
    </>
  );
}
