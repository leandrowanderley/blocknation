import { useState } from "react";
import { CHAIN_ID, nomeRede } from "../../config";
import { encurtarEndereco, formatarEth } from "../../lib/formatar";
import { useWeb3 } from "../../state/useWeb3";

export function Cabecalho() {
  const { carteira, conta, chainCarteira, redeCorreta, saldo, erroCarteira, conectando, conectar, trocarRede } =
    useWeb3();
  const [copiado, setCopiado] = useState(false);

  async function copiar() {
    if (!conta) return;
    await navigator.clipboard.writeText(conta);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 1500);
  }

  return (
    <header className="cabecalho">
      <h1>Blocknation</h1>

      {!carteira && (
        <p className="erro">
          MetaMask não encontrada.{" "}
          <a href="https://metamask.io/download/" target="_blank" rel="noreferrer">
            Instale a extensão
          </a>{" "}
          e recarregue a página.
        </p>
      )}

      {carteira && !conta && (
        <button onClick={conectar} disabled={conectando}>
          {conectando ? "Conectando..." : "Conectar carteira"}
        </button>
      )}

      {conta && (
        <dl className="conta">
          <dt>Conta</dt>
          <dd>
            <span title={conta}>{encurtarEndereco(conta)}</span>{" "}
            <button onClick={copiar}>{copiado ? "Copiado" : "Copiar"}</button>
          </dd>
          <dt>Saldo</dt>
          <dd>{saldo === null ? "..." : formatarEth(saldo)}</dd>
          <dt>Rede</dt>
          <dd>{chainCarteira === null ? "..." : nomeRede(chainCarteira)}</dd>
        </dl>
      )}

      {conta && chainCarteira !== null && !redeCorreta && (
        <p className="erro">
          A MetaMask está na rede {nomeRede(chainCarteira)}. O jogo roda na {nomeRede(CHAIN_ID)}.{" "}
          <button onClick={trocarRede}>Trocar para {nomeRede(CHAIN_ID)}</button>
        </p>
      )}

      {erroCarteira && <p className="erro">{erroCarteira}</p>}
    </header>
  );
}
