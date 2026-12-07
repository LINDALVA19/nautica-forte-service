# Náutica Forte Service — Back-end (API REST)

Node.js + Express + SQLite (better-sqlite3) · JWT · bcrypt · Multer (upload) · Zod (validação)

## Rodar localmente
```bash
cd nautica-forte-service/Back-end
npm install
cp .env.example .env        # edite JWT_SECRET (>= 32 caracteres)
npm run seed                # cria usuários de demonstração
npm run dev                 # http://localhost:3000/api/health
```

Usuários de demonstração (troque em produção):
| Perfil | E-mail | Senha |
|---|---|---|
| Admin | admin@nauticaforte.com | Admin@12345 |
| Mecânico | carlos@nauticaforte.com | Mecanico@123 |
| Cliente | mariana@exemplo.com | Cliente@123 |

## Endpoints (prefixo /api)
| Método | Rota | Perfil | Descrição |
|---|---|---|---|
| GET | /health | público | Verifica a API |
| POST | /auth/registro | público | Cadastro (sempre cria Cliente) |
| POST | /auth/login | público | Retorna token JWT |
| GET | /auth/me | logado | Dados do usuário |
| GET/POST/PUT | /embarcacoes | cliente | Minhas embarcações |
| GET | /chamados?status= | todos | Lista conforme o perfil |
| POST | /chamados | cliente | Abre chamado (status Pendente) |
| GET | /chamados/:id | dono/mecânico atribuído/admin | Detalhe + mídias + histórico |
| PATCH | /chamados/:id/atribuir | admin | `{ "mecanicoId": 2 }` |
| PATCH | /chamados/:id/status | mecânico atribuído/admin | Pendente → Em atendimento → Concluído |
| POST | /chamados/:id/midias | cliente dono/admin | multipart, campo `arquivos` (até 5, 25 MB) |
| GET | /chamados/:id/midias/:mid | quem pode ver o chamado | Download autenticado |
| GET/POST/PATCH | /usuarios | admin | Gestão de usuários |
| GET | /notificacoes | logado | Minhas notificações |
| PATCH | /notificacoes/:id/lida | logado | Marca como lida |

Erros: `{ "erro": "mensagem", "detalhes": [...] }`.
