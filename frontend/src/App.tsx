import { Administracao } from "./components/Administracao/Administracao";
import { Cabecalho } from "./components/Cabecalho/Cabecalho";
import { ComoFunciona } from "./components/ComoFunciona/ComoFunciona";
import { Feed } from "./components/Feed/Feed";
import { MinhaConta } from "./components/MinhaConta/MinhaConta";
import { Mural } from "./components/Mural/Mural";
import { PainelContextual } from "./components/PainelContextual/PainelContextual";
import { Placar } from "./components/Placar/Placar";
import { useWeb3 } from "./state/useWeb3";

export default function App() {
  const { erroLeitura } = useWeb3();

  return (
    <>
      <Cabecalho />
      {erroLeitura && <p className="erro">{erroLeitura}</p>}
      <main className="layout">
        <div>
          <Mural />
          <Feed />
          <ComoFunciona />
        </div>
        <aside>
          <PainelContextual />
          <Placar />
          <MinhaConta />
          <Administracao />
        </aside>
      </main>
    </>
  );
}
