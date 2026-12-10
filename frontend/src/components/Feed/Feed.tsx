import { linkTransacao } from "../../config";
import { useFeed } from "../../state/useFeed";
import { corFaccao } from "../../tema";

function formatarHora(segundos: number): string {
  return new Date(segundos * 1000).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function Feed({ aoSelecionarLote }: { aoSelecionarLote: (tokenId: number) => void }) {
  const { itens } = useFeed();

  return (
    <section>
      <h2>Feed</h2>
      {itens.length === 0 ? (
        <p>Nenhum evento ainda. Compras, conquistas, vendas e saques aparecem aqui.</p>
      ) : (
        <ol className="feed">
          {itens.map((item) => {
            const link = linkTransacao(item.hash);
            return (
              <li key={item.id} style={item.faccao ? { borderLeftColor: corFaccao[item.faccao] } : undefined}>
                <time>{formatarHora(item.hora)}</time>{" "}
                <span>{item.texto}</span>{" "}
                {item.tokenId !== undefined && (
                  <button type="button" onClick={() => aoSelecionarLote(item.tokenId!)}>
                    Ver lote
                  </button>
                )}{" "}
                {link && (
                  <a href={link} target="_blank" rel="noopener noreferrer">
                    Transação
                  </a>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
