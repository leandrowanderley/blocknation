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
