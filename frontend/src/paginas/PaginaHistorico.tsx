import { Feed } from "../components/Feed/Feed";

export function PaginaHistorico() {
  return (
    <main className="pagina">
      <h1>Histórico</h1>
      <Feed aoSelecionarLote={() => {}} />
    </main>
  );
}
