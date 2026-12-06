import { useWeb3 } from "../../state/useWeb3";

export function MinhaConta() {
  const { conta } = useWeb3();

  return (
    <section>
      <h2>Minha conta</h2>
      <p>{conta ? "Saldo a sacar, meus lotes e minhas bandeiras. Em breve." : "Conecte a carteira para ver seus lotes."}</p>
    </section>
  );
}
