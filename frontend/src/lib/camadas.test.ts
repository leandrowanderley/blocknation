import { describe, expect, it } from "vitest";
import { corCalor, escalaCalor, legendaFaccoes } from "./camadas";

describe("legendaFaccoes", () => {
  it("nome curto e percentual de cada facção, na ordem do placar", () => {
    expect(legendaFaccoes([0n, 43n, 106n, 60n], 209n)).toEqual([
      { faccao: 1, nome: "Vermelha", percentual: "20,5%" },
      { faccao: 2, nome: "Azul", percentual: "50,7%" },
      { faccao: 3, nome: "Verde", percentual: "28,7%" },
    ]);
  });

  it("mapa vazio fica em 0%", () => {
    expect(legendaFaccoes([0n, 0n, 0n, 0n], 0n).map((i) => i.percentual)).toEqual(["0%", "0%", "0%"]);
  });
});

describe("escalaCalor", () => {
  it("a célula mais quente vale 1 e as outras na proporção", () => {
    expect(escalaCalor([0, 2, 4, 1])).toEqual([0, 0.5, 1, 0.25]);
  });

  it("sem cliques tudo fica em 0", () => {
    expect(escalaCalor([0, 0, 0])).toEqual([0, 0, 0]);
    expect(escalaCalor([])).toEqual([]);
  });
});

describe("corCalor", () => {
  it("frio no azul, meio no amarelo e quente no vermelho do tema", () => {
    expect(corCalor(0)).toEqual([59, 130, 246]);
    expect(corCalor(0.5)).toEqual([245, 197, 66]);
    expect(corCalor(1)).toEqual([246, 70, 93]);
  });

  it("interpola entre as paradas e limita fora de 0..1", () => {
    expect(corCalor(0.25)).toEqual([152, 164, 156]);
    expect(corCalor(-1)).toEqual(corCalor(0));
    expect(corCalor(2)).toEqual(corCalor(1));
  });
});
