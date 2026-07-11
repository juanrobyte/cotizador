const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");

const UPLOADS_ROOT = path.join(__dirname, "..", "uploads", "pagos");

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, _file, cb) => {
    const dir = crypto.randomBytes(6).toString("hex");
    req.paymentProofDir = dir;
    const dest = path.join(UPLOADS_ROOT, dir);
    ensureDir(dest);
    cb(null, dest);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase();
    const safeExt = [".png", ".jpg", ".jpeg", ".webp", ".gif", ".pdf"].includes(ext) ? ext : ".bin";
    cb(null, `comprobante_${Date.now()}${safeExt}`);
  },
});

function fileFilter(_req, file, cb) {
  const ok = /^(image\/(png|jpe?g|webp|gif)|application\/pdf)$/i.test(file.mimetype);
  if (!ok) return cb(new Error("Solo se permiten imágenes o PDF"));
  cb(null, true);
}

module.exports = multer({ storage, fileFilter, limits: { fileSize: 10 * 1024 * 1024 } });
