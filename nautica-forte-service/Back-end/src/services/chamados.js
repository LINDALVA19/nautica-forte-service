const db = require('../db');

const STATUS = ['Pendente', 'Em atendimento', 'Concluído'];
const PROXIMO = { Pendente: 'Em atendimento', 'Em atendimento': 'Concluído' };

const BASE = `
SELECT c.*, u.nome AS cliente_nome, u.telefone AS cliente_telefone, u.email AS cliente_email,
       m.nome AS mecanico_nome
FROM chamados c
JOIN usuarios u ON u.id = c.cliente_id
LEFT JOIN usuarios m ON m.id = c.mecanico_id`;

function obter(id) {
  return db.prepare(`${BASE} WHERE c.id = ?`).get(id);
}

function listar(user, { status } = {}) {
  const where = [];
  const params = [];
  if (user.role === 'cliente') { where.push('c.cliente_id = ?'); params.push(user.id); }
  if (user.role === 'mecanico') { where.push('c.mecanico_id = ?'); params.push(user.id); }
  if (status) { where.push('c.status = ?'); params.push(status); }
  const sql = `${BASE} ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY c.id DESC`;
  return db.prepare(sql).all(...params);
}

// Controle de acesso por perfil (RBAC + privilégio mínimo)
function podeVer(user, c) {
  if (user.role === 'admin') return true;
  if (user.role === 'cliente') return c.cliente_id === user.id;
  if (user.role === 'mecanico') return c.mecanico_id === user.id;
  return false;
}

function midiasDe(chamadoId) {
  return db
    .prepare('SELECT id, nome_original, mime, tamanho, criado_em FROM midias WHERE chamado_id = ? ORDER BY id')
    .all(chamadoId);
}

function historicoDe(chamadoId) {
  return db
    .prepare('SELECT de_status AS de, para_status AS para, usuario_id AS usuarioId, criado_em AS em FROM historico_status WHERE chamado_id = ? ORDER BY id')
    .all(chamadoId);
}

function serializar(c, { detalhes = true } = {}) {
  const out = {
    id: c.id,
    codigo: c.codigo,
    status: c.status,
    cliente: { id: c.cliente_id, nome: c.cliente_nome, telefone: c.cliente_telefone, email: c.cliente_email },
    mecanico: c.mecanico_id ? { id: c.mecanico_id, nome: c.mecanico_nome } : null,
    embarcacao: { nome: c.emb_nome, tipo: c.emb_tipo, modelo: c.emb_modelo, ano: c.emb_ano, motorizacao: c.emb_motorizacao },
    localizacao: { marina: c.marina, vaga: c.vaga, cidade: c.cidade, estado: c.estado },
    servico: { tipo: c.servico_tipo, descricao: c.descricao, dataPreferida: c.data_preferida, periodoPreferido: c.periodo_preferido },
    criadoEm: c.criado_em,
    atualizadoEm: c.atualizado_em,
  };
  if (detalhes) {
    out.midias = midiasDe(c.id).map((m) => ({
      id: m.id,
      nome: m.nome_original,
      mime: m.mime,
      tamanho: m.tamanho,
      url: `/api/chamados/${c.id}/midias/${m.id}`,
    }));
    out.historico = historicoDe(c.id);
  }
  return out;
}

module.exports = { STATUS, PROXIMO, obter, listar, podeVer, serializar, midiasDe };
