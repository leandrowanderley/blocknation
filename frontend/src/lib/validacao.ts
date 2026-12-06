const MAX_IMAGEM = 256;
const MAX_LINK = 100;

function bytes(texto: string): number {
  return new TextEncoder().encode(texto).length;
}

function temCaractereProibido(texto: string): boolean {
  for (const c of texto) {
    const codigo = c.codePointAt(0)!;
    if (codigo < 0x20 || c === '"' || c === "\\") return true;
  }
  return false;
}

export function erroImagem(imagem: string): string | null {
  if (!imagem) return "Informe o endereço da imagem.";
  if (bytes(imagem) > MAX_IMAGEM) return `O endereço da imagem passa de ${MAX_IMAGEM} bytes.`;
  if (temCaractereProibido(imagem)) return "O endereço da imagem não pode ter aspas, barra invertida nem quebra de linha.";
  return null;
}

export function erroLink(link: string): string | null {
  if (!link) return "Informe o link do anunciante.";
  if (!link.startsWith("https://")) return "O link precisa começar com https://.";
  if (bytes(link) > MAX_LINK) return `O link passa de ${MAX_LINK} bytes.`;
  if (/\s/.test(link)) return "O link não pode ter espaços.";
  if (temCaractereProibido(link)) return "O link não pode ter aspas, barra invertida nem quebra de linha.";
  return null;
}
