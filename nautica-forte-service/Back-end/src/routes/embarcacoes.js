const router = require('express').Router();
const { z } = require('zod');
const db = require('../db');
const validate = require('../middleware/validate');
const { auth, requireRole } = require('../middleware/auth');

router.use(auth, requireRole('cliente'));

const schema = z.object({
  nome: z.string().trim().min(1),
  tipo: z.enum(['Lancha', 'Veleiro', 'Jet Ski', 'Iate', 'Outro']),
  modelo: z.string().trim().optional(),
  ano: z.coerce.number().int().min(1900).max(2100).optional(),
  motorizacao: z.string().trim().optional(),
  localizacao: z.string().trim().optional(),
});

router.get('/', (req, res) => {
  res.json(db.prepare('SELECT * FROM embarcacoes WHERE cliente_id = ? ORDER BY id DESC').all(req.user.id));
});

router.post('/', validate(schema), (req, res) => {
  const b = req.body;
  const info = db
    .prepare('INSERT INTO embarcacoes (cliente_id, nome, tipo, modelo, ano, motorizacao, localizacao) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(req.user.id, b.nome, b.tipo, b.modelo ?? null, b.ano ?? null, b.motorizacao ?? null, b.localizacao ?? null);
  res.status(201).json(db.prepare('SELECT * FROM embarcacoes WHERE id = ?').get(info.lastInsertRowid));
});

router.put('/:id', validate(schema), (req, res) => {
  const b = req.body;
  const r = db
    .prepare('UPDATE embarcacoes SET nome=?, tipo=?, modelo=?, ano=?, motorizacao=?, localizacao=? WHERE id=? AND cliente_id=?')
    .run(b.nome, b.tipo, b.modelo ?? null, b.ano ?? null, b.motorizacao ?? null, b.localizacao ?? null, Number(req.params.id), req.user.id);
  if (!r.changes) return res.status(404).json({ erro: 'Embarcação não encontrada' });
  res.json(db.prepare('SELECT * FROM embarcacoes WHERE id = ?').get(Number(req.params.id)));
});

module.exports = router;
