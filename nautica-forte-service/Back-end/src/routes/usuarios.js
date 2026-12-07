const router = require('express').Router();
const bcrypt = require('bcryptjs');
const { z } = require('zod');
const db = require('../db');
const validate = require('../middleware/validate');
const { auth, requireRole } = require('../middleware/auth');

router.use(auth, requireRole('admin'));

const COLS = 'id, nome, email, telefone, role, ativo, criado_em AS criadoEm';

router.get('/', (req, res) => {
  const role = ['cliente', 'mecanico', 'admin'].includes(req.query.role) ? req.query.role : null;
  const rows = role
    ? db.prepare(`SELECT ${COLS} FROM usuarios WHERE role = ? ORDER BY nome`).all(role)
    : db.prepare(`SELECT ${COLS} FROM usuarios ORDER BY nome`).all();
  res.json(rows);
});

const criarSchema = z.object({
  nome: z.string().trim().min(2),
  email: z.string().trim().toLowerCase().email(),
  senha: z.string().min(8),
  telefone: z.string().trim().optional(),
  role: z.enum(['cliente', 'mecanico', 'admin']),
});

router.post('/', validate(criarSchema), async (req, res) => {
  const { nome, email, senha, telefone, role } = req.body;
  if (db.prepare('SELECT 1 FROM usuarios WHERE email = ?').get(email)) {
    return res.status(409).json({ erro: 'E-mail já cadastrado' });
  }
  const hash = await bcrypt.hash(senha, 10);
  const info = db
    .prepare('INSERT INTO usuarios (nome, email, telefone, senha_hash, role) VALUES (?, ?, ?, ?, ?)')
    .run(nome, email, telefone ?? null, hash, role);
  res.status(201).json(db.prepare(`SELECT ${COLS} FROM usuarios WHERE id = ?`).get(info.lastInsertRowid));
});

const editarSchema = z.object({
  role: z.enum(['cliente', 'mecanico', 'admin']).optional(),
  ativo: z.boolean().optional(),
});

router.patch('/:id', validate(editarSchema), (req, res) => {
  const id = Number(req.params.id);
  const u = db.prepare('SELECT * FROM usuarios WHERE id = ?').get(id);
  if (!u) return res.status(404).json({ erro: 'Usuário não encontrado' });
  if (id === req.user.id) return res.status(409).json({ erro: 'Você não pode alterar o próprio perfil/status' });
  const role = req.body.role ?? u.role;
  const ativo = req.body.ativo === undefined ? u.ativo : req.body.ativo ? 1 : 0;
  db.prepare('UPDATE usuarios SET role = ?, ativo = ? WHERE id = ?').run(role, ativo, id);
  res.json(db.prepare(`SELECT ${COLS} FROM usuarios WHERE id = ?`).get(id));
});

module.exports = router;
