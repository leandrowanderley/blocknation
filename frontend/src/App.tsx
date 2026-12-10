import { Route, Routes } from "react-router-dom";
import { Cabecalho } from "./components/Cabecalho/Cabecalho";
import { PaginaAdmin } from "./paginas/PaginaAdmin";
import { PaginaHistorico } from "./paginas/PaginaHistorico";
import { PaginaManual } from "./paginas/PaginaManual";
import { PaginaMural } from "./paginas/PaginaMural";
import { useWeb3 } from "./state/useWeb3";

export default function App() {
  const { erroLeitura } = useWeb3();

  return (
    <>
      <Cabecalho />
      {erroLeitura && (
        <p className="erro" role="alert">
          {erroLeitura}
        </p>
      )}
      <Routes>
        <Route path="/" element={<PaginaMural />} />
        <Route path="/historico" element={<PaginaHistorico />} />
        <Route path="/manual" element={<PaginaManual />} />
        <Route path="/admin" element={<PaginaAdmin />} />
        <Route path="*" element={<PaginaMural />} />
      </Routes>
    </>
  );
}
