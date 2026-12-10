import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { isAddress, ZeroAddress } from "ethers";
import { rodarJob } from "../api/backend";
import { AcaoCarteira } from "../components/comum/AcaoCarteira";
import { Status } from "../components/comum/Status";
import { Botao } from "../components/ui/Botao";
import { Cartao } from "../components/ui/Cartao";
import { CHAIN_ID } from "../config";
import { encurtarEndereco, formatarEth, formatarMultiplicador } from "../lib/formatar";
import { aguardar, useTransacao, type StatusTransacao } from "../state/useTransacao";
import { useWeb3 } from "../state/useWeb3";
import { contratoLeitura, temFuncao } from "../web3/leitura";
import "./Admin.css";

const REDE_LOCAL = 31337;

function erroOperador(endereco: string, atual: string | null): string | null {
  if (!isAddress(endereco)) return "Endereço inválido.";
  if (endereco.toLowerCase() === ZeroAddress) return "O operador não pode ser o endereço zero.";
  if (atual && endereco.toLowerCase() === atual.toLowerCase()) return "Esta já é a carteira operadora.";
  return null;
}

function Tesouro({ tesouro }: { tesouro: bigint }) {
  const { enviando, status, enviar } = useTransacao();

  function sacar() {
    return enviar(async (contrato, avisar) => {
      avisar("Confirme na MetaMask.");
      const tx = await contrato.sacarTesouro();
      await aguardar(tx, avisar);
      return `Tesouro sacado: ${formatarEth(tesouro)}.`;
    });
  }

  return (
    <Cartao titulo="Tesouro">
      <p className="admin-valor num">{formatarEth(tesouro)}</p>
      <p className="nota">Receita da plataforma: mints, 10% das conquistas, imposto de hegemonia e 5% das revendas.</p>
      <AcaoCarteira>
        <Botao variante="principal" onClick={sacar} disabled={enviando || tesouro === 0n}>
          {enviando ? "Sacando..." : "Sacar tesouro"}
        </Botao>
      </AcaoCarteira>
      <Status status={status} />
    </Cartao>
  );
}

function Operador({ atual }: { atual: string | null }) {
  const { enviando, status, enviar } = useTransacao();
  const [endereco, setEndereco] = useState("");
  const [tentou, setTentou] = useState(false);
  const problema = erroOperador(endereco.trim(), atual);
  const disponivel = !!contratoLeitura && temFuncao(contratoLeitura, "definirOperador");

  async function definir(evento: FormEvent) {
    evento.preventDefault();
    setTentou(true);
    if (problema) return;
    const novo = endereco.trim();
    const mensagem = await enviar(async (contrato, avisar) => {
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
    <Cartao titulo="Carteira operadora">
      {disponivel ? (
        <form className="admin-form" onSubmit={definir} noValidate>
          <p className="nota">
            Atual:{" "}
            <span className="num" title={atual ?? undefined}>
              {atual ? encurtarEndereco(atual) : "..."}
            </span>
            . Ela só pode mudar os multiplicadores das zonas.
          </p>
          <label className="campo">
            <span>Nova carteira operadora</span>
            <input
              className="num"
              value={endereco}
              onChange={(e) => setEndereco(e.target.value)}
              placeholder="0x..."
              disabled={enviando}
            />
          </label>
          {tentou && problema && <p className="erro">{problema}</p>}
          <AcaoCarteira>
            <div className="botoes">
              <Botao type="submit" disabled={enviando}>
                {enviando ? "Definindo..." : "Definir operador"}
              </Botao>
            </div>
          </AcaoCarteira>
          <Status status={status} />
        </form>
      ) : (
        <p className="nota">O contrato publicado ainda não tem carteira operadora.</p>
      )}
    </Cartao>
  );
}

function CalculoAgora() {
  const { atualizar } = useWeb3();
  const [token, setToken] = useState("");
  const [rodando, setRodando] = useState(false);
  const [status, setStatus] = useState<StatusTransacao | null>(null);

  async function rodar(evento: FormEvent) {
    evento.preventDefault();
    setRodando(true);
    setStatus({ tipo: "info", texto: "Calculando o mapa de calor e enviando ao contrato..." });
    try {
      const resultado = await rodarJob(token.trim());
      if (resultado.enviado && resultado.zonas && resultado.valores) {
        const lista = resultado.zonas.map((z, i) => `zona ${z} ${formatarMultiplicador(resultado.valores![i])}`);
        setStatus({ tipo: "sucesso", texto: `Multiplicadores enviados: ${lista.join(", ")}.` });
        await atualizar();
      } else {
        setStatus({ tipo: "sucesso", texto: `Nada enviado: ${resultado.motivo ?? "sem mudanças"}.` });
      }
    } catch (erro) {
      setStatus({ tipo: "erro", texto: erro instanceof Error ? erro.message : String(erro) });
    } finally {
      setRodando(false);
    }
  }

  return (
    <Cartao titulo="Rodar cálculo agora">
      <form className="admin-form" onSubmit={rodar}>
        <p className="nota">
          Só no nó local. Roda na hora o job diário que transforma os cliques em multiplicadores e os envia pela
          carteira operadora.
        </p>
        <label className="campo">
          <span>Token do job (JOB_TOKEN em backend/.env)</span>
          <input
            type="password"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            autoComplete="off"
            disabled={rodando}
          />
        </label>
        <div className="botoes">
          <Botao type="submit" disabled={rodando || !token.trim()}>
            {rodando ? "Rodando..." : "Rodar cálculo agora"}
          </Botao>
        </div>
        {status && (
          <p className={status.tipo === "info" ? "nota" : status.tipo} role={status.tipo === "erro" ? "alert" : "status"}>
            {status.texto}
          </p>
        )}
      </form>
    </Cartao>
  );
}

export function PaginaAdmin() {
  const { ehDono, jogo } = useWeb3();

  if (!ehDono || !jogo) {
    return (
      <main className="pagina">
        <h1>Administração</h1>
        <Cartao>
          <p className="nota">
            Esta página é só para o dono do contrato. Conecte a carteira dona para ver o tesouro e o operador.
          </p>
          <Link to="/">Voltar ao mural</Link>
        </Cartao>
      </main>
    );
  }

  return (
    <main className="pagina">
      <h1>Administração</h1>
      <div className="admin-grade">
        <Tesouro tesouro={jogo.tesouro} />
        <Operador atual={jogo.operador} />
        {CHAIN_ID === REDE_LOCAL && <CalculoAgora />}
      </div>
    </main>
  );
}
