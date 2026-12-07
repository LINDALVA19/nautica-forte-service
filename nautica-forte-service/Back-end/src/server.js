const fs = require('fs');
const config = require('./config');
require('./db'); // cria o banco e as tabelas se não existirem
const app = require('./app');

fs.mkdirSync(config.uploadDir, { recursive: true });

app.listen(config.port, '0.0.0.0', () => {
  console.log(`Náutica Forte API rodando em http://localhost:${config.port}/api/health`);
});
