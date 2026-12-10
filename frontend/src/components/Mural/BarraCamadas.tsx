import { legendaFaccoes } from "../../lib/camadas";
import type { Camada } from "../../state/configuracoes";
import type { EstadoJogo } from "../../web3/leitura";
import { Botao } from "../ui/Botao";
import { FormaFaccao } from "../ui/FormaFaccao";
import { Segmentado } from "../ui/Segmentado";

type Props = {
  camada: Camada;
  aoMudar: (camada: Camada) => void;
  aoCentralizar: () => void;
  jogo: EstadoJogo | null;
  calorIndisponivel: boolean;
  janelaDias: number;
};

const SEM_BACKEND = "Mapa de calor indisponível: o backend de cliques está fora do ar (npm run backend).";

export function BarraCamadas({ camada, aoMudar, aoCentralizar, jogo, calorIndisponivel, janelaDias }: Props) {
  return (
    <div className="barra-camadas">
      <Segmentado
        rotulo="Camada do mural"
        valor={camada}
        aoMudar={aoMudar}
        opcoes={[
          { valor: "mural", rotulo: "Mural" },
          { valor: "faccoes", rotulo: "Facções" },
          {
            valor: "calor",
            rotulo: "Mapa de calor",
            desabilitado: calorIndisponivel,
            titulo: calorIndisponivel ? SEM_BACKEND : undefined,
          },
        ]}
      />
      {camada === "faccoes" && jogo && (
        <ul className="legenda" aria-label="Legenda das facções">
          {legendaFaccoes(jogo.placar, jogo.totalOcupado).map((item) => (
            <li key={item.faccao}>
              <FormaFaccao faccao={item.faccao} />
              {item.nome}
              <span className="num">{item.percentual}</span>
            </li>
          ))}
        </ul>
      )}
      {camada === "calor" && (
        <div className="legenda legenda-calor">
          <span className="legenda-escala" aria-hidden="true" />
          frio → quente · {janelaDias} dias
        </div>
      )}
      {calorIndisponivel && <span className="barra-aviso">Calor indisponível: backend fora do ar</span>}
      <Botao onClick={aoCentralizar}>Centralizar</Botao>
    </div>
  );
}
