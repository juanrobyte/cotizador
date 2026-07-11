const fs = require("fs");
const path = require("path");
const { conn } = require("../config/db");

function safeUnlink(p) {
  try {
    if (p && fs.existsSync(p)) fs.unlinkSync(p);
  } catch (_) {}
}

exports.uploadPhoto = async (req, res) => {
  let id = Number(req.params.id);
  if (!Number.isFinite(id) || id <= 0) return res.status(400).json({ ok: false, error: "ID inválido" });
  if (!req.file) return res.status(400).json({ ok: false, error: "Falta archivo (campo: photo)" });

  try {
    // Buscar usuario actual para eliminar foto anterior (si no es vacía)
    const [[u]] = await conn.query(
      "SELECT id, photo, photo_dir FROM users WHERE id=? LIMIT 1",
      [id]
    );
    if (!u) return res.status(404).json({ ok: false, error: "Usuario no encontrado" });

    const newPhoto = req.file.filename;
    const newDir = req.photo_dir;

    // Actualizar BD
    await conn.query(
      "UPDATE users SET photo=?, photo_dir=?, modified=NOW() WHERE id=? LIMIT 1",
      [newPhoto, newDir, id]
    );

    // Borrar foto anterior (solo si existía y no es default)
    if (u.photo && u.photo_dir && u.photo !== "square_user.png") {
      const oldPath = path.join(process.cwd(), "uploads", "users", u.photo_dir, u.photo);
      safeUnlink(oldPath);
    }

    // URL pública
    const photoUrl = `/uploads/users/${newDir}/${newPhoto}`;
    return res.json({ ok: true, photo: newPhoto, photo_dir: newDir, photoUrl });
  } catch (e) {
    console.error("uploadPhoto error:", e);
    return res.status(500).json({ ok: false, error: "Error subiendo foto" });
  }
};