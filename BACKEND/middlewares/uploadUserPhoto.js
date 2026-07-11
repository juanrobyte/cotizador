const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");

const DIR_TOKEN_RE = /^[a-f0-9]{12}$/i;

// Solo imágenes
function fileFilter(_req, file, cb) {
  const ok = /^image\/(png|jpe?g|webp|gif)$/i.test(file.mimetype);
  if (!ok) return cb(new Error("Solo imágenes (png, jpg, jpeg, webp, gif)"));
  cb(null, true);
}

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function safeDirToken(value) {
  const token = String(value || "").trim();
  return DIR_TOKEN_RE.test(token) ? token.toLowerCase() : null;
}

function assertInside(parent, child) {
  const rel = path.relative(parent, child);
  return rel && !rel.startsWith("..") && !path.isAbsolute(rel);
}

// ✅ RAÍZ FIJA: /backend/uploads (mismo lugar que debe servir express.static)
const UPLOADS_ROOT = path.join(__dirname, "..", "uploads");

// Guardamos en: /backend/uploads/users/<photo_dir>/<filename>
const storage = multer.diskStorage({
  destination: (req, _file, cb) => {
    let dirToken = safeDirToken(req.body.photo_dir) || safeDirToken(req.photo_dir);
    if (!dirToken) dirToken = crypto.randomBytes(6).toString("hex");

    req.photo_dir = dirToken;

    const dest = path.join(UPLOADS_ROOT, "users", dirToken);
    const usersRoot = path.join(UPLOADS_ROOT, "users");
    if (!assertInside(usersRoot, dest)) {
      return cb(new Error("Directorio de subida inválido"));
    }

    ensureDir(dest);
    cb(null, dest);
  },
  filename: (_req, file, cb) => {
    const ext = (path.extname(file.originalname) || "").toLowerCase();
    const safeExt = [".png", ".jpg", ".jpeg", ".webp", ".gif"].includes(ext) ? ext : ".jpg";
    const name = `avatar_${Date.now()}${safeExt}`;
    cb(null, name);
  },
});

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
});

module.exports = upload;
