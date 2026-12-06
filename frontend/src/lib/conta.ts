type Posse = { dono: string; detentor: string };

function mesma(a: string, b: string) {
  return a.toLowerCase() === b.toLowerCase();
}

export function meusLotes<T extends Posse>(lotes: readonly T[], conta: string): T[] {
  return lotes.filter((l) => mesma(l.dono, conta));
}

export function minhasBandeiras<T extends Posse>(lotes: readonly T[], conta: string): T[] {
  return lotes.filter((l) => mesma(l.detentor, conta));
}
