import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ModalLote } from "../components/Lote/ModalLote";
import { Botao } from "../components/ui/Botao";
import { FormaFaccao } from "../components/ui/FormaFaccao";
import { Segmentado } from "../components/ui/Segmentado";
import { linkTransacao } from "../config";
import { formatarEth } from "../lib/formatar";
import type { CategoriaEvento } from "../lib/feed";
import { useFeed, type ItemFeed } from "../state/useFeed";
import { useWeb3 } from "../state/useWeb3";
import "./Historico.css";

type Filtro = "tudo" | Exclude<CategoriaEvento, "outros">;

const FILTROS: { valor: Filtro; rotulo: string }[] = [
  { valor: "tudo", rotulo: "Tudo" },
  { valor: "conquistas", rotulo: "Conquistas" },
  { valor: "compras", rotulo: "Compras de área" },
  { valor: "mercado", rotulo: "Mercado" },
  { valor: "precos", rotulo: "Preços" },
  { valor: "saques", rotulo: "Saques" },
];

const POR_PAGINA = 25;

function formatarQuando(segundos: number): string {
  return new Date(segundos * 1000).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function Transacao({ hash }: { hash: string }) {
  const link = linkTransacao(hash);
  const curto = `${hash.slice(0, 8)}…${hash.slice(-4)}`;
  if (!link) {
    return (
      <span className="num" title={hash}>
        {curto}
      </span>
    );
  }
  return (
    <a className="num" href={link} target="_blank" rel="noopener noreferrer" title={hash}>
      {curto}
    </a>
  );
}

export function PaginaHistorico() {
  const { conta } = useWeb3();
  const { itens, carregado } = useFeed();
  const [parametros, setParametros] = useSearchParams();
  const [limite, setLimite] = useState(POR_PAGINA);
  const [aberto, setAberto] = useState<number | null>(null);

  const filtro = (FILTROS.find((f) => f.valor === parametros.get("filtro"))?.valor ?? "tudo") as Filtro;
  const soMeus = parametros.get("meus") === "1";
  const lote = parametros.get("lote") ?? "";
  const numeroLote = /^\d+$/.test(lote) ? Number(lote) : null;

  function mudar(chave: string, valor: string | null) {
    const novos = new URLSearchParams(parametros);
    if (valor) novos.set(chave, valor);
    else novos.delete(chave);
    setParametros(novos, { replace: true });
    setLimite(POR_PAGINA);
  }

  const filtrados = itens.filter(
    (item: ItemFeed) =>
      (filtro === "tudo" || item.categoria === filtro) &&
      (!soMeus || (!!conta && item.contas.includes(conta.toLowerCase()))) &&
      (numeroLote === null || item.tokenId === numeroLote),
  );
  const visiveis = filtrados.slice(0, limite);

  return (
    <main className="pagina historico">
      <h1>Histórico</h1>

      <div className="historico-filtros">
        <Segmentado
          rotulo="Tipo de evento"
          valor={filtro}
          aoMudar={(valor) => mudar("filtro", valor === "tudo" ? null : valor)}
          opcoes={FILTROS}
        />
        <Segmentado
          rotulo="De quem"
          valor={soMeus ? "meus" : "todos"}
          aoMudar={(valor) => mudar("meus", valor === "meus" ? "1" : null)}
          opcoes={[
            { valor: "todos", rotulo: "Todos" },
            {
              valor: "meus",
              rotulo: "Só os meus",
              desabilitado: !conta,
              titulo: conta ? undefined : "Conecte a carteira para filtrar",
            },
          ]}
        />
        <label className="campo historico-busca">
          <span>Lote</span>
          <input
            className="num"
            value={lote}
            onChange={(e) => mudar("lote", e.target.value.replace(/\D/g, "") || null)}
            placeholder="#"
            inputMode="numeric"
            aria-label="Buscar por número do lote"
          />
        </label>
      </div>

      {!carregado ? (
        <p className="nota">Carregando eventos...</p>
      ) : filtrados.length === 0 ? (
        <p className="nota">Nenhum evento com esses filtros.</p>
      ) : (
        <>
          <div className="tabela-rolagem">
            <table className="tabela-historico">
              <thead>
                <tr>
                  <th scope="col">Quando</th>
                  <th scope="col">Evento</th>
                  <th scope="col">Lote</th>
                  <th scope="col">Detalhe</th>
                  <th scope="col" className="direita">
                    ETH
                  </th>
                  <th scope="col">Transação</th>
                </tr>
              </thead>
              <tbody>
                {visiveis.map((item) => (
                  <tr key={item.id}>
                    <td className="num nota">{formatarQuando(item.hora)}</td>
                    <td>
                      <span className="historico-evento">
                        {item.faccao ? <FormaFaccao faccao={item.faccao} /> : null}
                        {item.rotulo}
                      </span>
                    </td>
                    <td>
                      {item.tokenId !== undefined ? (
                        <button type="button" className="chip" onClick={() => setAberto(item.tokenId!)}>
                          <span className="num">#{item.tokenId}</span>
                        </button>
                      ) : (
                        <span className="nota">—</span>
                      )}
                    </td>
                    <td className="historico-detalhe">{item.texto}</td>
                    <td className="num direita">{item.valor !== null ? formatarEth(item.valor) : "—"}</td>
                    <td>
                      <Transacao hash={item.hash} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="historico-rodape">
            <span className="nota num">
              {visiveis.length} de {filtrados.length}
            </span>
            {visiveis.length < filtrados.length && (
              <Botao onClick={() => setLimite((l) => l + POR_PAGINA)}>Carregar mais</Botao>
            )}
          </div>
        </>
      )}

      {aberto !== null && <ModalLote key={aberto} tokenId={aberto} aoFechar={() => setAberto(null)} />}
    </main>
  );
}
