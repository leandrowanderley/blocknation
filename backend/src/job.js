// Job dos multiplicadores (ARQUITETURA §5.4): cliques dos ultimos 30 dias -> calor ->
// multiplicador sugerido por zona -> envia ao contrato so as zonas que mudaram.
const { JANELA_DIAS, calcularMapa } = require("./calor");

class JobOcupado extends Error {
  constructor() {
    super("o job ja esta rodando; tente de novo em instantes");
  }
}

// `conectar` devolve { contrato } ja com o operador assinando (ver contrato.js).
// Recebido pronto para os testes trocarem por um contrato falso.
async function rodarJob({ banco, conectar, agora = () => Date.now() }) {
  const momento = agora();
  const cliques = banco.cliquesPorCelula(JANELA_DIAS, momento);
  const totalCliques = cliques.reduce((a, b) => a + b, 0);
  const { multiplicadores: sugeridos } = calcularMapa(cliques);

  // Sem nenhum clique na janela nao ha informacao: os precos ficam como estao
  // (senao um backend recem-instalado zeraria os multiplicadores que ja estao no contrato).
  if (totalCliques === 0) {
    return { enviado: false, motivo: "sem cliques nos ultimos 30 dias; os precos ficam como estao", sugeridos };
  }

  const { contrato } = await conectar();
  const atuais = (await contrato.getMultiplicadores()).map(Number);

  const zonas = [];
  const valores = [];
  sugeridos.forEach((valor, zona) => {
    if (valor !== atuais[zona]) {
      zonas.push(zona);
      valores.push(valor);
    }
  });

  if (zonas.length === 0) {
    return { enviado: false, motivo: "nenhuma zona mudou; nada a enviar", sugeridos };
  }

  const tx = await contrato.setMultiplicadores(zonas, valores);
  const recibo = await tx.wait();
  banco.registrarEnvio(zonas, valores, tx.hash, agora());
  return { enviado: true, zonas, valores, txHash: tx.hash, bloco: recibo?.blockNumber ?? null, sugeridos };
}

// Uma execucao por vez: o agendamento diario e o botao da demo nao rodam juntos
// (duas transacoes ao mesmo tempo com o mesmo operador brigariam pelo nonce).
function criarJob(dependencias) {
  let rodando = false;
  return async function executar() {
    if (rodando) throw new JobOcupado();
    rodando = true;
    try {
      return await rodarJob(dependencias);
    } finally {
      rodando = false;
    }
  };
}

module.exports = { rodarJob, criarJob, JobOcupado };
