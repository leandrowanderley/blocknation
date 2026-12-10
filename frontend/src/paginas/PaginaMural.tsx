import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { AVenda } from "../components/AVenda/AVenda";
import { PainelCompra } from "../components/CompraArea/PainelCompra";
import { Feed } from "../components/Feed/Feed";
import { ModalLote } from "../components/Lote/ModalLote";
import { Mural } from "../components/Mural/Mural";
import { Placar } from "../components/Placar/Placar";
import { Saldo } from "../components/Saldo/Saldo";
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
      <div className="area-palco">
        <Mural
          selecao={selecao}
          loteSelecionado={loteSelecionado}
          aoSelecionar={selecionarArea}
          aoSelecionarLote={selecionarLote}
        />
        {selecao && (
          <PainelCompra
            key={`${selecao.x},${selecao.y},${selecao.w},${selecao.h}`}
            area={selecao}
            aoFechar={limpar}
            aoConcluir={(tokenId) => (tokenId ? selecionarLote(tokenId) : limpar())}
          />
        )}
      </div>
      {loteSelecionado !== null && <ModalLote key={loteSelecionado} tokenId={loteSelecionado} aoFechar={limpar} />}
      <div className="abaixo-mural">
        <Saldo aoAbrirLote={selecionarLote} />
        <Placar />
        <AVenda aoAbrirLote={selecionarLote} />
        <Feed aoSelecionarLote={selecionarLote} />
      </div>
    </main>
  );
}
