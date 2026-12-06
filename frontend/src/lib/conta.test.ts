import { describe, expect, it } from "vitest";
import { meusLotes, minhasBandeiras } from "./conta";

const ana = "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC";
const bruno = "0x90F79bf6EB2c4f870365E785982E1f101E93b906";
const lotes = [
  { tokenId: 1, dono: ana, detentor: ana },
  { tokenId: 2, dono: ana, detentor: bruno },
  { tokenId: 3, dono: bruno, detentor: ana },
  { tokenId: 4, dono: bruno, detentor: bruno },
];

describe("meusLotes e minhasBandeiras", () => {
  it("separam a posse do NFT da posse da bandeira", () => {
    expect(meusLotes(lotes, ana).map((l) => l.tokenId)).toEqual([1, 2]);
    expect(minhasBandeiras(lotes, ana).map((l) => l.tokenId)).toEqual([1, 3]);
  });

  it("não diferenciam maiúsculas de minúsculas no endereço", () => {
    expect(meusLotes(lotes, ana.toLowerCase()).map((l) => l.tokenId)).toEqual([1, 2]);
  });

  it("conta sem nada devolve listas vazias", () => {
    const outra = "0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65";
    expect(meusLotes(lotes, outra)).toEqual([]);
    expect(minhasBandeiras(lotes, outra)).toEqual([]);
  });
});
