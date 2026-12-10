import { nomeFaccao } from "../../lib/formatar";
import { formatarPercentual, resumoPlacar } from "../../lib/placar";
import { useWeb3 } from "../../state/useWeb3";
import { corFaccao } from "../../tema";
import { Cartao } from "../ui/Cartao";
import { Etiqueta } from "../ui/Etiqueta";
import { FormaFaccao } from "../ui/FormaFaccao";
import "./Placar.css";

export function Placar() {
  const { jogo, erroLeitura } = useWeb3();

  if (!jogo) {
    return (
      <Cartao titulo="Placar" id="placar" className="placar">
        <p className="nota">{erroLeitura ? "Sem conexão com o contrato." : "Carregando..."}</p>
      </Cartao>
    );
  }

  const { linhas, faltamParaImposto } = resumoPlacar(jogo.placar, jogo.totalOcupado);

  return (
    <Cartao
      titulo="Placar"
      id="placar"
      className="placar"
      acao={<span className="nota num">{jogo.totalOcupado.toString()}/400 células ocupadas</span>}
    >
      <div className="placar-barra" role="img" aria-label="Divisão das células ocupadas entre as facções">
        {linhas.map((linha) => (
          <span key={linha.faccao} style={{ width: `${linha.percentual}%`, background: corFaccao[linha.faccao] }} />
        ))}
        <span className="placar-metade" title="50%" />
      </div>

      <ul className="placar-faccoes">
        {linhas.map((linha) => (
          <li key={linha.faccao}>
            <div className="placar-nome">
              <FormaFaccao faccao={linha.faccao} tamanho={12} />
              {nomeFaccao(linha.faccao)}
            </div>
            <div className="placar-percentual num">{formatarPercentual(linha.percentual)}</div>
            <div className="nota num">{linha.celulas.toString()} células</div>
            <div className="placar-etiquetas">
              {jogo.lider === linha.faccao && <Etiqueta>Líder</Etiqueta>}
              {linha.hegemonia && <Etiqueta tom="amarelo">Hegemonia +50%</Etiqueta>}
            </div>
          </li>
        ))}
      </ul>

      <p className="nota">
        {faltamParaImposto > 0n
          ? `O imposto de hegemonia só vale com 40 células ocupadas. Faltam ${faltamParaImposto}.`
          : "A facção com mais da metade das células ocupadas paga +50% no mint e na conquista."}
      </p>
    </Cartao>
  );
}
