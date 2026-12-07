require('dotenv').config();
const path = require('path');

const config = {
  port: Number(process.env.PORT) || 3000,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpires: process.env.JWT_EXPIRES || '8h',
  dbPath: path.resolve(process.env.DB_PATH || './data/nautica.db'),
  uploadDir: path.resolve(process.env.UPLOAD_DIR || './uploads'),
  corsOrigin: process.env.CORS_ORIGIN || '*',
};

if (!config.jwtSecret || config.jwtSecret.length < 32 || config.jwtSecret === 'TROQUE_ESTE_VALOR') {
  console.error('ERRO: defina JWT_SECRET (mín. 32 caracteres) no arquivo .env');
  process.exit(1);
}

module.exports = config;
