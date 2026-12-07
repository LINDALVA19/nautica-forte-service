# Náutica Forte Service — App Mobile (Flutter)

Aplicativo móvel do Náutica Forte Service, usado pelos clientes para abrir e acompanhar chamados de manutenção náutica (e, nas próximas etapas, por mecânicos e administradores).

**Stack:** Flutter + Dart (Material 3) · pacote `http` para consumir a API (a adicionar)

## 📍 Estado atual

O app possui o fluxo de telas navegável, mas **ainda usa dados fixos**: não há chamadas à API, o login não valida credenciais e os chamados, notificações e perfil são exemplos estáticos. A integração com o [back-end](../backend/README.md) é a próxima etapa.

### Telas implementadas (`lib/`)

| Arquivo | Tela | Situação |
|---|---|---|
| `main.dart` | Splash (3 s) e Login | Login navega para a Home sem validar; "Lembrar-me", "Esqueci minha senha" e login social sem ação |
| `home_screen.dart` | Início (menu em grade + barra inferior) | Navegação funcionando |
| `novo_chamado_screen.dart` | Novo Chamado | Formulário parcial; "Próximo" apenas exibe mensagem e abre Meus Chamados, sem enviar |
| `meus_chamados_screen.dart` | Meus Chamados | Lista fixa (3 exemplos com status coloridos) |
| `minha_embarcacao_screen.dart` | Minha Embarcação | Dados fixos |
| `notificacoes_screen.dart` | Notificações | Lista fixa |
| `perfil_screen.dart` | Perfil | Dados fixos; "Sair" precisa de rota nomeada `/` para funcionar |

**Identidade visual:** azul náutico `#0D2B45` e laranja/dourado `#F39C12` (destaque).

## 🚀 Como rodar

Pré-requisitos: Flutter SDK compatível com o `pubspec.yaml` (`sdk: ^3.13.7`), Android Studio com um emulador ou um celular com depuração USB.

```bash
cd nautica-forte-service/mobile/Front-end            # pasta onde está o pubspec.yaml (hoje: mobile/Front-end)
flutter pub get
flutter doctor       # confira se o ambiente está correto
flutter run
```

## 🔌 Conectando à API

1. Suba o back-end (`npm run dev` na pasta `backend/`).
2. Adicione o pacote `http` ao `pubspec.yaml`:

   ```yaml
   dependencies:
     http: ^1.2.0
   ```

3. Copie `api_service.dart` (fornecido junto com o back-end, pasta `flutter/`) para `lib/services/`.
4. Ajuste a URL base conforme o dispositivo:

   | Dispositivo | URL base |
   |---|---|
   | Emulador Android | `http://10.0.2.2:3000/api` |
   | Simulador iOS | `http://localhost:3000/api` |
   | Celular físico | `http://<IP-do-PC>:3000/api` (mesma rede Wi-Fi) |
   | Produção | `https://<seu-dominio>/api` |

5. Em desenvolvimento com `http` no Android, habilite no `android/app/src/main/AndroidManifest.xml`: `<application android:usesCleartextTraffic="true" ...>`. **Remova em produção** e use HTTPS.

### Mapa tela → endpoint

| Tela | Chamada à API |
|---|---|
| Login | `POST /auth/login` |
| Cadastro (a criar) | `POST /auth/registro` |
| Meus Chamados | `GET /chamados` |
| Novo Chamado | `POST /chamados` e depois `POST /chamados/:id/midias` |
| Minha Embarcação | `GET/POST/PUT /embarcacoes` |
| Notificações | `GET /notificacoes` |
| Perfil | `GET /auth/me` |
| Mecânico/Admin (a criar) | `GET /chamados`, `PATCH /chamados/:id/status`, `PATCH /chamados/:id/atribuir`, `GET /usuarios` |

Credenciais de teste (ambiente de desenvolvimento): `mariana@exemplo.com` / `Cliente@123` (cliente), `carlos@nauticaforte.com` / `Mecanico@123` (mecânico) e `admin@nauticaforte.com` / `Admin@12345` (admin).

## 🛠️ Pendências para o MVP

- [ ] Integrar o login com a API e guardar o token (por exemplo, `flutter_secure_storage`)
- [ ] Redirecionar por perfil (Cliente, Mecânico, Administrador) após o login
- [ ] Completar o formulário de Novo Chamado conforme o edital:
  - e-mail e CPF (opcional) do cliente
  - embarcação separada em modelo/fabricante, ano e motorização
  - localização separada em marina/clube, vaga/píer, cidade e estado
  - tipo de serviço (preventiva, corretiva, socorro) e descrição do problema
  - data e período preferidos (manhã/tarde)
  - anexo de fotos e vídeos (por exemplo, `image_picker`)
- [ ] Trocar os dados fixos das telas por dados reais da API, com estados de carregando, vazio e erro
- [ ] Padronizar o status como **Pendente / Em atendimento / Concluído** (hoje a tela usa "Em andamento")
- [ ] Criar telas do Mecânico (chamados atribuídos e atualização de status) e do Administrador (todos os chamados, atribuição, usuários)
- [ ] Criar a tela de cadastro e implementar o logout real (limpar token)
- [ ] Definir rotas nomeadas (o "Sair" usa a rota `/`)
- [ ] Trocar o ícone provisório pelo logo da Náutica Forte (`assets/`)
- [ ] Organizar o código em `screens/`, `services/` e `models/`

## 📁 Estrutura sugerida

```
mobile/
├── lib/
│   ├── main.dart
│   ├── services/api_service.dart
│   ├── models/                 # Chamado, Usuario, Embarcacao...
│   └── screens/
│       ├── cliente/            # home, novo_chamado, meus_chamados, minha_embarcacao, notificacoes, perfil
│       ├── mecanico/
│       └── admin/
├── assets/                     # logo-nautica-forte.jpg
├── android/ · ios/ · web/ · test/
└── pubspec.yaml
```

Não versione `build/`, `.dart_tool/` nem `.idea/`. Remova `flutter_application_1/` e `nautica_forte_service.zip` do repositório.

## 🧪 Testes

```bash
flutter analyze
flutter test
```

O roteiro de testes de ponta a ponta fica em `docs/roteiro_de_testes.md`.

---

Projeto acadêmico: UNINASSAU Olinda · Sistemas de Informação · Estágio Supervisionado I · 2026.2