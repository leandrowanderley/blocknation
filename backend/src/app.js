// API de cliques (ARQUITETURA §5.3). criarApp recebe as dependencias prontas (banco, sal,
// relogio), para os testes trocarem por versoes em memoria.
const crypto = require("crypto");
const express = require("express");
const cors = require("cors");
const { TOTAL_CELULAS, JANELA_DIAS, calcularMapa } = require("./calor");
const { JobOcupado } = require("./job");

// O IP puro nunca e gravado: so o hash dele com um sal secreto.
function hashVisitante(ip, sal) {
  return crypto.createHash("sha256").update(`${ip}${sal}`).digest("hex");
}

function celulaValida(celula) {
  return Number.isInteger(celula) && celula >= 0 && celula < TOTAL_CELULAS;
}

// Compara o token sem vazar, pelo tempo de resposta, quantos caracteres acertou.
function tokenConfere(recebido, esperado) {
  const a = crypto.createHash("sha256").update(String(recebido)).digest();
  const b = crypto.createHash("sha256").update(String(esperado)).digest();
  return crypto.timingSafeEqual(a, b);
}

// `job` (opcional) e a funcao de criarJob em job.js; `jobToken` protege o POST /api/job/rodar.
function criarApp({ banco, sal, origens = [], agora = () => Date.now(), job = null, jobToken = null }) {
  if (!sal) throw new Error("criarApp precisa de um sal");
  const app = express();
  app.disable("x-powered-by");
  // Sem "trust proxy": o IP e o da conexao. Um cabecalho X-Forwarded-For enviado pelo
  // proprio visitante nao muda quem ele e (senao bastaria trocar o cabecalho para burlar o limite).
  app.use(cors({ origin: origens }));
  app.use(express.json({ limit: "1kb" }));

  app.get("/api/saude", (req, res) => {
    res.json({ ok: true });
  });

  app.post("/api/cliques", (req, res) => {
    const celula = req.body?.celula;
    if (!celulaValida(celula)) {
      return res.status(400).json({ erro: `celula deve ser um inteiro de 0 a ${TOTAL_CELULAS - 1}` });
    }
    const visitante = hashVisitante(req.ip, sal);
    const contado = banco.registrarClique(celula, visitante, agora());
    if (contado) return res.status(201).json({ contado: true });
    res.json({ contado: false, motivo: "limite de 1 clique por hora nesta celula" });
  });

  app.get("/api/heatmap", (req, res) => {
    const momento = agora();
    const cliques = banco.cliquesPorCelula(JANELA_DIAS, momento);
    const { calor, calorZonas, multiplicadores } = calcularMapa(cliques);
    const envio = banco.ultimoEnvio();
    res.json({
      janelaDias: JANELA_DIAS,
      totalCliques: cliques.reduce((a, b) => a + b, 0),
      cliques,                                 // 400 posicoes (celula = y * 20 + x)
      calor,                                   // 400 posicoes, depois do espalhamento
      calorZonas,                              // 25 posicoes (zona = (y/4) * 5 + x/4)
      multiplicadoresSugeridos: multiplicadores, // 25 posicoes, basis points (10000 = 1,0x)
      ultimoCalculo: envio ? envio.criadoEm : null, // ultimo envio do job ao contrato
      geradoEm: new Date(momento).toISOString(),
    });
  });

  // Roda o job na hora, para a demonstracao. So com "Authorization: Bearer <JOB_TOKEN>".
  app.post("/api/job/rodar", async (req, res) => {
    if (!job || !jobToken) {
      return res.status(503).json({ erro: "job desabilitado: defina JOB_TOKEN em backend/.env" });
    }
    const [tipo, token] = (req.get("authorization") || "").split(" ");
    if (tipo !== "Bearer" || !token || !tokenConfere(token, jobToken)) {
      return res.status(401).json({ erro: "token invalido" });
    }
    try {
      res.json(await job());
    } catch (erro) {
      if (erro instanceof JobOcupado) return res.status(409).json({ erro: erro.message });
      res.status(502).json({ erro: erro.shortMessage ?? erro.message });
    }
  });

  app.use((req, res) => {
    res.status(404).json({ erro: "rota nao encontrada" });
  });

  // JSON malformado ou corpo grande demais viram 400; o resto, 500 sem detalhes internos.
  // (o Express reconhece o tratador de erro pelos 4 parametros)
  // eslint-disable-next-line no-unused-vars
  app.use((erro, req, res, next) => {
    if (erro.type === "entity.parse.failed" || erro.type === "entity.too.large") {
      return res.status(400).json({ erro: "corpo invalido: envie JSON como { \"celula\": 0 }" });
    }
    console.error(erro);
    res.status(500).json({ erro: "erro interno" });
  });

  return app;
}

module.exports = { criarApp, hashVisitante, celulaValida };
