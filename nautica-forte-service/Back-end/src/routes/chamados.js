const router = require('express').Router();
const path = require('path');
const fs = require('fs');
const { z } = require('zod');
const db = require('../db');
const { uploadDir } = require('../config');
const validate = require('../middleware/validate');
const upload = require('../middleware/upload');
const { auth, requireRole } = require('../middleware/auth');
const { notificar, notificarAdmins } = require('../helpers');
const { STATUS, PROXIMO, obter, listar, podeVer, serializar, midiasDe } = require('../services/chamados');

router.use(auth);

const AGORA = "strftime('%Y-%m-%dT%H:%M:%SZ','now')";

// Carrega o chamado e garante que o usuário pode vê-lo (404 também para "sem permissão", para não vazar existência)
function carregar(req, res, next) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ erro: 'ID inválido' });
  const c = obter(id);
  if (!c || !podeVer(req.user, c)) return res.status(404).json({ erro: 'Chamado não encontrado' });
  req.chamado = c;
  next();
}

function podeAnexar(req, res, next) {
  const { user, chamado } = req;
  if (user.role === 'admin' || (user.role === 'cliente' && chamado.cliente_id === user.id)) return next();
  res.status(403).json({ erro: 'Sem permissão para anexar mídias a este chamado' });
}

// ---------- Listagem (conforme o perfil) ----------
router.get('/', (req, res) => {
  const status = STATUS.includes(req.query.status) ? req.query.status : undefined;
  res.json(listar(req.user, { status }).map((c) => serializar(c, { detalhes: false })));
});

// ---------- Abertura de chamado (Cliente) ----------
const novoChamadoSchema = z.object({
  embarcacao: z.object({
    nome: z.string().trim().min(1),
    tipo: z.enum(['Lancha', 'Veleiro', 'Jet Ski', 'Iate', 'Outro']),
    modelo: z.string().trim().optional(),
    ano: z.coerce.number().int().min(1900).max(2100).optional(),
    motorizacao: z.string().trim().optional(),
  }),
  localizacao: z.object({
    marina: z.string().trim().min(1),
    vaga: z.string().trim().optional(),
    cidade: z.string().trim().min(1),
    estado: z.string().trim().length(2).transform((s) => s.toUpperCase()),
  }),
  servico: z.object({
    tipo: z.enum(['preventiva', 'corretiva', 'socorro']),
    descricao: z.string().trim().min(5),
    dataPreferida: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use AAAA-MM-DD').optional(),
    periodoPreferido: z.enum(['manha', 'tarde']).optional(),
  }),
});

const criar = db.transaction((user, d) => {
  const info = db
    .prepare(
      `INSERT INTO chamados
        (cliente_id, emb_nome, emb_tipo, emb_modelo, emb_ano, emb_motorizacao,
         marina, vaga, cidade, estado, servico_tipo, descricao, data_preferida, periodo_preferido)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      user.id, d.embarcacao.nome, d.embarcacao.tipo, d.embarcacao.modelo ?? null, d.embarcacao.ano ?? null,
      d.embarcacao.motorizacao ?? null, d.localizacao.marina, d.localizacao.vaga ?? null, d.localizacao.cidade,
      d.localizacao.estado, d.servico.tipo, d.servico.descricao, d.servico.dataPreferida ?? null,
      d.servico.periodoPreferido ?? null
    );
  const id = Number(info.lastInsertRowid);
  const codigo = `NF-${String(id).padStart(6, '0')}`;
  db.prepare('UPDATE chamados SET codigo = ? WHERE id = ?').run(codigo, id);
  db.prepare('INSERT INTO historico_status (chamado_id, de_status, para_status, usuario_id) VALUES (?, NULL, ?, ?)').run(id, 'Pendente', user.id);
  notificar(user.id, 'Chamado recebido', `Seu chamado ${codigo} foi registrado e aguarda atendimento.`, id);
  notificarAdmins('Novo chamado', `Chamado ${codigo} aberto por ${user.nome}.`, id);
  return id;
});

router.post('/', requireRole('cliente'), validate(novoChamadoSchema), (req, res) => {
  const id = criar(req.user, req.body);
  res.status(201).json(serializar(obter(id)));
});

// ---------- Detalhe ----------
router.get('/:id', carregar, (req, res) => res.json(serializar(req.chamado)));

// ---------- Atribuição de mecânico (Admin) ----------
router.patch('/:id/atribuir', requireRole('admin'), validate(z.object({ mecanicoId: z.number().int() })), carregar, (req, res) => {
  const c = req.chamado;
  if (c.status === 'Concluído') return res.status(409).json({ erro: 'Chamado já concluído' });
  const mec = db.prepare("SELECT id, nome FROM usuarios WHERE id = ? AND role = 'mecanico' AND ativo = 1").get(req.body.mecanicoId);
  if (!mec) return res.status(400).json({ erro: 'Mecânico inválido' });

  db.transaction(() => {
    db.prepare(`UPDATE chamados SET mecanico_id = ?, atualizado_em = ${AGORA} WHERE id = ?`).run(mec.id, c.id);
    notificar(mec.id, 'Novo chamado atribuído', `Você foi designado para o chamado ${c.codigo}.`, c.id);
    notificar(c.cliente_id, 'Mecânico atribuído', `O mecânico ${mec.nome} foi notificado sobre o seu chamado ${c.codigo}.`, c.id);
  })();
  res.json(serializar(obter(c.id)));
});

// ---------- Atualização de status (Mecânico atribuído / Admin) ----------
const atualizarStatus = db.transaction((c, novo, userId) => {
  db.prepare(`UPDATE chamados SET status = ?, atualizado_em = ${AGORA} WHERE id = ?`).run(novo, c.id);
  db.prepare('INSERT INTO historico_status (chamado_id, de_status, para_status, usuario_id) VALUES (?, ?, ?, ?)').run(c.id, c.status, novo, userId);
  notificar(c.cliente_id, 'Status atualizado', `Seu chamado ${c.codigo} agora está: ${novo}.`, c.id);
});

router.patch('/:id/status', requireRole('mecanico', 'admin'), validate(z.object({ status: z.enum(STATUS) })), carregar, (req, res) => {
  const c = req.chamado;
  const novo = req.body.status;
  if (PROXIMO[c.status] !== novo) {
    return res.status(409).json({ erro: `Transição inválida: ${c.status} → ${novo}. Fluxo: Pendente → Em atendimento → Concluído` });
  }
  if (!c.mecanico_id) return res.status(409).json({ erro: 'Atribua um mecânico antes de atualizar o status' });
  atualizarStatus(c, novo, req.user.id);
  res.json(serializar(obter(c.id)));
});

// ---------- Mídias (fotos/vídeos) ----------
router.post('/:id/midias', carregar, podeAnexar, upload.array('arquivos', 5), (req, res) => {
  if (!req.files || !req.files.length) {
    return res.status(400).json({ erro: 'Envie ao menos um arquivo no campo "arquivos"' });
  }
  const ins = db.prepare('INSERT INTO midias (chamado_id, arquivo, nome_original, mime, tamanho) VALUES (?, ?, ?, ?, ?)');
  db.transaction(() => {
    for (const f of req.files) ins.run(req.chamado.id, f.filename, f.originalname, f.mimetype, f.size);
  })();
  res.status(201).json(serializar(obter(req.chamado.id)).midias);
});

// Download autenticado: não existe pasta pública; cada arquivo passa pela checagem de permissão.
router.get('/:id/midias/:midiaId', carregar, (req, res) => {
  const m = db.prepare('SELECT * FROM midias WHERE id = ? AND chamado_id = ?').get(Number(req.params.midiaId), req.chamado.id);
  if (!m) return res.status(404).json({ erro: 'Mídia não encontrada' });
  const arquivo = path.join(uploadDir, String(req.chamado.id), m.arquivo);
  if (!fs.existsSync(arquivo)) return res.status(404).json({ erro: 'Arquivo ausente no servidor' });
  res.set('Cache-Control', 'private, max-age=0');
  res.type(m.mime).sendFile(arquivo);
});

module.exports = router;
