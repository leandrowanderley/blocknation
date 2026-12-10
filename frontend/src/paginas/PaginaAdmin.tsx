import { Link } from "react-router-dom";
import { Administracao } from "../components/Administracao/Administracao";
import { useWeb3 } from "../state/useWeb3";

export function PaginaAdmin() {
  const { ehDono } = useWeb3();

  if (!ehDono) {
    return (
      <main className="pagina">
        <h1>Administração</h1>
        <p>Esta página é só para o dono do contrato. Conecte a carteira dona para ver o tesouro e o operador.</p>
        <Link to="/">Voltar ao mural</Link>
      </main>
    );
  }

  return (
    <main className="pagina">
      <h1>Administração</h1>
      <Administracao />
    </main>
  );
}
