import { useState, type FormEvent } from "react";
import { isAddress, ZeroAddress } from "ethers";
import { encurtarEndereco, formatarEth } from "../../lib/formatar";
import { aguardar, useTransacao } from "../../state/useTransacao";
import { useWeb3 } from "../../state/useWeb3";
import { contratoLeitura, temFuncao } from "../../web3/leitura";
import { AcaoCarteira } from "../comum/AcaoCarteira";
import { Status } from "../comum/Status";

function erroOperador(endereco: string, atual: string | null): string | null {
  if (!isAddress(endereco)) return "Endereço inválido.";
  if (endereco.toLowerCase() === ZeroAddress) return "O operador não pode ser o endereço zero.";
  if (atual && endereco.toLowerCase() === atual.toLowerCase()) return "Esta já é a carteira operadora.";
  return null;
}

export function Administracao() {
  const { jogo, ehDono } = useWeb3();
  const saque = useTransacao();
  const troca = useTransacao();
  const [endereco, setEndereco] = useState("");
  const [tentou, setTentou] = useState(false);

  if (!ehDono || !jogo) return null;

  const temOperador = !!contratoLeitura && temFuncao(contratoLeitura, "definirOperador");
  const problema = erroOperador(endereco.trim(), jogo.operador);

  function sacarTesouro() {
    const valor = jogo!.tesouro;
    return saque.enviar(async (contrato, avisar) => {
      avisar("Confirme na MetaMask.");
      const tx = await contrato.sacarTesouro();
      await aguardar(tx, avisar);
      return `Tesouro sacado: ${formatarEth(valor)}.`;
    });
  }

  async function definirOperador(evento: FormEvent) {
    evento.preventDefault();
    setTentou(true);
    if (problema) return;
    const novo = endereco.trim();
    const mensagem = await troca.enviar(async (contrato, avisar) => {
      avisar("Confirme na MetaMask.");
      const tx = await contrato.definirOperador(novo);
      await aguardar(tx, avisar);
      return `Carteira operadora agora é ${encurtarEndereco(novo)}.`;
    });
    if (mensagem) {
      setEndereco("");
      setTentou(false);
    }
  }

  return (
    <section>
      <h2>Administração</h2>

      <h3>Tesouro</h3>
      <p>{formatarEth(jogo.tesouro)}</p>
      <div className="acoes">
        <AcaoCarteira>
          <button type="button" onClick={sacarTesouro} disabled={saque.enviando || jogo.tesouro === 0n}>
            {saque.enviando ? "Sacando..." : "Sacar tesouro"}
          </button>
        </AcaoCarteira>
      </div>
      <Status status={saque.status} />

      <h3>Carteira operadora</h3>
      {temOperador ? (
        <form onSubmit={definirOperador} noValidate>
          <p title={jogo.operador ?? undefined}>
            Atual: {jogo.operador ? encurtarEndereco(jogo.operador) : "..."}. Ela só pode mudar os multiplicadores das
            zonas.
          </p>
          <label>
            Nova carteira operadora
            <input
              value={endereco}
              onChange={(e) => setEndereco(e.target.value)}
              placeholder="0x..."
              disabled={troca.enviando}
            />
          </label>
          {tentou && problema && <p className="erro">{problema}</p>}
          <div className="acoes">
            <AcaoCarteira>
              <button type="submit" disabled={troca.enviando}>
                {troca.enviando ? "Definindo..." : "Definir operador"}
              </button>
            </AcaoCarteira>
          </div>
          <Status status={troca.status} />
        </form>
      ) : (
        <p>O contrato publicado ainda não tem carteira operadora.</p>
      )}
    </section>
  );
}
