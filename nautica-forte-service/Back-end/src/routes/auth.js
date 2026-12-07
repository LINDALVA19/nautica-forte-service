const router = require('express').Router();
const bcrypt = require('bcryptjs');
const rateLimit = require('express-rate-limit');
const { z } = require('zod');
const db = require('../db');
const validate = require('../middleware/validate');
const { auth, assinarToken } = require('../middleware/auth');

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { erro: 'Muitas tentativas. Tente novamente em alguns minutos.' },
});

const registroSchema = z.object({
  nome: z.string().trim().min(2),
  email: z.string().trim().toLowerCase().email(),
  senha: z.string().min(8, 'A senha deve ter ao menos 8 caracteres'),
  telefone: z.string().trim().min(8).optional(),
  cpf: z.string().trim().optional(), // opcional conforme edital
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  senha: z.string().min(1),
});

const publico = (u) => ({ id: u.id, nome: u.nome, email: u.email, role: u.role });

// Cadastro público: SEMPRE cria perfil "cliente". Mecânicos/admins são criados por um admin.
router.post('/registro', limiter, validate(registroSchema), async (req, res) => {
  const { nome, email, senha, telefone, cpf } = req.body;
  if (db.prepare('SELECT 1 FROM usuarios WHERE email = ?').get(email)) {
    return res.status(409).json({ erro: 'E-mail já cadastrado' });
  }
  const hash = await bcrypt.hash(senha, 10);
  const info = db
    .prepare("INSERT INTO usuarios (nome, email, telefone, cpf, senha_hash, role) VALUES (?, ?, ?, ?, ?, 'cliente')")
    .run(nome, email, telefone ?? null, cpf ?? null, hash);
  const user = db.prepare('SELECT * FROM usuarios WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json({ token: assinarToken(user), usuario: publico(user) });
});

const HASH_FALSO = bcrypt.hashSync('senha-inexistente', 10); // evita revelar se o e-mail existe pelo tempo de resposta

router.post('/login', limiter, validate(loginSchema), async (req, res) => {
  const { email, senha } = req.body;
  const user = db.prepare('SELECT * FROM usuarios WHERE email = ?').get(email);
  const ok = await bcrypt.compare(senha, user ? user.senha_hash : HASH_FALSO);
  if (!user || !ok || !user.ativo) return res.status(401).json({ erro: 'E-mail ou senha incorretos' });
  res.json({ token: assinarToken(user), usuario: publico(user) });
});

router.get('/me', auth, (req, res) => {
  const u = db.prepare('SELECT id, nome, email, telefone, cpf, role FROM usuarios WHERE id = ?').get(req.user.id);
  res.json(u);
});

module.exports = router;
