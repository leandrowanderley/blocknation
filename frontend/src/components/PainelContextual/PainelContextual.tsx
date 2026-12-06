import { useEffect, useRef, useState } from "react";
import type { Retangulo } from "../../lib/mural";
import { useWeb3 } from "../../state/useWeb3";
import { FormularioMint } from "./FormularioMint";
import { PainelLote } from "./PainelLote";

type Props = {
  selecao: Retangulo | null;
  loteSelecionado: number | null;
  aoLimpar: () => void;
};

export function PainelContextual({ selecao, loteSelecionado, aoLimpar }: Props) {
  const { conta } = useWeb3();
  const [sucesso, setSucesso] = useState<string | null>(null);
  const secao = useRef<HTMLElement>(null);

  useEffect(() => {
    if ((selecao || loteSelecionado !== null) && window.matchMedia("(max-width: 800px)").matches) {
      secao.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [selecao, loteSelecionado]);

  let conteudo;
  if (selecao) {
    conteudo = (
      <FormularioMint
        key={`${selecao.x},${selecao.y},${selecao.w},${selecao.h}`}
        area={selecao}
        aoCancelar={aoLimpar}
        aoConcluir={(mensagem) => {
          setSucesso(mensagem);
          aoLimpar();
        }}
      />
    );
  } else if (loteSelecionado !== null) {
    conteudo = <PainelLote key={`${loteSelecionado}-${conta}`} tokenId={loteSelecionado} aoFechar={aoLimpar} />;
  } else {
    conteudo = (
      <>
        {sucesso && (
          <p className="sucesso" role="status">
            {sucesso}
          </p>
        )}
        <p>Arraste sobre células livres do mural para comprar um lote. Cada lado pode ter até 10 células.</p>
        <p>Clique num lote para ver os detalhes e conquistar a bandeira.</p>
      </>
    );
  }

  return (
    <section ref={secao}>
      <h2>Painel</h2>
      {conteudo}
    </section>
  );
}
