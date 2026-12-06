import { encurtarEndereco, formatarEth } from "../../lib/formatar";
import { useWeb3 } from "../../state/useWeb3";

export function Administracao() {
  const { jogo, ehDono } = useWeb3();
  if (!ehDono || !jogo) return null;

  return (
    <section>
      <h2>Administração</h2>
      <p>Tesouro: {formatarEth(jogo.tesouro)}</p>
      {jogo.operador && <p>Operador: {encurtarEndereco(jogo.operador)}</p>}
      <p>Saque do tesouro e troca de operador. Em breve.</p>
    </section>
  );
}
