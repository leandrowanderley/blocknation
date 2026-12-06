import { emHegemonia, MIN_CELULAS_HEGEMONIA } from "./precos";

export function faccaoLider(placar: readonly bigint[]): number {
  let lider = 0;
  let maior = 0n;
  let empate = false;
  for (let faccao = 1; faccao < placar.length; faccao++) {
    const celulas = placar[faccao];
    if (celulas > maior) {
      maior = celulas;
      lider = faccao;
      empate = false;
    } else if (celulas === maior && celulas > 0n) {
      empate = true;
    }
  }
  return empate ? 0 : lider;
}

export type LinhaPlacar = { faccao: number; celulas: bigint; percentual: number; hegemonia: boolean };

export function resumoPlacar(placar: readonly bigint[], totalOcupado: bigint) {
  const linhas: LinhaPlacar[] = [1, 2, 3].map((faccao) => {
    const celulas = placar[faccao] ?? 0n;
    return {
      faccao,
      celulas,
      percentual: totalOcupado > 0n ? Number((celulas * 1000n) / totalOcupado) / 10 : 0,
      hegemonia: emHegemonia(faccao, placar, totalOcupado),
    };
  });
  const faltam = MIN_CELULAS_HEGEMONIA - totalOcupado;
  return { linhas, faltamParaImposto: faltam > 0n ? faltam : 0n };
}

export function formatarPercentual(valor: number): string {
  return `${String(valor).replace(".", ",")}%`;
}
