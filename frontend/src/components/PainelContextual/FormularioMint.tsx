import { useMemo, useState, type FormEvent } from "react";
import { formatarEth, nomeFaccao } from "../../lib/formatar";
import { mapaDeCelulas, primeiraOcupada, type Retangulo } from "../../lib/mural";
import { previaMint } from "../../lib/precos";
import { erroImagem, erroLink } from "../../lib/validacao";
import { aguardar, useTransacao } from "../../state/useTransacao";
import { useWeb3 } from "../../state/useWeb3";
import { corFaccao } from "../../tema";
import { AcaoCarteira } from "../comum/AcaoCarteira";
import { Status } from "../comum/Status";

type Props = {
  area: Retangulo;
  aoCancelar: () => void;
  aoConcluir: (mensagem: string) => void;
};

export function FormularioMint({ area, aoCancelar, aoConcluir }: Props) {
  const { jogo, lotes } = useWeb3();
  const { enviando, status, enviar } = useTransacao();
  const [faccao, setFaccao] = useState(1);
  const [imagem, setImagem] = useState("");
  const [link, setLink] = useState("https://");
  const [tentou, setTentou] = useState(false);

  const mapa = useMemo(() => mapaDeCelulas(lotes), [lotes]);
  const ocupada = primeiraOcupada(area, mapa);
  const previa = jogo ? previaMint(area, faccao, jogo.multiplicadores, jogo.placar, jogo.totalOcupado) : null;
  const problemaImagem = erroImagem(imagem);
  const problemaLink = erroLink(link);

  async function comprar(evento: FormEvent) {
    evento.preventDefault();
    setTentou(true);
    if (ocupada || problemaImagem || problemaLink) return;

    const mensagem = await enviar(async (contrato, avisar) => {
      avisar("Conferindo o preço no contrato...");
      const [, total]: [bigint, bigint] = await contrato.precoMint(area.x, area.y, area.w, area.h, faccao);
      avisar(`Confirme o pagamento de ${formatarEth(total)} na MetaMask.`);
      const tx = await contrato.mintarLote(area.x, area.y, area.w, area.h, faccao, imagem, link, { value: total });
      const recibo = await aguardar(tx, avisar);
      const evento = recibo?.logs
        .map((log) => contrato.interface.parseLog(log))
        .find((log) => log?.name === "LoteMintado");
      return evento ? `Lote #${evento.args.tokenId} comprado.` : "Lote comprado.";
    });
    if (mensagem) aoConcluir(mensagem);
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
        <AcaoCarteira>
          <button type="submit" disabled={enviando || !!ocupada}>
            {enviando ? "Comprando..." : `Comprar${previa ? ` por ${formatarEth(previa.total)}` : ""}`}
          </button>
        </AcaoCarteira>
        <button type="button" onClick={aoCancelar} disabled={enviando}>
          Cancelar
        </button>
      </div>

      <Status status={status} />
    </form>
  );
}
