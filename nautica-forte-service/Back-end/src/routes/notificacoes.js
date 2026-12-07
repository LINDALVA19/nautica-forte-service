const router = require('express').Router();
const db = require('../db');
const { auth } = require('../middleware/auth');

router.use(auth);

router.get('/', (req, res) => {
  res.json(
    db
      .prepare(
        'SELECT id, chamado_id AS chamadoId, titulo, mensagem, lida, criado_em AS criadoEm FROM notificacoes WHERE usuario_id = ? ORDER BY id DESC LIMIT 50'
      )
      .all(req.user.id)
  );
});

router.patch('/:id/lida', (req, res) => {
  const r = db.prepare('UPDATE notificacoes SET lida = 1 WHERE id = ? AND usuario_id = ?').run(Number(req.params.id), req.user.id);
  if (!r.changes) return res.status(404).json({ erro: 'Notificação não encontrada' });
  res.json({ ok: true });
});

module.exports = router;
