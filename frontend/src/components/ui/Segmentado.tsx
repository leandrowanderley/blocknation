import type { ReactNode } from "react";

export type OpcaoSegmentado<T> = {
  valor: T;
  rotulo: ReactNode;
  desabilitado?: boolean;
  titulo?: string;
};

type Props<T> = {
  rotulo: string;
  opcoes: readonly OpcaoSegmentado<T>[];
  valor: T;
  aoMudar: (valor: T) => void;
  largo?: boolean;
};

export function Segmentado<T extends string | number>({ rotulo, opcoes, valor, aoMudar, largo }: Props<T>) {
  return (
    <div role="group" aria-label={rotulo} className={largo ? "segmentado segmentado-largo" : "segmentado"}>
      {opcoes.map((opcao) => (
        <button
          key={opcao.valor}
          type="button"
          aria-pressed={opcao.valor === valor}
          disabled={opcao.desabilitado}
          title={opcao.titulo}
          onClick={() => aoMudar(opcao.valor)}
        >
          {opcao.rotulo}
        </button>
      ))}
    </div>
  );
}
