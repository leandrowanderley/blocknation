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

  return (
    <>
      <Cabecalho />
      {erroLeitura && <p className="erro">{erroLeitura}</p>}
      <main className="layout">
        <div>
          <Mural selecao={selecao} aoSelecionar={setSelecao} />
          <Feed />
          <ComoFunciona />
        </div>
        <aside>
          <PainelContextual selecao={selecao} aoLimpar={() => setSelecao(null)} />
          <Placar />
          <MinhaConta />
          <Administracao />
        </aside>
      </main>
    </>
  );
}
