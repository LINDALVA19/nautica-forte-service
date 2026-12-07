// Cria usuários de DEMONSTRAÇÃO. Troque/remova as senhas antes de usar em produção.
const bcrypt = require('bcryptjs');
const db = require('./db');

const demo = [
  { nome: 'Administrador', email: 'admin@nauticaforte.com', senha: 'Admin@12345', role: 'admin' },
  { nome: 'Carlos Mecânico', email: 'carlos@nauticaforte.com', senha: 'Mecanico@123', role: 'mecanico' },
  { nome: 'Mariana Silva', email: 'mariana@exemplo.com', senha: 'Cliente@123', role: 'cliente', telefone: '81999990000' },
];

for (const u of demo) {
  if (db.prepare('SELECT 1 FROM usuarios WHERE email = ?').get(u.email)) {
    console.log(`já existe: ${u.email}`);
    continue;
  }
  db.prepare('INSERT INTO usuarios (nome, email, telefone, senha_hash, role) VALUES (?, ?, ?, ?, ?)')
    .run(u.nome, u.email, u.telefone ?? null, bcrypt.hashSync(u.senha, 10), u.role);
  console.log(`criado: ${u.email}  (${u.role})  senha: ${u.senha}`);
}

const mariana = db.prepare("SELECT id FROM usuarios WHERE email = 'mariana@exemplo.com'").get();
if (mariana && !db.prepare('SELECT 1 FROM embarcacoes WHERE cliente_id = ?').get(mariana.id)) {
  db.prepare('INSERT INTO embarcacoes (cliente_id, nome, tipo, modelo, ano, localizacao) VALUES (?, ?, ?, ?, ?, ?)')
    .run(mariana.id, 'Christine', 'Lancha', null, 2026, 'Marina Example, Olinda - PE');
}
console.log('Seed concluído.');
