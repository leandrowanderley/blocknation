// Calculo do mapa de calor e dos multiplicadores sugeridos (REGRAS_DE_NEGOCIO §10).
// Funcoes puras: recebem numeros e devolvem numeros. Sem banco e sem servidor, para
// serem testadas sozinhas e reaproveitadas pelo job (J-02).
//
// Mesma numeracao do contrato:
//   celula = y * 20 + x          (0 a 399)
//   zona   = (y / 4) * 5 + x / 4 (0 a 24, divisao inteira)
//   multiplicador em basis points: 10000 = 1,0x ... 30000 = 3,0x

const GRID = 20;
const ZONA_LADO = 4;
const ZONAS_POR_LADO = GRID / ZONA_LADO; // 5
const TOTAL_CELULAS = GRID * GRID;       // 400
const TOTAL_ZONAS = ZONAS_POR_LADO ** 2; // 25
const RAIO = 3;
const JANELA_DIAS = 30;
const MULT_MIN = 10000;
const MULT_PASSO = 1000;
const PASSOS = 20; // de 1,0x a 3,0x em passos de 0,1x

function zonaDaCelula(celula) {
  const x = celula % GRID;
  const y = Math.floor(celula / GRID);
  return Math.floor(y / ZONA_LADO) * ZONAS_POR_LADO + Math.floor(x / ZONA_LADO);
}

// Peso pela distancia de Chebyshev (o maior dos dois deslocamentos):
// d = 0 -> 1, d = 1 -> 0,75, d = 2 -> 0,5, d = 3 -> 0,25.
function peso(d) {
  return 1 - d / 4;
}

// Espalha os cliques de cada celula pelas vizinhas num raio de 3, sem sair do mapa.
function espalharCalor(cliques) {
  if (cliques.length !== TOTAL_CELULAS) throw new Error(`esperava ${TOTAL_CELULAS} celulas`);
  const calor = new Array(TOTAL_CELULAS).fill(0);
  for (let origem = 0; origem < TOTAL_CELULAS; origem++) {
    const n = cliques[origem];
    if (!n) continue;
    const ox = origem % GRID;
    const oy = Math.floor(origem / GRID);
    for (let y = Math.max(0, oy - RAIO); y <= Math.min(GRID - 1, oy + RAIO); y++) {
      for (let x = Math.max(0, ox - RAIO); x <= Math.min(GRID - 1, ox + RAIO); x++) {
        const d = Math.max(Math.abs(x - ox), Math.abs(y - oy));
        calor[y * GRID + x] += n * peso(d);
      }
    }
  }
  return calor;
}

function somarPorZona(calor) {
  const zonas = new Array(TOTAL_ZONAS).fill(0);
  calor.forEach((valor, celula) => {
    zonas[zonaDaCelula(celula)] += valor;
  });
  return zonas;
}

// A zona mais fria fica em 1,0x e a mais quente em 3,0x; as outras, na proporcao,
// arredondadas para o passo de 0,1x. Se todas as zonas tem o mesmo calor (inclusive
// sem nenhum clique), todas ficam em 1,0x.
function normalizarMultiplicadores(calorZonas) {
  const min = Math.min(...calorZonas);
  const max = Math.max(...calorZonas);
  if (max === min) return calorZonas.map(() => MULT_MIN);
  return calorZonas.map((z) => MULT_MIN + Math.round(((z - min) / (max - min)) * PASSOS) * MULT_PASSO);
}

function calcularMapa(cliques) {
  const calor = espalharCalor(cliques);
  const calorZonas = somarPorZona(calor);
  return { calor, calorZonas, multiplicadores: normalizarMultiplicadores(calorZonas) };
}

module.exports = {
  GRID,
  TOTAL_CELULAS,
  TOTAL_ZONAS,
  RAIO,
  JANELA_DIAS,
  zonaDaCelula,
  peso,
  espalharCalor,
  somarPorZona,
  normalizarMultiplicadores,
  calcularMapa,
};
