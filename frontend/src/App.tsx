import { useState } from "react";
import { Route, Routes } from "react-router-dom";
import { Cabecalho } from "./components/Cabecalho/Cabecalho";
import { Avisos } from "./components/comum/Avisos";
import { MenuLateral } from "./components/Menu/MenuLateral";
import { PaginaAdmin } from "./paginas/PaginaAdmin";
import { PaginaHistorico } from "./paginas/PaginaHistorico";
import { PaginaManual } from "./paginas/PaginaManual";
import { PaginaMural } from "./paginas/PaginaMural";

export default function App() {
  const [menuAberto, setMenuAberto] = useState(false);

  return (
    <>
      <Cabecalho aoAbrirMenu={() => setMenuAberto(true)} />
      {menuAberto && <MenuLateral aoFechar={() => setMenuAberto(false)} />}
      <Avisos />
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
