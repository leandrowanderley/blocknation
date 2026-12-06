import { useMemo, useState, type FormEvent } from "react";
import type { Contract } from "ethers";
import { CHAIN_ID, nomeRede } from "../../config";
import { formatarEth, nomeFaccao } from "../../lib/formatar";
import { mapaDeCelulas, primeiraOcupada, type Retangulo } from "../../lib/mural";
import { previaMint } from "../../lib/precos";
import { erroImagem, erroLink } from "../../lib/validacao";
import { useWeb3 } from "../../state/useWeb3";
import { corFaccao } from "../../tema";
import { traduzirErro } from "../../web3/erros";
import { contratoLeitura } from "../../web3/leitura";

type Props = {
  area: Retangulo;
  aoCancelar: () => void;
  aoConcluir: (mensagem: string) => void;
};

export function FormularioMint({ area, aoCancelar, aoConcluir }: Props) {
  const { carteira, conta, redeCorreta, jogo, lotes, conectar, trocarRede, signer, atualizar } = useWeb3();
  const [faccao, setFaccao] = useState(1);
  const [imagem, setImagem] = useState("");
  const [link, setLink] = useState("https://");
  const [tentou, setTentou] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [status, setStatus] = useState<{ erro: boolean; texto: string } | null>(null);

  const mapa = useMemo(() => mapaDeCelulas(lotes), [lotes]);
  const ocupada = primeiraOcupada(area, mapa);
  const previa = jogo ? previaMint(area, faccao, jogo.multiplicadores, jogo.placar, jogo.totalOcupado) : null;
  const problemaImagem = erroImagem(imagem);
  const problemaLink = erroLink(link);

  async function comprar(evento: FormEvent) {
    evento.preventDefault();
    setTentou(true);
    if (ocupada || problemaImagem || problemaLink || !contratoLeitura) return;

    setEnviando(true);
    try {
      setStatus({ erro: false, texto: "Conferindo o preço no contrato..." });
      const [, total]: [bigint, bigint] = await contratoLeitura.precoMint(area.x, area.y, area.w, area.h, faccao);
      setStatus({ erro: false, texto: `Confirme o pagamento de ${formatarEth(total)} na MetaMask.` });
      const contrato = contratoLeitura.connect(await signer()) as Contract;
      const tx = await contrato.mintarLote(area.x, area.y, area.w, area.h, faccao, imagem, link, { value: total });
      setStatus({ erro: false, texto: "Transação enviada. Aguardando confirmação..." });
      const recibo = await tx.wait();
      const evento = recibo?.logs
        .map((log: { topics: string[]; data: string }) => contrato.interface.parseLog(log))
        .find((log: { name: string } | null) => log?.name === "LoteMintado");
      await atualizar();
      aoConcluir(evento ? `Lote #${evento.args.tokenId} comprado.` : "Lote comprado.");
    } catch (erro) {
      setStatus({ erro: true, texto: traduzirErro(erro, contratoLeitura.interface) });
    } finally {
      setEnviando(false);
    }
  }

  let acao;
  if (!carteira) {
    acao = <p>Instale a MetaMask para comprar.</p>;
  } else if (!conta) {
    acao = (
      <button type="button" onClick={conectar}>
        Conectar carteira para comprar
      </button>
    );
  } else if (!redeCorreta) {
    acao = (
      <button type="button" onClick={trocarRede}>
        Trocar para {nomeRede(CHAIN_ID)}
      </button>
    );
  } else {
    acao = (
      <button type="submit" disabled={enviando || !!ocupada}>
        {enviando ? "Comprando..." : `Comprar${previa ? ` por ${formatarEth(previa.total)}` : ""}`}
      </button>
    );
  }

  return (
    <form onSubmit={comprar} noValidate>
      <p>
        Área {area.w}×{area.h} em ({area.x}, {area.y}) · {area.w * area.h} células
      </p>
      {ocupada && (
        <p className="erro">
          A célula ({ocupada.x}, {ocupada.y}) já está ocupada. Selecione outra área.
        </p>
      )}

      <fieldset disabled={enviando}>
        <legend>Facção</legend>
        {[1, 2, 3].map((f) => (
          <label key={f} style={{ color: corFaccao[f] }}>
            <input type="radio" name="faccao" checked={faccao === f} onChange={() => setFaccao(f)} /> {nomeFaccao(f)}
          </label>
        ))}
      </fieldset>

      <label>
        Endereço da imagem
        <input
          value={imagem}
          onChange={(e) => setImagem(e.target.value)}
          placeholder="/lotes/google.svg ou https://..."
          disabled={enviando}
        />
      </label>
      {tentou && problemaImagem && <p className="erro">{problemaImagem}</p>}
      {!problemaImagem && (
        <img
          key={imagem}
          className="previa-imagem"
          src={imagem}
          alt="Prévia da imagem"
          onError={(e) => (e.currentTarget.hidden = true)}
        />
      )}

      <label>
        Link do anunciante
        <input value={link} onChange={(e) => setLink(e.target.value)} disabled={enviando} />
      </label>
      {tentou && problemaLink && <p className="erro">{problemaLink}</p>}

      {previa && (
        <p>
          Preço: {formatarEth(previa.total)}
          {previa.imposto && ` (${formatarEth(previa.base)} + 50% de imposto de hegemonia)`}
        </p>
      )}

      <div className="acoes">
        {acao}
        <button type="button" onClick={aoCancelar} disabled={enviando}>
          Cancelar
        </button>
      </div>

      {status && <p className={status.erro ? "erro" : undefined}>{status.texto}</p>}
    </form>
  );
}
