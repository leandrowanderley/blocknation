// SQLite com better-sqlite3 (sincrono: cada consulta roda inteira antes da proxima,
// entao "conferir o limite e gravar" nao tem corrida entre dois cliques).
// As tabelas sao criadas na primeira execucao. Datas em milissegundos (Date.now()).
const fs = require("fs");
const path = require("path");
const Database = require("better-sqlite3");
const { TOTAL_CELULAS } = require("./calor");

const UMA_HORA = 60 * 60 * 1000;
const UM_DIA = 24 * UMA_HORA;

function abrirBanco(arquivo) {
  if (arquivo !== ":memory:") fs.mkdirSync(path.dirname(arquivo), { recursive: true });
  const db = new Database(arquivo);
  db.pragma("journal_mode = WAL");
  db.exec(`
    CREATE TABLE IF NOT EXISTS cliques (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      celula     INTEGER NOT NULL CHECK (celula BETWEEN 0 AND 399),
      visitante  TEXT    NOT NULL,
      criado_em  INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_cliques_limite ON cliques (visitante, celula, criado_em);
    CREATE INDEX IF NOT EXISTS idx_cliques_data   ON cliques (criado_em);

    CREATE TABLE IF NOT EXISTS envios_multiplicador (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      zonas      TEXT    NOT NULL,
      valores    TEXT    NOT NULL,
      tx_hash    TEXT    NOT NULL,
      criado_em  INTEGER NOT NULL
    );
  `);

  const recente = db.prepare(
    "SELECT 1 FROM cliques WHERE visitante = ? AND celula = ? AND criado_em > ? LIMIT 1"
  );
  const inserir = db.prepare("INSERT INTO cliques (celula, visitante, criado_em) VALUES (?, ?, ?)");
  const porCelula = db.prepare(
    "SELECT celula, COUNT(*) AS n FROM cliques WHERE criado_em > ? GROUP BY celula"
  );
  const inserirEnvio = db.prepare(
    "INSERT INTO envios_multiplicador (zonas, valores, tx_hash, criado_em) VALUES (?, ?, ?, ?)"
  );
  const ultimo = db.prepare("SELECT * FROM envios_multiplicador ORDER BY id DESC LIMIT 1");

  return {
    db,

    // Conta o clique se o mesmo visitante nao clicou nessa celula na ultima hora.
    registrarClique(celula, visitante, agora = Date.now()) {
      if (recente.get(visitante, celula, agora - UMA_HORA)) return false;
      inserir.run(celula, visitante, agora);
      return true;
    },

    // Cliques por celula nos ultimos `dias` dias, como array de 400 posicoes.
    cliquesPorCelula(dias, agora = Date.now()) {
      const cliques = new Array(TOTAL_CELULAS).fill(0);
      for (const { celula, n } of porCelula.all(agora - dias * UM_DIA)) cliques[celula] = n;
      return cliques;
    },

    registrarEnvio(zonas, valores, txHash, agora = Date.now()) {
      inserirEnvio.run(JSON.stringify(zonas), JSON.stringify(valores), txHash, agora);
    },

    ultimoEnvio() {
      const linha = ultimo.get();
      if (!linha) return null;
      return {
        zonas: JSON.parse(linha.zonas),
        valores: JSON.parse(linha.valores),
        txHash: linha.tx_hash,
        criadoEm: new Date(linha.criado_em).toISOString(),
      };
    },

    fechar() {
      db.close();
    },
  };
}

module.exports = { abrirBanco, UMA_HORA, UM_DIA };
