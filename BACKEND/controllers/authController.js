const { conn } = require("../config/db");
const jwt = require("jsonwebtoken");
const {
  findUserByEmail,
  validatePassword,
} = require("../services/authService");
const { getEffectivePermissions } = require("../services/permissionsService");

function signToken(user) {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role_id: user.role_id,
      tipousuario: user.tipousuario,
      cargo: user.cargo,
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "12h" },
  );
}

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res
        .status(400)
        .json({ ok: false, error: "Faltan datos: email/password" });
    }

    const user = await findUserByEmail(String(email).trim());
    if (!user)
      return res
        .status(401)
        .json({ ok: false, error: "Credenciales inválidas" });

    if (Number(user.estatus) !== 1) {
      return res.status(403).json({ ok: false, error: "Usuario inactivo" });
    }

    const ok = await validatePassword(password, user.password);
    if (!ok)
      return res
        .status(401)
        .json({ ok: false, error: "Credenciales inválidas" });

    const token = signToken(user);
    const permissions = await getEffectivePermissions(user.id, user.role_id);

    return res.json({
      ok: true,
      token,
      user: {
        id: user.id,
        email: user.email,
        nombre: user.nombre,
        apellido: user.apellido,
        role_id: user.role_id,
        tipousuario: user.tipousuario,
        proveedore_id: user.proveedore_id,
        photo: user.photo,
        photo_dir: user.photo_dir,
        modified: user.modified,
        cargo: user.cargo,
        permissions,
      },
    });
  } catch (e) {
    console.error("login error:", e);
    return res.status(500).json({ ok: false, error: "Error en login" });
  }
};

exports.me = async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId)
      return res.status(401).json({ ok: false, error: "No autorizado" });

    const [[u]] = await conn.query(
      `SELECT id, email, nombre, apellido, estatus, role_id, cargo, tipousuario,
              proveedore_id, photo, photo_dir, modified
       FROM users
       WHERE id = ?
       LIMIT 1`,
      [userId],
    );

    if (!u)
      return res
        .status(404)
        .json({ ok: false, error: "Usuario no encontrado" });

    const permissions = await getEffectivePermissions(u.id, u.role_id);
    return res.json({ ok: true, user: { ...u, permissions } });
  } catch (e) {
    console.error("me error:", e);
    return res.status(500).json({ ok: false, error: "Error en /me" });
  }
};

exports.logout = async (_req, res) => {
  // Stateless JWT; el front elimina el token.
  return res.json({ ok: true });
};
