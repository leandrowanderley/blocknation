import { describe, expect, it } from "vitest";
import { erroImagem, erroLink } from "./validacao";

describe("erroImagem", () => {
  it("aceita caminho local, https e ipfs", () => {
    expect(erroImagem("/lotes/google.svg")).toBeNull();
    expect(erroImagem("https://exemplo.com/a.png")).toBeNull();
    expect(erroImagem("ipfs://bafy123")).toBeNull();
  });

  it("recusa vazio, aspas, barra invertida e quebra de linha", () => {
    expect(erroImagem("")).not.toBeNull();
    expect(erroImagem('/a".png')).not.toBeNull();
    expect(erroImagem("/a\\b.png")).not.toBeNull();
    expect(erroImagem("/a\nb.png")).not.toBeNull();
  });

  it("limite de 256 bytes, contando acentos como 2 bytes", () => {
    expect(erroImagem("/" + "a".repeat(255))).toBeNull();
    expect(erroImagem("/" + "a".repeat(256))).not.toBeNull();
    expect(erroImagem("/" + "é".repeat(128))).not.toBeNull();
  });
});

describe("erroLink", () => {
  it("aceita https sem espaço", () => {
    expect(erroLink("https://exemplo.com")).toBeNull();
  });

  it("recusa sem https, com espaço e com quebra de linha", () => {
    expect(erroLink("http://exemplo.com")).not.toBeNull();
    expect(erroLink("javascript:alert(1)")).not.toBeNull();
    expect(erroLink("https://exemplo.com/a b")).not.toBeNull();
    expect(erroLink("https://exemplo.com/\n")).not.toBeNull();
  });

  it("limite de 100 bytes", () => {
    const base = "https://a.co/";
    expect(erroLink(base + "a".repeat(100 - base.length))).toBeNull();
    expect(erroLink(base + "a".repeat(101 - base.length))).not.toBeNull();
  });
});
