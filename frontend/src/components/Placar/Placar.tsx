import { nomeFaccao } from "../../lib/formatar";
import { formatarPercentual, resumoPlacar } from "../../lib/placar";
import { useWeb3 } from "../../state/useWeb3";
import { corFaccao } from "../../tema";

const TOTAL_CELULAS = 400n;

export function Placar() {
  const { jogo, erroLeitura } = useWeb3();

  if (!jogo) {
    return (
      <section id="placar">
        <h2>Placar</h2>
        <p>{erroLeitura ? "Sem conexão com o contrato." : "Carregando..."}</p>
      </section>
    );
  }

  const { linhas, faltamParaImposto } = resumoPlacar(jogo.placar, jogo.totalOcupado);
  const ocupacao = Number((jogo.totalOcupado * 1000n) / TOTAL_CELULAS) / 10;
  let lider = "nenhuma (mapa vazio)";
  if (jogo.lider !== 0) lider = nomeFaccao(jogo.lider);
  else if (jogo.totalOcupado > 0n) lider = "nenhuma (empate no topo)";

  return (
    <section id="placar">
      <h2>Placar</h2>
      <ul className="placar">
        {linhas.map((linha) => (
          <li key={linha.faccao}>
            <span style={{ color: corFaccao[linha.faccao] }}>{nomeFaccao(linha.faccao)}</span>:{" "}
            {linha.celulas.toString()} células · {formatarPercentual(linha.percentual)}
            <div className="barra" aria-hidden="true">
              <div
                className="barra-preenchida"
                style={{ width: `${linha.percentual}%`, background: corFaccao[linha.faccao] }}
              />
              <div className="barra-metade" />
            </div>
            {linha.hegemonia && <p>Em hegemonia: paga +50% no mint e na conquista.</p>}
          </li>
        ))}
      </ul>
      <p>Líder: {lider}</p>
      <p>
        Ocupado: {jogo.totalOcupado.toString()}/400 células ({formatarPercentual(ocupacao)} do mural)
      </p>
      {faltamParaImposto > 0n ? (
        <p>
          O imposto de hegemonia só vale com 40 células ocupadas. Faltam {faltamParaImposto.toString()}.
        </p>
      ) : (
        <p>Hegemonia: a facção com mais da metade das células ocupadas paga +50%.</p>
      )}
    </section>
  );
}
