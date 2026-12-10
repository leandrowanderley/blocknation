import { describe, expect, it } from "vitest";
import { CONFIGURACOES_PADRAO, lerConfiguracoes } from "./configuracoes";

describe("lerConfiguracoes", () => {
  it("sem nada salvo usa o padrão", () => {
    expect(lerConfiguracoes(null)).toEqual(CONFIGURACOES_PADRAO);
    expect(lerConfiguracoes("{quebrado")).toEqual(CONFIGURACOES_PADRAO);
  });

  it("lê o que foi salvo", () => {
    const salvo = { camadaInicial: "calor", mostrarPrecos: false, destacarMeus: false };
    expect(lerConfiguracoes(JSON.stringify(salvo))).toEqual(salvo);
  });

  it("valor inválido volta ao padrão só naquele campo", () => {
    const lido = lerConfiguracoes(JSON.stringify({ camadaInicial: "zoom", mostrarPrecos: "sim", destacarMeus: false }));
    expect(lido).toEqual({ ...CONFIGURACOES_PADRAO, destacarMeus: false });
  });
});
