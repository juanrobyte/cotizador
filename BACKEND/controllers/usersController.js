const bcrypt = require("bcryptjs");
const { conn } = require("../config/db");
const fs = require("fs");
const path = require("path");
const { getEffectivePermissions } = require("../services/permissionsService");

// Reusa la idea del normalize por si acaso, aunque al guardar usaremos bcryptjs ($2b$)
function normalizePhpBcrypt(hash) {
  if (typeof hash === "string" && hash.startsWith("$2y$")) {
    return "$2b$" + hash.slice(4);
  }
  return hash;
}

async function emailExists(email, excludeId = null) {
  const params = [email];
  let sql = `SELECT id FROM users WHERE email = ?`;
  if (excludeId) {
    sql += ` AND id <> ?`;
    params.push(excludeId);
  }
  sql += ` LIMIT 1`;
  const [rows] = await conn.query(sql, params);
  return Boolean(rows?.[0]);
}

exports.listRoles = async (_req, res) => {
  try {
    const [rows] = await conn.query(`SELECT id, nombre, nivel, comentario FROM roles ORDER BY id ASC`);
    return res.json({ ok: true, roles: rows });
  } catch (e) {
    console.error("listRoles error:", e);
    return res.status(500).json({ ok: false, error: "Error listando roles" });
  }
};

exports.listPermissions = async (_req, res) => {
  try {
    const [permissions] = await conn.query(
      `SELECT id, code, nombre, description FROM permissions ORDER BY code ASC`,
    );
    const [rolePermissions] = await conn.query(
      `SELECT rp.role_id, p.code
       FROM role_permissions rp
       JOIN permissions p ON p.id = rp.permission_id`,
    );
    return res.json({ ok: true, permissions, rolePermissions });
  } catch (e) {
    console.error("listPermissions error:", e);
    return res.status(500).json({ ok: false, error: "Error listando permisos" });
  }
};

exports.getRolePermissions = async (req, res) => {
  try {
    const roleId = Number(req.params.roleId);
    if (!Number.isInteger(roleId) || roleId <= 0) return res.status(400).json({ ok: false, error: "role_id inválido" });
    const [rows] = await conn.query(
      `SELECT p.code
       FROM role_permissions rp
       JOIN permissions p ON p.id = rp.permission_id
       WHERE rp.role_id = ?
       ORDER BY p.code ASC`,
      [roleId],
    );
    return res.json({ ok: true, role_id: roleId, permissions: rows.map((r) => r.code) });
  } catch (e) {
    console.error("getRolePermissions error:", e);
    return res.status(500).json({ ok: false, error: "Error obteniendo permisos del rol" });
  }
};

exports.saveRolePermissions = async (req, res) => {
  let db;
  try {
    const roleId = Number(req.params.roleId);
    if (!Number.isInteger(roleId) || roleId <= 0) return res.status(400).json({ ok: false, error: "role_id inválido" });
    if (roleId === 1) return res.status(400).json({ ok: false, error: "El rol Master mantiene todos los permisos" });

    const codes = Array.isArray(req.body?.permissions) ? req.body.permissions.map(String) : [];
    db = await conn.getConnection();
    await db.beginTransaction();
    await db.query(`DELETE FROM role_permissions WHERE role_id = ?`, [roleId]);
    if (codes.length) {
      await db.query(
        `INSERT IGNORE INTO role_permissions (role_id, permission_id)
         SELECT ?, id FROM permissions WHERE code IN (${codes.map(() => "?").join(",")})`,
        [roleId, ...codes],
      );
    }
    await db.commit();
    return res.json({ ok: true });
  } catch (e) {
    if (db) try { await db.rollback(); } catch {}
    console.error("saveRolePermissions error:", e);
    return res.status(500).json({ ok: false, error: "Error guardando permisos del rol" });
  } finally {
    if (db) db.release();
  }
};

exports.getUserPermissions = async (req, res) => {
  try {
    const userId = Number(req.params.id);
    if (!Number.isInteger(userId) || userId <= 0) return res.status(400).json({ ok: false, error: "ID inválido" });
    const [[user]] = await conn.query(`SELECT id, role_id FROM users WHERE id = ? LIMIT 1`, [userId]);
    if (!user) return res.status(404).json({ ok: false, error: "Usuario no encontrado" });
    const [overrides] = await conn.query(
      `SELECT p.code, up.allowed
       FROM user_permissions up
       JOIN permissions p ON p.id = up.permission_id
       WHERE up.user_id = ?`,
      [userId],
    );
    const effective = await getEffectivePermissions(user.id, user.role_id);
    return res.json({ ok: true, user_id: userId, role_id: user.role_id, overrides, effective });
  } catch (e) {
    console.error("getUserPermissions error:", e);
    return res.status(500).json({ ok: false, error: "Error obteniendo permisos del usuario" });
  }
};

exports.saveUserPermissions = async (req, res) => {
  let db;
  try {
    const userId = Number(req.params.id);
    if (!Number.isInteger(userId) || userId <= 0) return res.status(400).json({ ok: false, error: "ID inválido" });
    const overrides = Array.isArray(req.body?.overrides) ? req.body.overrides : [];
    db = await conn.getConnection();
    await db.beginTransaction();
    await db.query(`DELETE FROM user_permissions WHERE user_id = ?`, [userId]);
    for (const item of overrides) {
      const code = String(item?.code || "");
      const allowed = Number(item?.allowed) === 1 ? 1 : 0;
      if (!code) continue;
      await db.query(
        `INSERT IGNORE INTO user_permissions (user_id, permission_id, allowed)
         SELECT ?, id, ? FROM permissions WHERE code = ?`,
        [userId, allowed, code],
      );
    }
    await db.commit();
    return res.json({ ok: true });
  } catch (e) {
    if (db) try { await db.rollback(); } catch {}
    console.error("saveUserPermissions error:", e);
    return res.status(500).json({ ok: false, error: "Error guardando permisos del usuario" });
  } finally {
    if (db) db.release();
  }
};

exports.listUsers = async (req, res) => {
  try {
    const { q = "", estatus = "", role_id = "" } = req.query;

    const where = [];
    const params = [];

    if (q) {
      where.push(`(u.email LIKE ? OR u.nombre LIKE ? OR u.apellido LIKE ? OR u.telefono_corporativo LIKE ? OR u.cargo LIKE ?)`);
      const like = `%${String(q).trim()}%`;
      params.push(like, like, like, like, like);
    }
    if (estatus !== "") {
      where.push(`u.estatus = ?`);
      params.push(Number(estatus));
    }
    if (role_id !== "") {
      where.push(`u.role_id = ?`);
      params.push(Number(role_id));
    }

    const sql = `
      SELECT
        u.id, u.email, u.nombre, u.apellido, u.estatus,
        u.role_id, r.nombre AS role_nombre,
        u.telefono_corporativo, u.cargo,
        u.photo, u.photo_dir,
        u.created, u.modified
      FROM users u
      LEFT JOIN roles r ON r.id = u.role_id
      ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
      ORDER BY u.id DESC
      LIMIT 300
    `;

    const [rows] = await conn.query(sql, params);
    return res.json({ ok: true, users: rows });
  } catch (e) {
    console.error("listUsers error:", e);
    return res.status(500).json({ ok: false, error: "Error listando usuarios" });
  }
};

exports.getUser = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id) || id <= 0) return res.status(400).json({ ok: false, error: "ID inválido" });

    const [rows] = await conn.query(
      `
      SELECT
        u.id, u.email, u.nombre, u.apellido, u.estatus,
        u.role_id, r.nombre AS role_nombre,
        u.telefono_corporativo, u.cargo,
        u.photo, u.photo_dir,
        u.created, u.modified
      FROM users u
      LEFT JOIN roles r ON r.id = u.role_id
      WHERE u.id = ?
      LIMIT 1
      `,
      [id]
    );

    if (!rows?.[0]) return res.status(404).json({ ok: false, error: "Usuario no encontrado" });
    return res.json({ ok: true, user: rows[0] });
  } catch (e) {
    console.error("getUser error:", e);
    return res.status(500).json({ ok: false, error: "Error obteniendo usuario" });
  }
};

exports.createUser = async (req, res) => {
  try {
    const {
      role_id,
      nombre,
      apellido,
      email,
      telefono_corporativo = null,
      cargo = null,
      estatus = 1,
      photo = "",
      photo_dir = "",
      password,
    } = req.body || {};

    if (!email || !password || !nombre || !apellido) {
      return res.status(400).json({ ok: false, error: "Faltan datos: email, password, nombre, apellido" });
    }

    const emailNorm = String(email).trim().toLowerCase();

    if (await emailExists(emailNorm)) {
      return res.status(409).json({ ok: false, error: "Ese correo ya existe" });
    }

    const roleIdNum = Number(role_id || 0);
    if (!Number.isFinite(roleIdNum) || roleIdNum <= 0) {
      return res.status(400).json({ ok: false, error: "role_id inválido" });
    }

    const hash = await bcrypt.hash(String(password), 10); // $2b$

    // Campos que tu tabla exige NOT NULL y no tienen defaults:
    // photo, photo_dir, firstime, ftimepas, created, creator
    const creator = Number(req.user?.id || 0);

    const [result] = await conn.query(
      `
      INSERT INTO users
      (email, password, nombre, apellido, telefono_corporativo, cargo, estatus, role_id,
       tipousuario, proveedore_id, emitir, incentivo, passkey, photo, photo_dir,
       firstime, ftimepas, created, creator, modified, meta, user_id)
      VALUES
      (?, ?, ?, ?, ?, ?, ?, ?,
       0, 1, 0, 0.00, NULL, ?, ?,
       0, '', NOW(), ?, NOW(), 0.00, NULL)
      `,
      [
        emailNorm,
        hash,
        String(nombre).trim(),
        String(apellido).trim(),
        telefono_corporativo ? String(telefono_corporativo).trim() : null,
        cargo ? String(cargo).trim() : null,
        Number(estatus) ? 1 : 0,
        roleIdNum,
        String(photo || ""),
        String(photo_dir || ""),
        creator,
      ]
    );

    return res.json({ ok: true, id: result.insertId });
  } catch (e) {
    console.error("createUser error:", e);
    return res.status(500).json({ ok: false, error: "Error creando usuario" });
  }
};

exports.updateUser = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id) || id <= 0) return res.status(400).json({ ok: false, error: "ID inválido" });

    const {
      role_id,
      nombre,
      apellido,
      email,
      telefono_corporativo = null,
      cargo = null,
      estatus,
      photo,
      photo_dir,
    } = req.body || {};

    if (!email || !nombre || !apellido) {
      return res.status(400).json({ ok: false, error: "Faltan datos: email, nombre, apellido" });
    }

    const emailNorm = String(email).trim().toLowerCase();

    if (await emailExists(emailNorm, id)) {
      return res.status(409).json({ ok: false, error: "Ese correo ya existe" });
    }

    const roleIdNum = Number(role_id || 0);
    if (!Number.isFinite(roleIdNum) || roleIdNum <= 0) {
      return res.status(400).json({ ok: false, error: "role_id inválido" });
    }

    await conn.query(
      `
      UPDATE users
      SET
        email = ?,
        nombre = ?,
        apellido = ?,
        telefono_corporativo = ?,
        cargo = ?,
        estatus = COALESCE(?, estatus),
        role_id = ?,
        photo = COALESCE(?, photo),
        photo_dir = COALESCE(?, photo_dir),
        modified = NOW()
      WHERE id = ?
      LIMIT 1
      `,
      [
        emailNorm,
        String(nombre).trim(),
        String(apellido).trim(),
        telefono_corporativo ? String(telefono_corporativo).trim() : null,
        cargo ? String(cargo).trim() : null,
        estatus === undefined ? null : (Number(estatus) ? 1 : 0),
        roleIdNum,
        photo === undefined ? null : String(photo || ""),
        photo_dir === undefined ? null : String(photo_dir || ""),
        id,
      ]
    );

    return res.json({ ok: true });
  } catch (e) {
    console.error("updateUser error:", e);
    return res.status(500).json({ ok: false, error: "Error actualizando usuario" });
  }
};

exports.updatePassword = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { password } = req.body || {};
    if (!Number.isFinite(id) || id <= 0) return res.status(400).json({ ok: false, error: "ID inválido" });
    if (!password) return res.status(400).json({ ok: false, error: "Falta password" });

    const hash = await bcrypt.hash(String(password), 10);

    await conn.query(
      `UPDATE users SET password = ?, modified = NOW() WHERE id = ? LIMIT 1`,
      [hash, id]
    );

    return res.json({ ok: true });
  } catch (e) {
    console.error("updatePassword error:", e);
    return res.status(500).json({ ok: false, error: "Error cambiando contraseña" });
  }
};

exports.setStatus = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { estatus } = req.body || {};
    if (!Number.isFinite(id) || id <= 0) return res.status(400).json({ ok: false, error: "ID inválido" });

    await conn.query(
      `UPDATE users SET estatus = ?, modified = NOW() WHERE id = ? LIMIT 1`,
      [Number(estatus) ? 1 : 0, id]
    );

    return res.json({ ok: true });
  } catch (e) {
    console.error("setStatus error:", e);
    return res.status(500).json({ ok: false, error: "Error cambiando status" });
  }
};

function safeUnlink(p) {
  try {
    if (p && fs.existsSync(p)) fs.unlinkSync(p);
  } catch (_) {}
}

exports.deleteUser = async (req, res) => {
  try {
    // ✅ Solo Master (role_id = 1)
    const requesterRoleId = Number(req.user?.role_id || 0);
    if (requesterRoleId !== 1) {
      return res.status(403).json({ ok: false, error: "No autorizado: solo Master puede eliminar usuarios" });
    }

    const id = Number(req.params.id);
    if (!Number.isFinite(id) || id <= 0) return res.status(400).json({ ok: false, error: "ID inválido" });

    // ✅ no permitir auto-eliminación
    const requesterId = Number(req.user?.id || 0);
    if (requesterId && id === requesterId) {
      return res.status(400).json({ ok: false, error: "No puedes eliminar tu propio usuario" });
    }

    // Buscar usuario y su foto
    const [[u]] = await conn.query(
      `SELECT id, photo, photo_dir FROM users WHERE id=? LIMIT 1`,
      [id]
    );
    if (!u) return res.status(404).json({ ok: false, error: "Usuario no encontrado" });

    // Borrar usuario
    await conn.query(`DELETE FROM users WHERE id=? LIMIT 1`, [id]);

    // (Opcional) borrar foto física si no es default
    if (u.photo && u.photo_dir && u.photo !== "square_user.png") {
      const filePath = path.join(__dirname, "..", "uploads", "users", u.photo_dir, u.photo);
      safeUnlink(filePath);
    }

    return res.json({ ok: true });
  } catch (e) {
    console.error("deleteUser error:", e);
    return res.status(500).json({ ok: false, error: "Error eliminando usuario" });
  }
};
