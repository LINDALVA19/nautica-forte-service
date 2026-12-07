const db = require('./db');

function notificar(usuarioId, titulo, mensagem, chamadoId = null) {
  db.prepare(
    'INSERT INTO notificacoes (usuario_id, chamado_id, titulo, mensagem) VALUES (?, ?, ?, ?)'
  ).run(usuarioId, chamadoId, titulo, mensagem);
}

function notificarAdmins(titulo, mensagem, chamadoId = null) {
  const admins = db.prepare("SELECT id FROM usuarios WHERE role = 'admin' AND ativo = 1").all();
  for (const a of admins) notificar(a.id, titulo, mensagem, chamadoId);
}

module.exports = { notificar, notificarAdmins };
