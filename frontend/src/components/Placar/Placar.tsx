import { nomeFaccao } from "../../lib/formatar";
import { useWeb3 } from "../../state/useWeb3";
import { corFaccao } from "../../tema";

export function Placar() {
  const { jogo } = useWeb3();

  return (
    <section>
      <h2>Placar</h2>
      {!jogo ? (
        <p>...</p>
      ) : (
        <>
          <ul>
            {[1, 2, 3].map((faccao) => (
              <li key={faccao} style={{ color: corFaccao[faccao] }}>
                {nomeFaccao(faccao)}: {jogo.placar[faccao].toString()} células
              </li>
            ))}
          </ul>
          <p>Ocupado: {jogo.totalOcupado.toString()}/400</p>
          <p>Líder: {jogo.lider === 0 ? "nenhuma" : nomeFaccao(jogo.lider)}</p>
        </>
      )}
    </section>
  );
}
