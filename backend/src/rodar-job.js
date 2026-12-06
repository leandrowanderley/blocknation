// npm run job: roda o job dos multiplicadores uma vez e sai.
const { carregarConfig } = require("./config");
const { abrirBanco } = require("./banco");
const { conectarContrato } = require("./contrato");
const { rodarJob } = require("./job");

async function main() {
  const config = carregarConfig({ avisarSal: false });
  const banco = abrirBanco(config.banco);
  try {
    const conectar = () =>
      conectarContrato({ rpcUrl: config.rpcUrl, endereco: config.enderecoContrato(), chavePrivada: config.chavePrivada });
    const resultado = await rodarJob({ banco, conectar });
    const comoX = (v) => `${(v / 10000).toFixed(1)}x`;
    if (resultado.enviado) {
      console.log(`job: ${resultado.zonas.length} zona(s) atualizada(s) no contrato`);
      resultado.zonas.forEach((z, i) => console.log(`  zona ${String(z).padStart(2)} -> ${comoX(resultado.valores[i])}`));
      console.log(`  tx ${resultado.txHash} (bloco ${resultado.bloco})`);
    } else {
      console.log(`job: nada enviado (${resultado.motivo})`);
    }
  } finally {
    banco.fechar();
  }
}

main().catch((erro) => {
  console.error(`job falhou: ${erro.shortMessage ?? erro.message}`);
  process.exitCode = 1;
});
