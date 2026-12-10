import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { NavLink } from "react-router-dom";
import { DEPLOY } from "../../config";
import { encurtarEndereco } from "../../lib/formatar";
import { useConfiguracoes, type Camada } from "../../state/configuracoes";
import { useWeb3 } from "../../state/useWeb3";
import { useEsc, useFocoPreso } from "../ui/foco";
import { Segmentado } from "../ui/Segmentado";
import "./MenuLateral.css";

const CAMADAS: { valor: Camada; rotulo: string }[] = [
  { valor: "mural", rotulo: "Mural" },
  { valor: "faccoes", rotulo: "Facções" },
  { valor: "calor", rotulo: "Calor" },
];

function EnderecoContrato() {
  const [copiado, setCopiado] = useState(false);
  if (!DEPLOY) return <p className="menu-rodape-texto">Contrato não implantado nesta rede.</p>;
  const endereco = DEPLOY.endereco;

  async function copiar() {
    await navigator.clipboard.writeText(endereco);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 1500);
  }

  return (
    <div className="menu-contrato">
      <span className="menu-rodape-texto">Contrato</span>
      <span className="num" title={endereco}>
        {encurtarEndereco(endereco)}
      </span>
      <button type="button" className="botao botao-texto" onClick={copiar} aria-label="Copiar endereço do contrato">
        {copiado ? "Copiado" : "Copiar"}
      </button>
    </div>
  );
}

export function MenuLateral({ aoFechar }: { aoFechar: () => void }) {
  const { ehDono } = useWeb3();
  const { configuracoes, alterar } = useConfiguracoes();
  const gaveta = useRef<HTMLElement>(null);
  useEsc(aoFechar);
  useFocoPreso(gaveta);

  const item = ({ isActive }: { isActive: boolean }) => (isActive ? "menu-item menu-item-ativo" : "menu-item");

  return createPortal(
    <div className="menu-fundo" onMouseDown={(e) => e.target === e.currentTarget && aoFechar()}>
      <nav ref={gaveta} className="menu" aria-label="Menu" tabIndex={-1}>
        <div className="menu-topo">
          <span>Menu</span>
          <button type="button" className="menu-fechar" onClick={aoFechar} aria-label="Fechar menu">
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
              <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <ul className="menu-lista">
          <li>
            <NavLink to="/" end className={item} onClick={aoFechar}>
              Mural
            </NavLink>
          </li>
          <li>
            <NavLink to="/historico" className={item} onClick={aoFechar}>
              Histórico
            </NavLink>
          </li>
          <li>
            <NavLink to="/manual" className={item} onClick={aoFechar}>
              Manual
            </NavLink>
          </li>
          <li>
            <NavLink to={{ pathname: "/", hash: "#placar" }} className="menu-item" onClick={aoFechar}>
              Placar
            </NavLink>
          </li>
          {ehDono && (
            <li>
              <NavLink to="/admin" className={item} onClick={aoFechar}>
                Administração
              </NavLink>
            </li>
          )}
        </ul>

        <section className="menu-config" aria-label="Configurações">
          <h2>Configurações</h2>
          <p className="menu-rotulo">Camada ao abrir</p>
          <Segmentado
            rotulo="Camada ao abrir o mural"
            opcoes={CAMADAS}
            valor={configuracoes.camadaInicial}
            aoMudar={(camadaInicial) => alterar({ camadaInicial })}
            largo
          />
          <label className="menu-opcao">
            <input
              type="checkbox"
              checked={configuracoes.mostrarPrecos}
              onChange={(e) => alterar({ mostrarPrecos: e.target.checked })}
            />
            Mostrar preços de venda no mural
          </label>
          <label className="menu-opcao">
            <input
              type="checkbox"
              checked={configuracoes.destacarMeus}
              onChange={(e) => alterar({ destacarMeus: e.target.checked })}
            />
            Destacar meus lotes
          </label>
        </section>

        <footer className="menu-rodape">
          <EnderecoContrato />
        </footer>
      </nav>
    </div>,
    document.body,
  );
}
