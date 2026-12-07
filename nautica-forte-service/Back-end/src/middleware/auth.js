const jwt = require('jsonwebtoken');
const db = require('../db');
const config = require('../config');

function auth(req, res, next) {
  const [tipo, token] = (req.headers.authorization || '').split(' ');
  if (tipo !== 'Bearer' || !token) return res.status(401).json({ erro: 'Token ausente' });

  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
  } catch {
    return res.status(401).json({ erro: 'Token inválido ou expirado' });
  }

  const user = db
    .prepare('SELECT id, nome, email, role, ativo FROM usuarios WHERE id = ?')
    .get(Number(payload.sub));
  if (!user || !user.ativo) return res.status(401).json({ erro: 'Usuário inexistente ou desativado' });

  req.user = user;
  next();
}

const requireRole = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : res.status(403).json({ erro: 'Acesso negado para este perfil' });

function assinarToken(user) {
  return jwt.sign({ sub: String(user.id), role: user.role }, config.jwtSecret, {
    algorithm: 'HS256',
    expiresIn: config.jwtExpires,
  });
}

module.exports = { auth, requireRole, assinarToken };
