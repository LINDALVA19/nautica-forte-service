const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');
const { dbPath } = require('./config');

fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS usuarios (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  telefone TEXT,
  cpf TEXT,
  senha_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('cliente','mecanico','admin')),
  ativo INTEGER NOT NULL DEFAULT 1,
  criado_em TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);

CREATE TABLE IF NOT EXISTS embarcacoes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  cliente_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  nome TEXT NOT NULL,
  tipo TEXT NOT NULL,
  modelo TEXT,
  ano INTEGER,
  motorizacao TEXT,
  localizacao TEXT,
  criado_em TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);

CREATE TABLE IF NOT EXISTS chamados (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  codigo TEXT UNIQUE,
  cliente_id INTEGER NOT NULL REFERENCES usuarios(id),
  mecanico_id INTEGER REFERENCES usuarios(id),
  emb_nome TEXT NOT NULL,
  emb_tipo TEXT NOT NULL,
  emb_modelo TEXT,
  emb_ano INTEGER,
  emb_motorizacao TEXT,
  marina TEXT NOT NULL,
  vaga TEXT,
  cidade TEXT NOT NULL,
  estado TEXT NOT NULL,
  servico_tipo TEXT NOT NULL CHECK (servico_tipo IN ('preventiva','corretiva','socorro')),
  descricao TEXT NOT NULL,
  data_preferida TEXT,
  periodo_preferido TEXT CHECK (periodo_preferido IN ('manha','tarde')),
  status TEXT NOT NULL DEFAULT 'Pendente' CHECK (status IN ('Pendente','Em atendimento','Concluído')),
  criado_em TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  atualizado_em TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);

CREATE TABLE IF NOT EXISTS midias (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  chamado_id INTEGER NOT NULL REFERENCES chamados(id) ON DELETE CASCADE,
  arquivo TEXT NOT NULL,
  nome_original TEXT,
  mime TEXT NOT NULL,
  tamanho INTEGER NOT NULL,
  criado_em TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);

CREATE TABLE IF NOT EXISTS historico_status (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  chamado_id INTEGER NOT NULL REFERENCES chamados(id) ON DELETE CASCADE,
  de_status TEXT,
  para_status TEXT NOT NULL,
  usuario_id INTEGER REFERENCES usuarios(id),
  criado_em TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);

CREATE TABLE IF NOT EXISTS notificacoes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  chamado_id INTEGER REFERENCES chamados(id) ON DELETE CASCADE,
  titulo TEXT NOT NULL,
  mensagem TEXT NOT NULL,
  lida INTEGER NOT NULL DEFAULT 0,
  criado_em TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);

CREATE INDEX IF NOT EXISTS idx_chamados_cliente ON chamados(cliente_id);
CREATE INDEX IF NOT EXISTS idx_chamados_mecanico ON chamados(mecanico_id);
CREATE INDEX IF NOT EXISTS idx_midias_chamado ON midias(chamado_id);
CREATE INDEX IF NOT EXISTS idx_notif_usuario ON notificacoes(usuario_id);
`);

module.exports = db;
