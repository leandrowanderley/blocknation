import { useState } from "react";
import { Link } from "react-router-dom";
import { CHAIN_ID, nomeRede } from "../../config";
import { encurtarEndereco, formatarEth } from "../../lib/formatar";
import { useWeb3 } from "../../state/useWeb3";
import { Botao } from "../ui/Botao";
import { Logo } from "../ui/Logo";
import "./Cabecalho.css";

function Rede() {
  const { conta, chainCarteira, redeCorreta, trocarRede } = useWeb3();

  if (conta && chainCarteira !== null && !redeCorreta) {
    return (
      <div className="rede rede-errada">
        <span className="erro" title={`A MetaMask está na rede ${nomeRede(chainCarteira)}`}>
          Rede errada
        </span>
        <Botao onClick={trocarRede}>Trocar para {nomeRede(CHAIN_ID)}</Botao>
      </div>
    );
  }

  const certa = !!conta && redeCorreta;
  return (
    <div className="rede" title={certa ? "Carteira na rede do jogo" : "Rede do jogo"}>
      <span className={certa ? "rede-bolinha rede-bolinha-certa" : "rede-bolinha"} aria-hidden="true" />
      <span className="rede-nome">{nomeRede(CHAIN_ID)}</span>
    </div>
  );
}

function Carteira() {
  const { carteira, conta, saldo, conectando, conectar } = useWeb3();
  const [copiado, setCopiado] = useState(false);

  if (!carteira) {
    return (
      <a className="botao botao-secundario" href="https://metamask.io/download/" target="_blank" rel="noreferrer">
        Instalar MetaMask
      </a>
    );
  }

  if (!conta) {
    return (
      <Botao onClick={conectar} disabled={conectando}>
        {conectando ? "Conectando..." : "Conectar carteira"}
      </Botao>
    );
  }

  async function copiar() {
    await navigator.clipboard.writeText(conta!);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 1500);
  }

  return (
    <Botao className="carteira" onClick={copiar} title={`${conta} · clique para copiar`}>
      <span className="num">{copiado ? "Copiado" : encurtarEndereco(conta)}</span>
      <span className="num carteira-saldo">{saldo === null ? "..." : formatarEth(saldo)}</span>
    </Botao>
  );
}

export function Cabecalho({ aoAbrirMenu }: { aoAbrirMenu: () => void }) {
  return (
    <header className="cabecalho">
      <button type="button" className="cabecalho-menu" onClick={aoAbrirMenu} aria-label="Abrir menu">
        <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
          <path d="M3 5h14M3 10h14M3 15h14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      </button>
      <Link to="/" className="cabecalho-marca">
        <Logo />
        <span>Blocknation</span>
      </Link>
      <div className="cabecalho-direita">
        <Rede />
        <Carteira />
      </div>
    </header>
  );
}
