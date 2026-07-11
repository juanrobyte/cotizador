const bcrypt = require("bcryptjs");
const { conn } = require("../config/db.js");

function normalizePhpBcrypt(hash) {
  if (typeof hash === "string" && hash.startsWith("$2y$")) {
    return "$2b$" + hash.slice(4);
  }
  return hash;
}

async function findUserByEmail(email) {
  const [rows] = await conn.query(
    `SELECT
        id, email, password, nombre, apellido, estatus, role_id, tipousuario, proveedore_id,
        photo, photo_dir, modified
     FROM users
     WHERE email = ?
     LIMIT 1`,
    [email],
  );
  return rows[0] || null;
}

async function validatePassword(plain, hashFromDb) {
  if (!hashFromDb) return false;
  const normalized = normalizePhpBcrypt(hashFromDb);
  return bcrypt.compare(String(plain), normalized);
}

module.exports = { findUserByEmail, validatePassword };
