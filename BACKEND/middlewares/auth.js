const jwt = require('jsonwebtoken');

function authenticateToken(req, res, next) {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;

  if (!token) return res.status(401).json({ ok: false, error: 'No autorizado' });

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = payload; // { id, email, role_id, tipousuario }
    return next();
  } catch {
    return res.status(401).json({ ok: false, error: 'Token inválido o expirado' });
  }
}

function authorizeRoles(...allowedRoleIds) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ ok: false, error: 'No autorizado' });
    if (!allowedRoleIds.includes(Number(req.user.role_id))) {
      return res.status(403).json({ ok: false, error: 'No tienes permisos' });
    }
    next();
  };
}

module.exports = { authenticateToken, authorizeRoles };
