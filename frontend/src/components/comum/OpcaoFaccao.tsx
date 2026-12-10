import { nomeCurtoFaccao } from "../../lib/formatar";
import { FormaFaccao } from "../ui/FormaFaccao";

export function OpcaoFaccao({ faccao, hegemonia }: { faccao: number; hegemonia: boolean }) {
  return (
    <span className="opcao-faccao">
      <span className="opcao-faccao-nome">
        <FormaFaccao faccao={faccao} />
        {nomeCurtoFaccao(faccao)}
      </span>
      {hegemonia && <span className="opcao-faccao-imposto">+50% hegemonia</span>}
    </span>
  );
}
