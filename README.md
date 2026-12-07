# ⚓ Náutica Forte Service

Aplicativo móvel para **solicitação e gestão de chamados de manutenção náutica**, desenvolvido para a **Náutica Forte** (Olinda-PE) como projeto da Fase 2 da disciplina de **Estágio Supervisionado I** do curso de Sistemas de Informação da **UNINASSAU Olinda** (2026.2).

## 📋 Sobre o projeto

Hoje as solicitações de serviço chegam à Náutica Forte de forma dispersa (WhatsApp, telefone e contatos informais), o que causa perda de informações técnicas da embarcação e retrabalho para os mecânicos. O Náutica Forte Service centraliza e padroniza a abertura de chamados:

- o **cliente** informa seus dados, a embarcação, a localização, o tipo de serviço, descreve o problema, anexa fotos/vídeos e indica preferência de data e horário;
- o sistema gera automaticamente um chamado com status **Pendente**, confirma o recebimento ao cliente e notifica a equipe;
- o **mecânico** recebe a ficha completa da visita e atualiza o andamento;
- o **administrador** gerencia chamados, usuários e a atribuição de mecânicos.

### Perfis de acesso

| Perfil | O que faz |
|---|---|
| **Cliente** | Abre chamados, cadastra embarcações, anexa mídias e acompanha o status |
| **Mecânico** | Vê os chamados atribuídos a ele e atualiza o status |
| **Administrador** | Vê todos os chamados e usuários, atribui mecânicos, cria usuários |

### Fluxo de status

`Pendente` → `Em atendimento` → `Concluído`

## 🧱 Arquitetura

```
┌──────────────────┐   HTTPS / JSON    ┌─────────────────────┐
│  App Flutter     │ ────────────────► │  API REST (Express) │
│  (Android / iOS) │ ◄──────────────── │  JWT · RBAC · Zod   │
└──────────────────┘                   └──────────┬──────────┘
                                                  │
                                   ┌──────────────┴─────────────┐
                                   │ SQLite (dados)             │
                                   │ uploads/<id-chamado>/      │
                                   │ (mídias, acesso autenticado)│
                                   └────────────────────────────┘
```

| Camada | Tecnologia |
|---|---|
| Mobile | Flutter + Dart |
| Back-end / API | Node.js + Express 5 |
| Banco de dados | SQLite (better-sqlite3) |
| Autenticação | JWT + bcrypt (hash de senha) |
| Upload de mídias | Multer (armazenamento em disco, download autenticado) |
| Prototipagem | Figma |
| Versionamento | Git + GitHub |

> **Nota sobre a stack:** o edital da Fase 2 indica Firebase (Authentication + Firestore + Storage) como stack oficial. O back-end implementado neste repositório é uma API própria em Express + SQLite. A mudança deve ser registrada em Issue ou ata do grupo (casos omissos, item 10.5 do edital). O contrato REST foi desenhado para que uma eventual migração para Firebase altere apenas a camada de dados, sem refazer as telas.

## 📁 Estrutura do repositório

```
nautica-forte-service/
├── README.md              # este arquivo
├── .gitignore
├── backend/               # API REST (Node.js + Express) → ver backend/README.md
├── mobile/                # App Flutter → ver mobile/README.md
├── design/                # Protótipos Figma e assets
├── docs/                  # Manual do cliente, roteiro de testes, documentação técnica
├── tests/                 # Roteiros e registros de testes
└── firebase/              # Reservado (só se houver migração para Firebase)
```

## 🚀 Como executar

Pré-requisitos: **Node.js 20+**, **Flutter SDK** (compatível com o `pubspec.yaml`), Android Studio/emulador ou um celular com depuração USB.

### 1. Back-end

```bash
cd nautica-forte-service/Back-end
npm install
cp .env.example .env     # defina JWT_SECRET (mínimo 32 caracteres)
npm run seed             # cria usuários de demonstração
npm run dev              # API em http://localhost:3000/api/health
```

### 2. App mobile

```bash
cd nautica-forte-service/mobile/Front-end
flutter pub get
flutter run
```

Para o app falar com a API local, ajuste a URL base (emulador Android: `http://10.0.2.2:3000/api`; celular físico: IP da sua máquina na mesma rede Wi-Fi). Detalhes em [`mobile/README.md`](mobile/README.md).

### Usuários de demonstração (apenas desenvolvimento)

| Perfil | E-mail | Senha |
|---|---|---|
| Administrador | admin@nauticaforte.com | Admin@12345 |
| Mecânico | carlos@nauticaforte.com | Mecanico@123 |
| Cliente | mariana@exemplo.com | Cliente@123 |

> ⚠️ Troque ou remova esses usuários antes de qualquer uso real.

## 🔀 Fluxo de trabalho (Git)

- Proibido commit direto na `main`.
- Uma branch por funcionalidade (`feature/...`, `fix/...`) e Pull Request com pelo menos uma revisão.
- Tarefas e bugs em Issues; quadro Kanban: A fazer · Em andamento · Em revisão · Concluído.
- Credenciais e chaves **nunca** são versionadas (`.env` está no `.gitignore`).

## 🔒 Segurança e privacidade (LGPD)

- Autenticação por e-mail e senha, com senhas armazenadas com hash (bcrypt) e tokens JWT.
- Controle de acesso por perfil (RBAC) e princípio do privilégio mínimo: o cliente vê só os próprios chamados e o mecânico só os atribuídos a ele.
- Mídias vinculadas ao ID do chamado, sem pasta pública: todo download passa por verificação de permissão.
- Coleta limitada ao necessário (CPF é opcional); comunicação via HTTPS em produção.
- Política de retenção e hospedagem a definir com a Náutica Forte, conforme a legislação vigente.

---

**UNINASSAU Olinda · Sistemas de Informação · Estágio Supervisionado I · 2026.2**