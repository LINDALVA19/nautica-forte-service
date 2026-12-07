const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { uploadDir } = require('../config');

const PERMITIDOS = new Set(['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/quicktime']);

const storage = multer.diskStorage({
  // Mídias ficam em uploads/<id-do-chamado>/ — nunca servidas como pasta estática pública.
  destination: (req, file, cb) => {
    const dir = path.join(uploadDir, String(Number(req.params.id)));
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase().replace(/[^.a-z0-9]/g, '');
    cb(null, crypto.randomUUID() + ext);
  },
});

module.exports = multer({
  storage,
  limits: { fileSize: 25 * 1024 * 1024, files: 5 },
  fileFilter: (req, file, cb) => {
    if (PERMITIDOS.has(file.mimetype)) return cb(null, true);
    const e = new Error('Tipo de arquivo não permitido (use JPG, PNG, WEBP, MP4 ou MOV)');
    e.status = 400;
    cb(e);
  },
});
