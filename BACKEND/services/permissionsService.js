const { conn } = require("../config/db");

async function getEffectivePermissions(userId, roleId) {
  if (Number(roleId) === 1) {
    const [all] = await conn.query(`SELECT code FROM permissions ORDER BY code ASC`);
    const [overrides] = await conn.query(
      `SELECT p.code, up.allowed
       FROM user_permissions up
       JOIN permissions p ON p.id = up.permission_id
       WHERE up.user_id = ?`,
      [userId],
    );
    const map = new Map(all.map((p) => [p.code, true]));
    overrides.forEach((r) => map.set(r.code, Number(r.allowed) === 1));
    return Object.fromEntries(map);
  }

  const [rows] = await conn.query(
    `
    SELECT p.code, 1 AS allowed, 0 AS priority
    FROM role_permissions rp
    JOIN permissions p ON p.id = rp.permission_id
    WHERE rp.role_id = ?
    UNION ALL
    SELECT p.code, up.allowed, 1 AS priority
    FROM user_permissions up
    JOIN permissions p ON p.id = up.permission_id
    WHERE up.user_id = ?
    ORDER BY code ASC, priority ASC
    `,
    [roleId, userId],
  );

  const map = new Map();
  rows.forEach((r) => map.set(r.code, Number(r.allowed) === 1));
  return Object.fromEntries(map);
}

async function userHasPermission(user, permission) {
  if (!user?.id || !permission) return false;
  const effective = await getEffectivePermissions(user.id, user.role_id);
  return Boolean(effective[permission]);
}

module.exports = {
  getEffectivePermissions,
  userHasPermission,
};
