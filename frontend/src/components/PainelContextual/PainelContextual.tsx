import { useState } from "react";
import type { Retangulo } from "../../lib/mural";
import { FormularioMint } from "./FormularioMint";

type Props = {
  selecao: Retangulo | null;
  aoLimpar: () => void;
};

export function PainelContextual({ selecao, aoLimpar }: Props) {
  const [sucesso, setSucesso] = useState<string | null>(null);

  return (
    <section>
      <h2>Painel</h2>
      {selecao ? (
        <FormularioMint
          key={`${selecao.x},${selecao.y},${selecao.w},${selecao.h}`}
          area={selecao}
          aoCancelar={aoLimpar}
          aoConcluir={(mensagem) => {
            setSucesso(mensagem);
            aoLimpar();
          }}
        />
      ) : (
        <>
          {sucesso && <p className="sucesso">{sucesso}</p>}
          <p>Arraste sobre células livres do mural para comprar um lote. Cada lado pode ter até 10 células.</p>
        </>
      )}
    </section>
  );
}
