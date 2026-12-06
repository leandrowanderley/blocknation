// Calculo do calor sem servidor e sem banco.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
  zonaDaCelula,
  espalharCalor,
  somarPorZona,
  normalizarMultiplicadores,
  calcularMapa,
} = require("../src/calor");

const vazio = () => new Array(400).fill(0);
const celula = (x, y) => y * 20 + x;

test("zona usa a mesma conta do contrato: (y/4)*5 + x/4", () => {
  assert.equal(zonaDaCelula(celula(0, 0)), 0);
  assert.equal(zonaDaCelula(celula(3, 3)), 0);
  assert.equal(zonaDaCelula(celula(4, 0)), 1);
  assert.equal(zonaDaCelula(celula(9, 9)), 12); // centro
  assert.equal(zonaDaCelula(celula(19, 19)), 24);
});

test("espalhamento: peso 1 - d/4 pela distancia de Chebyshev, ate o raio 3", () => {
  const cliques = vazio();
  cliques[celula(10, 10)] = 4;
  const calor = espalharCalor(cliques);
  assert.equal(calor[celula(10, 10)], 4);    // d = 0: peso 1
  assert.equal(calor[celula(11, 10)], 3);    // d = 1: 0,75
  assert.equal(calor[celula(11, 11)], 3);    // diagonal tambem e d = 1 (Chebyshev)
  assert.equal(calor[celula(12, 9)], 2);     // d = 2: 0,5
  assert.equal(calor[celula(7, 13)], 1);     // d = 3: 0,25
  assert.equal(calor[celula(14, 10)], 0);    // d = 4: fora do raio
  assert.equal(calor[celula(10, 6)], 0);
  // soma: 4*(1 + 8*0,75 + 16*0,5 + 24*0,25) = 4*21 = 84
  assert.equal(calor.reduce((a, b) => a + b, 0), 84);
});

test("espalhamento no canto nao sai do mapa nem da a volta", () => {
  const cliques = vazio();
  cliques[celula(0, 0)] = 1;
  const calor = espalharCalor(cliques);
  assert.equal(calor[celula(3, 3)], 0.25);
  assert.equal(calor[celula(19, 0)], 0);  // nada aparece do outro lado
  assert.equal(calor[celula(0, 19)], 0);
  // so o quadrado 4x4 do canto: 1 + 3*0,75 + 5*0,5 + 7*0,25 = 7,5
  assert.equal(calor.reduce((a, b) => a + b, 0), 7.5);
});

test("cliques de varias celulas se somam", () => {
  const cliques = vazio();
  cliques[celula(5, 5)] = 1;
  cliques[celula(6, 5)] = 2;
  const calor = espalharCalor(cliques);
  assert.equal(calor[celula(5, 5)], 1 + 2 * 0.75);
  assert.equal(calor[celula(6, 5)], 2 + 1 * 0.75);
});

test("somarPorZona soma as 16 celulas de cada zona", () => {
  const calor = vazio().fill(1);
  const zonas = somarPorZona(calor);
  assert.equal(zonas.length, 25);
  assert.ok(zonas.every((z) => z === 16));
});

test("normalizacao: zona mais fria 1,0x, mais quente 3,0x, meio na proporcao com passo 0,1x", () => {
  const zonas = new Array(25).fill(0);
  zonas[12] = 100;
  zonas[0] = 50;   // metade -> 2,0x
  zonas[1] = 33;   // 0,33 * 20 = 6,6 passos -> 7 -> 1,7x
  zonas[2] = 2;    // 0,4 passo -> 0 -> 1,0x
  const m = normalizarMultiplicadores(zonas);
  assert.equal(m[12], 30000);
  assert.equal(m[0], 20000);
  assert.equal(m[1], 17000);
  assert.equal(m[2], 10000);
  assert.equal(m[24], 10000);
  assert.ok(m.every((v) => v >= 10000 && v <= 30000 && v % 1000 === 0)); // o contrato aceitaria todos
});

test("normalizacao: zonas todas iguais (inclusive sem cliques) ficam todas em 1,0x", () => {
  assert.deepEqual(normalizarMultiplicadores(new Array(25).fill(0)), new Array(25).fill(10000));
  assert.deepEqual(normalizarMultiplicadores(new Array(25).fill(7.5)), new Array(25).fill(10000));
});

test("normalizacao: a mais fria fica em 1,0x mesmo sem ser zero", () => {
  const zonas = new Array(25).fill(10);
  zonas[5] = 30;
  const m = normalizarMultiplicadores(zonas);
  assert.equal(m[5], 30000);
  assert.equal(m[0], 10000);
});

test("calcularMapa: cliques concentrados no centro deixam a zona 12 em 3,0x", () => {
  const cliques = vazio();
  for (let y = 8; y < 12; y++) for (let x = 8; x < 12; x++) cliques[celula(x, y)] = 1;
  const { multiplicadores, calorZonas } = calcularMapa(cliques);
  assert.equal(multiplicadores[12], 30000);
  assert.equal(Math.max(...calorZonas), calorZonas[12]);
  assert.equal(multiplicadores[0], 10000); // canto longe do centro fica frio
});

test("espalharCalor recusa um mapa que nao tem 400 celulas", () => {
  assert.throws(() => espalharCalor([1, 2, 3]));
});
