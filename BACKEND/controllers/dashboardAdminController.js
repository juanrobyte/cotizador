const { conn } = require("../config/db");

async function ensureShortcutsTable() {
  await conn.query(`
    CREATE TABLE IF NOT EXISTS user_shortcuts (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      label VARCHAR(80) NOT NULL,
      path VARCHAR(160) NOT NULL,
      icon VARCHAR(40) NULL,
      position INT NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_user_shortcuts_user (user_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
}

function userId(req) {
  return Number(req.user?.id || 0);
}

exports.getDashboardAdmin = async (req, res) => {
  try {
    await ensureShortcutsTable();

    const [[kpis]] = await conn.query(`
      SELECT
        (SELECT COUNT(*) FROM cotizaciones WHERE pago_id > 0) AS ventas,
        (SELECT COUNT(*) FROM cotizaciones WHERE COALESCE(voucher_id, 0) = 0) AS cotizaciones_abiertas,
        (SELECT COUNT(*) FROM cotizaciones WHERE plane_id > 0 AND COALESCE(pago_id, 0) = 0) AS pagos_pendientes,
        (SELECT COUNT(*) FROM vouchers WHERE status = 1 AND status2 = 1) AS vouchers_emitidos
    `);

    const [ultimasVentas] = await conn.query(`
      SELECT
        c.id, c.salida, c.retorno, c.dias, c.viajeros, c.emailcp, c.telefonocp,
        c.nombrecp, c.apellidocp, c.plane_id, c.pago_id, c.voucher_id,
        c.totalplan, c.total, c.totalcambio, c.abrev, c.metodopago,
        pl.nombre AS plan_nombre,
        p.id AS pago_id_real, p.monto AS pago_monto, p.metodo AS pago_metodo, p.referencia AS pago_referencia, p.fechapago,
        v.codigo AS voucher_codigo
      FROM cotizaciones c
      LEFT JOIN planes pl ON pl.id = c.plane_id
      LEFT JOIN pagos p ON p.id = c.pago_id
      LEFT JOIN vouchers v ON v.id = c.voucher_id
      WHERE COALESCE(c.pago_id, 0) > 0 OR COALESCE(c.voucher_id, 0) > 0
      ORDER BY c.id DESC
      LIMIT 8
    `);

    const [ultimasCotizaciones] = await conn.query(`
      SELECT
        c.id, c.salida, c.retorno, c.dias, c.viajeros, c.emailcp, c.telefonocp,
        c.nombrecp, c.apellidocp, c.documentocp, c.plane_id, c.pago_id, c.voucher_id,
        c.totalplan, c.total, c.totalcambio, c.abrev, c.created,
        po.nombre AS pais_origen_nombre,
        pd.nombre AS pais_destino_nombre,
        cd.destino_id,
        pl.nombre AS plan_nombre
      FROM cotizaciones c
      LEFT JOIN paises po ON po.id = c.paise_id
      LEFT JOIN (
        SELECT cotizacione_id, MIN(destino_id) AS destino_id
        FROM cotizaciones_destinos
        GROUP BY cotizacione_id
      ) cd ON cd.cotizacione_id = c.id
      LEFT JOIN paises pd ON pd.id = cd.destino_id
      LEFT JOIN planes pl ON pl.id = c.plane_id
      ORDER BY c.id DESC
      LIMIT 10
    `);

    const incompletas = ultimasCotizaciones.filter((c) => !Number(c.voucher_id || 0)).slice(0, 6);

    const [shortcuts] = await conn.query(
      `SELECT id, label, path, icon, position FROM user_shortcuts WHERE user_id=? ORDER BY position ASC, id ASC`,
      [userId(req)]
    );

    return res.json({ ok: true, kpis, ultimasVentas, ultimasCotizaciones, incompletas, shortcuts });
  } catch (e) {
    console.error("getDashboardAdmin error:", e);
    return res.status(500).json({ ok: false, error: "Error cargando dashboard" });
  }
};

exports.saveShortcuts = async (req, res) => {
  let db;
  try {
    await ensureShortcutsTable();
    const items = Array.isArray(req.body?.shortcuts) ? req.body.shortcuts : [];
    if (items.length > 12) return res.status(400).json({ ok: false, error: "Máximo 12 atajos" });

    db = await conn.getConnection();
    await db.beginTransaction();
    await db.query(`DELETE FROM user_shortcuts WHERE user_id=?`, [userId(req)]);

    for (let i = 0; i < items.length; i += 1) {
      const label = String(items[i]?.label || "").trim().slice(0, 80);
      const path = String(items[i]?.path || "").trim().slice(0, 160);
      const icon = String(items[i]?.icon || "").trim().slice(0, 40) || null;
      if (!label || !path.startsWith("/")) continue;
      await db.query(
        `INSERT INTO user_shortcuts (user_id, label, path, icon, position) VALUES (?, ?, ?, ?, ?)`,
        [userId(req), label, path, icon, i]
      );
    }

    await db.commit();
    const [shortcuts] = await conn.query(
      `SELECT id, label, path, icon, position FROM user_shortcuts WHERE user_id=? ORDER BY position ASC, id ASC`,
      [userId(req)]
    );
    return res.json({ ok: true, shortcuts });
  } catch (e) {
    if (db) try { await db.rollback(); } catch {}
    console.error("saveShortcuts error:", e);
    return res.status(500).json({ ok: false, error: "Error guardando atajos" });
  } finally {
    if (db) db.release();
  }
};
