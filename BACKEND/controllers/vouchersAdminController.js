// controllers/vouchersAdminController.js
const { conn } = require("../config/db");

function toInt(v, def = 0) {
  const n = Number(v);
  return Number.isFinite(n) ? n : def;
}
function toFloat(v, def = 0) {
  const n = Number(String(v ?? "").replace(",", "."));
  return Number.isFinite(n) ? n : def;
}
function toBoolInt(v, def = 0) {
  if (v === undefined || v === null || v === "") return def ? 1 : 0;
  return Number(v) ? 1 : 0;
}

/**
 * Convierte:
 * - ISO (2026-02-20T16:25:39.000Z) -> 2026-02-20 16:25:39
 * - Date -> 2026-02-20 16:25:39
 * - "YYYY-MM-DD HH:mm:ss" -> igual
 * - ""/null -> null
 */
function toMysqlDatetime(v) {
  if (v === undefined || v === null) return null;
  if (v instanceof Date) {
    const d = v;
    const pad = (n) => String(n).padStart(2, "0");
    return (
      `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` +
      ` ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
    );
  }

  const s = String(v).trim();
  if (!s) return null;

  // si ya viene como "YYYY-MM-DD HH:mm:ss"
  if (/^\d{4}-\d{2}-\d{2}\s\d{2}:\d{2}:\d{2}$/.test(s)) return s;

  // si viene como "YYYY-MM-DD"
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return `${s} 00:00:00`;

  // ISO con T/Z
  const d = new Date(s);
  if (!Number.isNaN(d.getTime())) {
    const pad = (n) => String(n).padStart(2, "0");
    return (
      `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` +
      ` ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
    );
  }

  // no convertible: mejor null para no romper
  return null;
}

exports.listVouchersAdmin = async (req, res) => {
  try {
    const { q = "", status = "", page = "1", per_page = "15", order = "desc" } = req.query;

    const where = [];
    const params = [];

    if (status !== "") {
      where.push(`v.status = ?`);
      params.push(toInt(status));
    }

    if (q) {
      const like = `%${String(q).trim()}%`;
      const qNum = Number(q);
      const isNum = Number.isFinite(qNum);

      where.push(`
        (
          v.codigo LIKE ?
          OR CAST(v.id AS CHAR) LIKE ?
          OR CAST(v.cotizacione_id AS CHAR) LIKE ?
          OR c.emailcp LIKE ?
          OR c.telefonocp LIKE ?
          OR c.nombrecp LIKE ?
          OR c.apellidocp LIKE ?
          ${isNum ? "OR v.id = ? OR v.cotizacione_id = ?" : ""}
        )
      `);

      params.push(like, like, like, like, like, like, like);
      if (isNum) params.push(qNum, qNum);
    }

    const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

    const perPage = Math.max(5, Math.min(100, Number(per_page) || 15));
    const pageNum = Math.max(1, Number(page) || 1);
    const offset = (pageNum - 1) * perPage;
    const ord = String(order).toLowerCase() === "asc" ? "ASC" : "DESC";

    const [[countRow]] = await conn.query(
      `
      SELECT COUNT(*) AS total
      FROM vouchers v
      LEFT JOIN cotizaciones c ON c.id = v.cotizacione_id
      ${whereSql}
      `,
      params
    );

    const total = Number(countRow?.total || 0);
    const total_pages = Math.max(1, Math.ceil(total / perPage));

    const sql = `
      SELECT
        v.*,

        c.id           AS cotizacion_id,
        c.salida       AS cotizacion_salida,
        c.retorno      AS cotizacion_retorno,
        c.paise_id     AS cotizacion_paise_id,
        c.dias         AS cotizacion_dias,
        c.viajeros     AS cotizacion_viajeros,
        c.metodopago   AS cotizacion_metodopago,

        c.status       AS cotizacion_status,
        c.status2      AS cotizacion_status2,

        c.emailcp      AS cotizacion_emailcp,
        c.telefonocp   AS cotizacion_telefonocp,
        c.nombrecp     AS cotizacion_nombrecp,
        c.apellidocp   AS cotizacion_apellidocp,
        c.nacimientocp AS cotizacion_nacimientocp,
        c.tipodoccp    AS cotizacion_tipodoccp,
        c.documentocp  AS cotizacion_documentocp,
        c.direccioncp  AS cotizacion_direccioncp,

        c.recibo_id    AS cotizacion_recibo_id,
        c.pago_id      AS cotizacion_pago_id,
        c.voucher_id   AS cotizacion_voucher_id,
        c.plane_id     AS cotizacion_plane_id,

        pl.nombre      AS plan_nombre

      FROM vouchers v
      LEFT JOIN cotizaciones c ON c.id = v.cotizacione_id
      LEFT JOIN planes pl ON pl.id = v.plane_id
      ${whereSql}
      ORDER BY v.id ${ord}
      LIMIT ${perPage} OFFSET ${offset}
    `;

    const [rows] = await conn.query(sql, params);

    return res.json({
      ok: true,
      vouchers: rows,
      page: pageNum,
      per_page: perPage,
      total,
      total_pages,
      order: ord.toLowerCase(),
    });
  } catch (e) {
    console.error("listVouchersAdmin error:", e);
    return res.status(500).json({ ok: false, error: "Error listando vouchers" });
  }
};

exports.getVoucherAdmin = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id) || id <= 0) {
      return res.status(400).json({ ok: false, error: "ID inválido" });
    }

    const [[row]] = await conn.query(
      `
      SELECT
        v.*,

        c.id           AS cotizacion_id,
        c.salida       AS cotizacion_salida,
        c.retorno      AS cotizacion_retorno,
        c.paise_id     AS cotizacion_paise_id,
        c.dias         AS cotizacion_dias,
        c.viajeros     AS cotizacion_viajeros,
        c.metodopago   AS cotizacion_metodopago,

        c.status       AS cotizacion_status,
        c.status2      AS cotizacion_status2,

        c.emailcp      AS cotizacion_emailcp,
        c.telefonocp   AS cotizacion_telefonocp,
        c.nombrecp     AS cotizacion_nombrecp,
        c.apellidocp   AS cotizacion_apellidocp,
        c.nacimientocp AS cotizacion_nacimientocp,
        c.tipodoccp    AS cotizacion_tipodoccp,
        c.documentocp  AS cotizacion_documentocp,
        c.direccioncp  AS cotizacion_direccioncp,

        c.recibo_id    AS cotizacion_recibo_id,
        c.pago_id      AS cotizacion_pago_id,
        c.voucher_id   AS cotizacion_voucher_id,
        c.plane_id     AS cotizacion_plane_id,

        pl.nombre      AS plan_nombre
      FROM vouchers v
      LEFT JOIN cotizaciones c ON c.id = v.cotizacione_id
      LEFT JOIN planes pl ON pl.id = v.plane_id
      WHERE v.id = ?
      LIMIT 1
      `,
      [id]
    );

    if (!row) return res.status(404).json({ ok: false, error: "Voucher no encontrado" });
    return res.json({ ok: true, voucher: row });
  } catch (e) {
    console.error("getVoucherAdmin error:", e);
    return res.status(500).json({ ok: false, error: "Error obteniendo voucher" });
  }
};

exports.createVoucherAdmin = async (req, res) => {
  let db;
  try {
    const body = req.body || {};

    const cotizacione_id = toInt(body.cotizacione_id, 0);
    const plane_id = toInt(body.plane_id, 0);
    const moneda_id = toInt(body.moneda_id, 0);
    const tarifa_id = toInt(body.tarifa_id, 0);
    const proveedore_id = toInt(body.proveedore_id, 0);

    if (!cotizacione_id) return res.status(400).json({ ok: false, error: "cotizacione_id requerido" });
    if (!plane_id) return res.status(400).json({ ok: false, error: "plane_id requerido" });
    if (!moneda_id) return res.status(400).json({ ok: false, error: "moneda_id requerido" });
    if (!tarifa_id) return res.status(400).json({ ok: false, error: "tarifa_id requerido" });
    if (!proveedore_id) return res.status(400).json({ ok: false, error: "proveedore_id requerido" });

    const creator = req.user
      ? `id:${req.user.id} ${req.user.email || ""}`.trim()
      : "system";

    const extendido = toBoolInt(body.extendido, 0);

    db = (await conn.getConnection?.()) || null;
    const cx = db || conn;
    if (db) await cx.beginTransaction();

    const [result] = await cx.query(
      `
      INSERT INTO vouchers (
        cotizacione_id,
        canale_id,
        codigocanal,
        recibo_id,
        plane_id,
        moneda_id,
        tarifa_id,
        total,
        cambio,
        pasajeros,
        status,
        status2,
        codigo,
        proveedore_id,
        comentario,
        creator,
        created,
        modified,
        anulacion,
        fechaanulacion,
        anuladopor,
        enviado,
        razonedicion,
        fechaedicion,
        editado,
        editadopor,
        extendido,
        extension,
        voucherid,
        razonextension,
        solicitudextension,
        fechasolextension,
        solextensionpor,
        fechaextension,
        extendidopor,
        limiteextension
      ) VALUES (
        ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
      )
      `,
      [
        cotizacione_id,
        body.canale_id == null || body.canale_id === "" ? null : toInt(body.canale_id),
        body.codigocanal ?? null,
        body.recibo_id == null || body.recibo_id === "" ? null : toInt(body.recibo_id),

        plane_id,
        moneda_id,
        tarifa_id,

        body.total == null || body.total === "" ? null : toFloat(body.total),
        body.cambio == null || body.cambio === "" ? null : toFloat(body.cambio),
        body.pasajeros == null || body.pasajeros === "" ? null : toInt(body.pasajeros),

        body.status === undefined ? 1 : toInt(body.status, 1),
        body.status2 === undefined ? 1 : toInt(body.status2, 1),

        "", // codigo placeholder
        proveedore_id,

        body.comentario ?? "",
        creator,

        body.anulacion ?? "",
        toMysqlDatetime(body.fechaanulacion),
        body.anuladopor ?? null,

        toBoolInt(body.enviado, 0),
        body.razonedicion ?? null,
        toMysqlDatetime(body.fechaedicion),
        0, // editado al crear
        body.editadopor ?? null,

        extendido,
        toBoolInt(body.extension, 0),
        body.voucherid == null || body.voucherid === "" ? 0 : toInt(body.voucherid, 0),
        body.razonextension ?? "",
        toBoolInt(body.solicitudextension, 0),
        toMysqlDatetime(body.fechasolextension),
        body.solextensionpor ?? null,

        extendido === 1 ? toMysqlDatetime(body.fechaextension) : null,

        body.extendidopor ?? null,
        toBoolInt(body.limiteextension, 0),
      ]
    );

    const newId = result.insertId;

    const code = `CS-${String(newId).padStart(9, "0")}`;
    await cx.query(`UPDATE vouchers SET codigo=? WHERE id=?`, [code, newId]);

    await cx.query(`UPDATE cotizaciones SET voucher_id=? WHERE id=? LIMIT 1`, [
      newId,
      cotizacione_id,
    ]);

    if (db) await cx.commit();

    return res.json({ ok: true, id: newId, codigo: code });
  } catch (e) {
    if (db) {
      try { await db.rollback(); } catch {}
    }
    console.error("createVoucherAdmin error:", e);
    return res.status(500).json({ ok: false, error: "Error creando voucher" });
  } finally {
    if (db) {
      try { db.release(); } catch {}
    }
  }
};

exports.updateVoucherAdmin = async (req, res) => {
  let db;
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id) || id <= 0) {
      return res.status(400).json({ ok: false, error: "ID inválido" });
    }

    const body = req.body || {};

    const [[prev]] = await conn.query(
      `SELECT id, cotizacione_id FROM vouchers WHERE id=? LIMIT 1`,
      [id]
    );
    if (!prev) return res.status(404).json({ ok: false, error: "Voucher no encontrado" });

    const cotizacione_id = toInt(body.cotizacione_id ?? prev.cotizacione_id, prev.cotizacione_id);
    const editado = toBoolInt(body.editado, 0);
    const extendido = toBoolInt(body.extendido, 0);

    db = (await conn.getConnection?.()) || null;
    const cx = db || conn;
    if (db) await cx.beginTransaction();

    await cx.query(
      `
      UPDATE vouchers
      SET
        cotizacione_id=?,
        canale_id=?,
        codigocanal=?,
        recibo_id=?,
        plane_id=?,
        moneda_id=?,
        tarifa_id=?,
        total=?,
        cambio=?,
        pasajeros=?,
        status=?,
        status2=?,

        -- codigo solo si editado=1
        codigo = CASE WHEN ? = 1 THEN ? ELSE codigo END,

        proveedore_id=?,
        comentario=?,

        -- modified solo si editado=1
        modified = CASE WHEN ? = 1 THEN NOW() ELSE modified END,

        anulacion=?,
        fechaanulacion=?,
        anuladopor=?,

        enviado=?,
        razonedicion=?,
        fechaedicion=?,
        editado=?,
        editadopor=?,

        extendido=?,
        extension=?,
        voucherid=?,
        razonextension=?,
        solicitudextension=?,
        fechasolextension=?,
        solextensionpor=?,
        fechaextension=?,
        extendidopor=?,
        limiteextension=?
      WHERE id=?
      LIMIT 1
      `,
      [
        cotizacione_id,
        body.canale_id == null || body.canale_id === "" ? null : toInt(body.canale_id),
        body.codigocanal ?? null,
        body.recibo_id == null || body.recibo_id === "" ? null : toInt(body.recibo_id),

        toInt(body.plane_id, 0),
        toInt(body.moneda_id, 0),
        toInt(body.tarifa_id, 0),

        body.total == null || body.total === "" ? null : toFloat(body.total),
        body.cambio == null || body.cambio === "" ? null : toFloat(body.cambio),
        body.pasajeros == null || body.pasajeros === "" ? null : toInt(body.pasajeros),

        body.status === undefined ? 1 : toInt(body.status, 1),
        body.status2 === undefined ? 1 : toInt(body.status2, 1),

        editado,
        body.codigo ?? "",

        toInt(body.proveedore_id, 0),
        body.comentario ?? "",

        editado,

        body.anulacion ?? "",
        toMysqlDatetime(body.fechaanulacion),
        body.anuladopor ?? null,

        toBoolInt(body.enviado, 0),
        body.razonedicion ?? null,
        toMysqlDatetime(body.fechaedicion),
        editado,
        body.editadopor ?? null,

        extendido,
        toBoolInt(body.extension, 0),
        body.voucherid == null || body.voucherid === "" ? 0 : toInt(body.voucherid, 0),
        body.razonextension ?? "",
        toBoolInt(body.solicitudextension, 0),
        toMysqlDatetime(body.fechasolextension),
        body.solextensionpor ?? null,

        extendido === 1 ? toMysqlDatetime(body.fechaextension) : null,

        body.extendidopor ?? null,
        toBoolInt(body.limiteextension, 0),

        id,
      ]
    );

    // sync voucher_id
    if (prev.cotizacione_id && prev.cotizacione_id !== cotizacione_id) {
      await cx.query(
        `UPDATE cotizaciones SET voucher_id=0 WHERE id=? AND voucher_id=?`,
        [prev.cotizacione_id, id]
      );
    }
    if (cotizacione_id) {
      await cx.query(`UPDATE cotizaciones SET voucher_id=? WHERE id=?`, [id, cotizacione_id]);
    }

    if (db) await cx.commit();

    return res.json({ ok: true });
  } catch (e) {
    if (db) {
      try { await db.rollback(); } catch {}
    }
    console.error("updateVoucherAdmin error:", e);
    return res.status(500).json({ ok: false, error: "Error editando voucher" });
  } finally {
    if (db) {
      try { db.release(); } catch {}
    }
  }
};

exports.deleteVoucherAdmin = async (req, res) => {
  let db;
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id) || id <= 0) {
      return res.status(400).json({ ok: false, error: "ID inválido" });
    }

    const [[prev]] = await conn.query(
      `SELECT id, cotizacione_id FROM vouchers WHERE id=? LIMIT 1`,
      [id]
    );
    if (!prev) return res.status(404).json({ ok: false, error: "Voucher no encontrado" });

    db = (await conn.getConnection?.()) || null;
    const cx = db || conn;
    if (db) await cx.beginTransaction();

    await cx.query(`DELETE FROM vouchers WHERE id=? LIMIT 1`, [id]);

    if (prev.cotizacione_id) {
      await cx.query(
        `UPDATE cotizaciones SET voucher_id=0 WHERE id=? AND voucher_id=?`,
        [prev.cotizacione_id, id]
      );
    }

    if (db) await cx.commit();

    return res.json({ ok: true });
  } catch (e) {
    if (db) {
      try { await db.rollback(); } catch {}
    }
    console.error("deleteVoucherAdmin error:", e);
    return res.status(500).json({ ok: false, error: "Error eliminando voucher" });
  } finally {
    if (db) {
      try { db.release(); } catch {}
    }
  }
};