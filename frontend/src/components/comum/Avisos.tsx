import { CHAIN_ID, nomeRede } from "../../config";
import { useWeb3 } from "../../state/useWeb3";
import { Botao } from "../ui/Botao";
import "./Avisos.css";

const TITULOS = {
  "sem-no": "Sem conexão com o nó",
  "sem-contrato": "Contrato não implantado",
  falha: "Falha ao ler o contrato",
};

export function Avisos() {
  const { erroLeitura, tipoErroLeitura, erroCarteira, conta, chainCarteira, redeCorreta, trocarRede } = useWeb3();
  const redeErrada = !!conta && chainCarteira !== null && !redeCorreta;

  if (!erroLeitura && !erroCarteira && !redeErrada) return null;

  return (
    <div className="avisos">
      {erroLeitura && tipoErroLeitura && (
        <div className="aviso aviso-erro" role="alert">
          <strong>{TITULOS[tipoErroLeitura]}</strong>
          <span>{erroLeitura}</span>
        </div>
      )}
      {redeErrada && (
        <div className="aviso" role="status">
          <strong>Rede errada</strong>
          <span>
            A MetaMask está na rede {nomeRede(chainCarteira!)}. O jogo roda na {nomeRede(CHAIN_ID)}.
          </span>
          <Botao onClick={trocarRede}>Trocar para {nomeRede(CHAIN_ID)}</Botao>
        </div>
      )}
      {erroCarteira && (
        <div className="aviso aviso-erro" role="alert">
          <strong>Carteira</strong>
          <span>{erroCarteira}</span>
        </div>
      )}
    </div>
  );
}
