const { userHasPermission } = require("../services/permissionsService");

function requirePermission(permission) {
  return async (req, res, next) => {
    try {
      if (Number(req.user?.role_id) === 1) return next();
      const allowed = await userHasPermission(req.user, permission);
      if (!allowed) {
        return res.status(403).json({ ok: false, error: "No tienes permisos" });
      }
      return next();
    } catch (e) {
      console.error("requirePermission error:", e);
      return res.status(500).json({ ok: false, error: "Error validando permisos" });
    }
  };
}

module.exports = { requirePermission };
