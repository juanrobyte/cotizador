const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const multer = require('multer');
const root = path.join(__dirname, '..', 'uploads', 'site');
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 8 * 1024 * 1024, files: 1, fields: 0 } });
function imageType(buffer) {
  if (buffer.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) return ['png','image/png'];
  if (buffer[0] === 255 && buffer[1] === 216 && buffer[2] === 255) return ['jpg','image/jpeg'];
  if (['GIF87a','GIF89a'].includes(buffer.toString('ascii', 0, 6))) return ['gif','image/gif'];
  if (buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return ['webp','image/webp'];
  return null;
}
module.exports = {
  imageType,
  single(field) {
    return (req, res, next) => upload.single(field)(req, res, async error => {
      if (error) return res.status(400).json({ ok: false, error: 'Selecciona una imagen de hasta 8 MB' });
      if (!req.file) return res.status(400).json({ ok: false, error: 'Archivo requerido' });
      const type = imageType(req.file.buffer);
      if (!type) return res.status(400).json({ ok: false, error: 'Solo se permiten imágenes PNG, JPG, WEBP o GIF válidas' });
      try {
        req.file.filename = `${randomUUID()}.${type[0]}`;
        req.file.mimetype = type[1];
        await fs.mkdir(root, { recursive: true });
        await fs.writeFile(path.join(root, req.file.filename), req.file.buffer, { flag: 'wx' });
        delete req.file.buffer;
        next();
      } catch { res.status(500).json({ ok: false, error: 'No se pudo almacenar la imagen' }); }
    });
  },
};
