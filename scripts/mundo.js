// Dados e roteiro do "mundo populado" (seed). Fica separado do scripts/seed.js para o
// teste (test/seed.test.js) rodar o mesmo roteiro num deploy limpo.
//
// Contas do no local (todas com ETH de teste):
//   #0 dono do contrato   #1 operador   #2, #3, #4 jogadores   #5 em diante empresas
//
// Todo preco e lido do contrato (precoMint, precoConquista): o imposto de hegemonia
// entra sozinho quando uma faccao passa de 50%.

const VERMELHA = 1;
const AZUL = 2;
const VERDE = 3;
const NOMES_FACCAO = ["Nenhuma", "Vermelha", "Azul", "Verde"];

const OPERADOR = 1;
const JOGADORES = [2, 3, 4];

// Empresas: conta, imagem servida pelo front (frontend/public/lotes) e link.
// As imagens sao placeholders do projeto (fundo liso com o nome), nada de logotipo real.
const EMPRESAS = {
  google:    { conta: 5,  imagem: "/lotes/google.svg",    link: "https://www.google.com" },
  amazon:    { conta: 6,  imagem: "/lotes/amazon.svg",    link: "https://www.amazon.com.br" },
  cocaCola:  { conta: 7,  imagem: "/lotes/coca-cola.svg", link: "https://www.coca-cola.com" },
  nubank:    { conta: 8,  imagem: "/lotes/nubank.svg",    link: "https://nubank.com.br" },
  ifood:     { conta: 9,  imagem: "/lotes/ifood.svg",     link: "https://www.ifood.com.br" },
  spotify:   { conta: 10, imagem: "/lotes/spotify.svg",   link: "https://www.spotify.com" },
  // Empresas de Alagoas: o link e uma busca, para nao apontar para um dominio que nao conferimos
  ficaFrio:  { conta: 11, imagem: "/lotes/fica-frio.svg", link: "https://www.google.com/search?q=Fica+Frio+Alagoas" },
  embalar:   { conta: 12, imagem: "/lotes/embalar.svg",   link: "https://www.google.com/search?q=Embalar+Alagoas" },
};
const LINK_JOGADOR = "https://github.com/leandrowanderley/blocknation";
const imagemJogador = (conta) => `/lotes/jogador-${conta}.svg`;

// Lotes na ordem do mint (o id e a posicao + 1, porque o seed so roda num contrato vazio).
// fase 1: mintados com todas as zonas em 1x; fase 2: depois de o operador encarecer o centro.
const LOTES = [
  // fase 1
  { nome: "google",       dono: "google",   x: 0,  y: 0,  w: 6, h: 5, faccao: VERMELHA, fase: 1 },
  { nome: "amazon",       dono: "amazon",   x: 7,  y: 0,  w: 5, h: 4, faccao: AZUL,     fase: 1 },
  { nome: "nubank",       dono: "nubank",   x: 0,  y: 7,  w: 4, h: 3, faccao: VERDE,    fase: 1 },
  { nome: "coca-cola",    dono: "cocaCola", x: 14, y: 0,  w: 4, h: 4, faccao: VERMELHA, fase: 1 },
  { nome: "ifood",        dono: "ifood",    x: 12, y: 17, w: 6, h: 3, faccao: AZUL,     fase: 1 },
  { nome: "spotify",      dono: "spotify",  x: 0,  y: 17, w: 3, h: 3, faccao: VERDE,    fase: 1 },
  { nome: "coca-cola-2",  dono: "cocaCola", x: 0,  y: 12, w: 5, h: 3, faccao: VERMELHA, fase: 1 },
  { nome: "fica-frio",    dono: "ficaFrio", x: 17, y: 6,  w: 3, h: 4, faccao: VERDE,    fase: 1 },
  // fase 2
  { nome: "embalar",      dono: "embalar",  x: 9,  y: 9,  w: 2, h: 2, faccao: AZUL,     fase: 2 }, // centro (2,5x)
  { nome: "ifood-2",      dono: "ifood",    x: 6,  y: 6,  w: 3, h: 3, faccao: VERMELHA, fase: 2 },
  { nome: "spotify-2",    dono: "spotify",  x: 12, y: 5,  w: 4, h: 2, faccao: VERDE,    fase: 2 },
  { nome: "nubank-2",     dono: "nubank",   x: 7,  y: 12, w: 3, h: 5, faccao: AZUL,     fase: 2 },
  { nome: "amazon-2",     dono: "amazon",   x: 13, y: 11, w: 4, h: 4, faccao: AZUL,     fase: 2 },
  { nome: "fica-frio-2",  dono: "ficaFrio", x: 17, y: 15, w: 3, h: 2, faccao: VERDE,    fase: 2 },
  { nome: "embalar-2",    dono: "embalar",  x: 8,  y: 19, w: 2, h: 1, faccao: VERMELHA, fase: 2 },
  { nome: "jogador-2",    dono: 2,          x: 11, y: 8,  w: 2, h: 2, faccao: VERMELHA, fase: 2 },
  { nome: "jogador-3",    dono: 3,          x: 5,  y: 10, w: 1, h: 1, faccao: AZUL,     fase: 2 },
  { nome: "jogador-4",    dono: 4,          x: 4,  y: 16, w: 2, h: 3, faccao: VERDE,    fase: 2 },
];

// Multiplicadores definidos pelo operador entre as fases (basis points: 10000 = 1x).
// Centro (zona 12) a 2,5x e o anel em volta a 1,5x.
const MULTIPLICADORES = {
  zonas: [12, 6, 7, 8, 11, 13, 16, 17, 18],
  valores: [25000, 15000, 15000, 15000, 15000, 15000, 15000, 15000, 15000],
};

// Conquistas em ordem: [lote, nova faccao, conta do atacante].
// As tres primeiras sao uma sequencia no lote do centro (o preco sobe 1,2x a cada uma).
// No fim, a Azul fica com pouco mais de 50% do mapa: o imposto ja aparece na demo.
const CONQUISTAS = [
  ["embalar",     VERMELHA, 2],
  ["embalar",     VERDE,    3],
  ["embalar",     AZUL,     4],
  ["google",      AZUL,     2],
  ["coca-cola-2", VERDE,    4],
  ["jogador-2",   AZUL,     3],
  ["nubank",      VERMELHA, 2],
  ["ifood",       VERDE,    4],
  ["spotify-2",   AZUL,     3],
  ["fica-frio-2", AZUL,     6],
  ["jogador-4",   VERMELHA, 2],
  ["embalar-2",   AZUL,     4],
];

// Venda real no mercado: o jogador #3 compra um lote de empresa e troca a arte.
const VENDA = { lote: "spotify", preco: "0.15", comprador: 3 };

// Lotes que terminam a venda (um deles de jogador).
const A_VENDA = [
  { lote: "amazon",    preco: "0.5" },
  { lote: "nubank-2",  preco: "0.3" },
  { lote: "jogador-2", preco: "0.1" },
];

// Lotes que recebem cliques (uma vez por celula) quando o backend esta no ar.
const LOTES_CLICADOS = ["embalar", "google", "amazon-2", "nubank-2"];

function idDoLote(nome) {
  const i = LOTES.findIndex((l) => l.nome === nome);
  if (i < 0) throw new Error(`lote desconhecido no roteiro: ${nome}`);
  return i + 1;
}

function contaDoDono(lote) {
  return typeof lote.dono === "number" ? lote.dono : EMPRESAS[lote.dono].conta;
}

function arteDoLote(lote) {
  if (typeof lote.dono === "number") return { imagem: imagemJogador(lote.dono), link: LINK_JOGADOR };
  return EMPRESAS[lote.dono];
}

// Celulas (indice y * 20 + x) dos lotes clicados, na mesma conta do contrato e do backend
function celulasClicadas() {
  const celulas = [];
  for (const nome of LOTES_CLICADOS) {
    const l = LOTES[idDoLote(nome) - 1];
    for (let dy = 0; dy < l.h; dy++) {
      for (let dx = 0; dx < l.w; dx++) celulas.push((l.y + dy) * 20 + (l.x + dx));
    }
  }
  return celulas;
}

// Executa o roteiro inteiro. `contas` sao os signers do no (getSigners), na ordem #0, #1, ...
async function popularMundo(jogo, contas, log = () => {}) {
  const { parseEther } = require("hardhat").ethers;
  const enviar = async (promessa) => (await promessa).wait();

  if ((await jogo.nextTokenId()) !== 1n) {
    throw new Error("o contrato ja tem lotes: reinicie o no (npm run node) e rode npm run deploy:local antes do seed");
  }

  // 1. O dono passa o papel de operador para a conta #1
  await enviar(jogo.connect(contas[0]).definirOperador(contas[OPERADOR].address));
  log(`operador: conta #${OPERADOR}`);

  const mintar = async (lote) => {
    const [, total] = await jogo.precoMint(lote.x, lote.y, lote.w, lote.h, lote.faccao);
    const { imagem, link } = arteDoLote(lote);
    const conta = contas[contaDoDono(lote)];
    await enviar(jogo.connect(conta).mintarLote(lote.x, lote.y, lote.w, lote.h, lote.faccao, imagem, link, { value: total }));
  };

  // 2. Fase 1 com as zonas em 1x
  for (const lote of LOTES.filter((l) => l.fase === 1)) await mintar(lote);

  // 3. O operador encarece o centro; a fase 2 ja paga os precos novos
  await enviar(jogo.connect(contas[OPERADOR]).setMultiplicadores(MULTIPLICADORES.zonas, MULTIPLICADORES.valores));
  log("multiplicadores: centro 2,5x e anel 1,5x");
  for (const lote of LOTES.filter((l) => l.fase === 2)) await mintar(lote);
  log(`${LOTES.length} lotes mintados`);

  // 4. Venda real: o comprador paga, recebe o NFT e troca a arte
  {
    const id = idDoLote(VENDA.lote);
    const vendedor = contas[contaDoDono(LOTES[id - 1])];
    const comprador = contas[VENDA.comprador];
    await enviar(jogo.connect(vendedor).listarLoteParaVenda(id, parseEther(VENDA.preco)));
    await enviar(jogo.connect(comprador).comprarLoteNFT(id, { value: parseEther(VENDA.preco) }));
    await enviar(jogo.connect(comprador).atualizarArte(id, imagemJogador(VENDA.comprador), LINK_JOGADOR));
    log(`venda: lote #${id} (${VENDA.lote}) para a conta #${VENDA.comprador}`);
  }

  // 5. Conquistas
  for (const [nome, faccao, atacante] of CONQUISTAS) {
    const id = idDoLote(nome);
    const [, total] = await jogo.precoConquista(id, faccao);
    await enviar(jogo.connect(contas[atacante]).conquistarBandeira(id, faccao, { value: total }));
  }
  log(`${CONQUISTAS.length} conquistas`);

  // 6. Lotes que terminam a venda (quem lista e o dono atual do NFT)
  for (const { lote, preco } of A_VENDA) {
    const id = idDoLote(lote);
    const dono = await jogo.ownerOf(id);
    const conta = contas.find((c) => c.address === dono);
    await enviar(jogo.connect(conta).listarLoteParaVenda(id, parseEther(preco)));
  }
  log(`${A_VENDA.length} lotes a venda`);
}

module.exports = {
  VERMELHA,
  AZUL,
  VERDE,
  NOMES_FACCAO,
  OPERADOR,
  JOGADORES,
  LOTES,
  CONQUISTAS,
  A_VENDA,
  idDoLote,
  celulasClicadas,
  popularMundo,
};
