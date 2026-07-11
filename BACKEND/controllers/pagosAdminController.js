// controllers/pagosAdminController.js
const { conn } = require("../config/db");

function toInt(v, def = 0) {
  const n = Number(v);
  return Number.isFinite(n) ? n : def;
}
function toFloat(v, def = 0) {
  const n = Number(String(v ?? "").replace(",", "."));
  return Number.isFinite(n) ? n : def;
}

/**
 * Convierte:
 * - ISO (2026-02-20T16:25:39.000Z) -> 2026-02-20 16:25:39
 * - Date -> 2026-02-20 16:25:39
 * - "YYYY-MM-DD HH:mm:ss" -> igual
 * - "YYYY-MM-DD" -> YYYY-MM-DD 00:00:00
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

  if (/^\d{4}-\d{2}-\d{2}\s\d{2}:\d{2}:\d{2}$/.test(s)) return s;
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return `${s} 00:00:00`;

  const d = new Date(s);
  if (!Number.isNaN(d.getTime())) {
    const pad = (n) => String(n).padStart(2, "0");
    return (
      `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` +
      ` ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
    );
  }

  return null;
}

exports.listPagosAdmin = async (req, res) => {
  try {
    const { q = "", status = "", page = "1", per_page = "15", order = "desc" } = req.query;

    const where = [];
    const params = [];

    if (status !== "") {
      where.push("p.status = ?");
      params.push(toInt(status));
    }

    if (q) {
      const like = `%${String(q).trim()}%`;
      const qNum = Number(q);
      const isNum = Number.isFinite(qNum);

      where.push(`
        (
          p.referencia LIKE ?
          OR p.paypal LIKE ?
          OR p.metodo LIKE ?
          OR CAST(p.id AS CHAR) LIKE ?
          OR CAST(p.cotizacione_id AS CHAR) LIKE ?
          ${isNum ? "OR p.id = ? OR p.cotizacione_id = ?" : ""}
        )
      `);

      params.push(like, like, like, like, like);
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
      FROM pagos p
      ${whereSql}
      `,
      params
    );

    const total = Number(countRow?.total || 0);
    const total_pages = Math.max(1, Math.ceil(total / perPage));

    const [rows] = await conn.query(
      `
      SELECT
        p.*,
        c.emailcp   AS cotizacion_emailcp,
        c.telefonocp AS cotizacion_telefonocp,
        c.nombrecp  AS cotizacion_nombrecp,
        c.apellidocp AS cotizacion_apellidocp,
        c.salida    AS cotizacion_salida,
        c.retorno   AS cotizacion_retorno
      FROM pagos p
      LEFT JOIN cotizaciones c ON c.id = p.cotizacione_id
      ${whereSql}
      ORDER BY p.id ${ord}
      LIMIT ? OFFSET ?
      `,
      [...params, perPage, offset]
    );

    return res.json({
      ok: true,
      data: rows,
      page: pageNum,
      per_page: perPage,
      total,
      total_pages,
    });
  } catch (err) {
    console.error("listPagosAdmin error:", err);
    return res.status(500).json({ ok: false, error: "Error listando pagos" });
  }
};

exports.getPagoAdmin = async (req, res) => {
  try {
    const id = toInt(req.params.id);
    if (!id) return res.status(400).json({ ok: false, error: "ID inválido" });

    const [[row]] = await conn.query(
      `
      SELECT p.*,
        c.emailcp   AS cotizacion_emailcp,
        c.telefonocp AS cotizacion_telefonocp,
        c.nombrecp  AS cotizacion_nombrecp,
        c.apellidocp AS cotizacion_apellidocp,
        c.salida    AS cotizacion_salida,
        c.retorno   AS cotizacion_retorno
      FROM pagos p
      LEFT JOIN cotizaciones c ON c.id = p.cotizacione_id
      WHERE p.id = ?
      LIMIT 1
      `,
      [id]
    );

    if (!row) return res.status(404).json({ ok: false, error: "Pago no encontrado" });
    return res.json({ ok: true, data: row });
  } catch (err) {
    console.error("getPagoAdmin error:", err);
    return res.status(500).json({ ok: false, error: "Error obteniendo pago" });
  }
};

exports.createPagoAdmin = async (req, res) => {
  try {
    const b = req.body || {};

    const payload = {
      status: b.status === "" || b.status == null ? 1 : toInt(b.status, 1),
      recibo_id: toInt(b.recibo_id, 0),
      cotizacione_id: toInt(b.cotizacione_id, 0),
      proveedore_id: toInt(b.proveedore_id, 0),
      canale_id: b.canale_id === "" || b.canale_id == null ? null : toInt(b.canale_id),
      monto: toFloat(b.monto, 0),
      referencia: (b.referencia ?? "S/R").toString().trim() || "S/R",
      // fechapago es TIMESTAMP con default; si mandas algo lo convertimos
      fechapago: b.fechapago ? toMysqlDatetime(b.fechapago) : null,
      img: (b.img ?? "").toString(),
      imgdir: (b.imgdir ?? "").toString(),
      creator: (b.creator ?? "").toString(),
      created: (b.created ?? "").toString().slice(0, 10) || null, // DATE
      paypal: (b.paypal ?? "").toString(),
      metodo: (b.metodo ?? null),
      anulacion: (b.anulacion ?? "").toString(),
      fechaanulado: b.fechaanulado ? toMysqlDatetime(b.fechaanulado) : null,
    };

    if (!payload.cotizacione_id) {
      return res.status(400).json({ ok: false, error: "cotizacione_id es obligatorio" });
    }

    // created si no viene -> CURDATE()
    // fechapago si no viene -> CURRENT_TIMESTAMP (por default)
    const [result] = await conn.query(
      `
      INSERT INTO pagos
      (
        status, recibo_id, cotizacione_id, proveedore_id, canale_id,
        monto, referencia, fechapago,
        img, imgdir, creator, created,
        paypal, metodo, anulacion, fechaanulado
      )
      VALUES
      (
        ?, ?, ?, ?, ?,
        ?, ?, ${payload.fechapago ? "?" : "CURRENT_TIMESTAMP"},
        ?, ?, ?, ${payload.created ? "?" : "CURDATE()"},
        ?, ?, ?, ?
      )
      `,
      [
        payload.status,
        payload.recibo_id,
        payload.cotizacione_id,
        payload.proveedore_id,
        payload.canale_id,

        payload.monto,
        payload.referencia,
        ...(payload.fechapago ? [payload.fechapago] : []),

        payload.img,
        payload.imgdir,
        payload.creator,
        ...(payload.created ? [payload.created] : []),

        payload.paypal,
        payload.metodo,
        payload.anulacion,
        payload.fechaanulado,
      ]
    );

    const id = result.insertId;
    const [[row]] = await conn.query(`SELECT * FROM pagos WHERE id = ? LIMIT 1`, [id]);
    return res.status(201).json({ ok: true, data: row });
  } catch (err) {
    console.error("createPagoAdmin error:", err);
    return res.status(500).json({ ok: false, error: "Error creando pago" });
  }
};

exports.updatePagoAdmin = async (req, res) => {
  try {
    const id = toInt(req.params.id);
    if (!id) return res.status(400).json({ ok: false, error: "ID inválido" });

    const b = req.body || {};
    const fields = [];
    const params = [];

    const setIf = (col, val) => {
      fields.push(`${col} = ?`);
      params.push(val);
    };

    if (b.status !== undefined) setIf("status", toInt(b.status, 1));
    if (b.recibo_id !== undefined) setIf("recibo_id", toInt(b.recibo_id, 0));
    if (b.cotizacione_id !== undefined) setIf("cotizacione_id", toInt(b.cotizacione_id, 0));
    if (b.proveedore_id !== undefined) setIf("proveedore_id", toInt(b.proveedore_id, 0));
    if (b.canale_id !== undefined) setIf("canale_id", b.canale_id === "" || b.canale_id == null ? null : toInt(b.canale_id));
    if (b.monto !== undefined) setIf("monto", toFloat(b.monto, 0));
    if (b.referencia !== undefined) setIf("referencia", (b.referencia ?? "S/R").toString());
    if (b.fechapago !== undefined) setIf("fechapago", b.fechapago ? toMysqlDatetime(b.fechapago) : null);
    if (b.img !== undefined) setIf("img", (b.img ?? "").toString());
    if (b.imgdir !== undefined) setIf("imgdir", (b.imgdir ?? "").toString());
    if (b.creator !== undefined) setIf("creator", (b.creator ?? "").toString());
    if (b.created !== undefined) setIf("created", (b.created ?? "").toString().slice(0, 10) || null);
    if (b.paypal !== undefined) setIf("paypal", (b.paypal ?? "").toString());
    if (b.metodo !== undefined) setIf("metodo", b.metodo ?? null);
    if (b.anulacion !== undefined) setIf("anulacion", (b.anulacion ?? "").toString());
    if (b.fechaanulado !== undefined) setIf("fechaanulado", b.fechaanulado ? toMysqlDatetime(b.fechaanulado) : null);

    if (!fields.length) {
      return res.status(400).json({ ok: false, error: "No hay campos para actualizar" });
    }

    params.push(id);

    await conn.query(
      `
      UPDATE pagos
      SET ${fields.join(", ")}
      WHERE id = ?
      `,
      params
    );

    const [[row]] = await conn.query(`SELECT * FROM pagos WHERE id = ? LIMIT 1`, [id]);
    if (!row) return res.status(404).json({ ok: false, error: "Pago no encontrado" });

    return res.json({ ok: true, data: row });
  } catch (err) {
    console.error("updatePagoAdmin error:", err);
    return res.status(500).json({ ok: false, error: "Error actualizando pago" });
  }
};

exports.anularPagoAdmin = async (req, res) => {
  try {
    const id = toInt(req.params.id);
    if (!id) return res.status(400).json({ ok: false, error: "ID inválido" });

    const motivo = String(req.body?.anulacion ?? "").trim();

    // IMPORTANTE: fechaanulado es DATETIME, usamos NOW() para evitar ISO
    await conn.query(
      `
      UPDATE pagos
      SET status = 0,
          anulacion = ?,
          fechaanulado = NOW()
      WHERE id = ?
      `,
      [motivo, id]
    );

    const [[row]] = await conn.query(`SELECT * FROM pagos WHERE id = ? LIMIT 1`, [id]);
    if (!row) return res.status(404).json({ ok: false, error: "Pago no encontrado" });

    return res.json({ ok: true, data: row });
  } catch (err) {
    console.error("anularPagoAdmin error:", err);
    return res.status(500).json({ ok: false, error: "Error anulando pago" });
  }
};

exports.deletePagoAdmin = async (req, res) => {
  try {
    const id = toInt(req.params.id);
    if (!id) return res.status(400).json({ ok: false, error: "ID inválido" });

    const [result] = await conn.query(`DELETE FROM pagos WHERE id = ?`, [id]);
    if (result.affectedRows === 0) return res.status(404).json({ ok: false, error: "Pago no encontrado" });

    return res.json({ ok: true, message: "Pago eliminado" });
  } catch (err) {
    console.error("deletePagoAdmin error:", err);
    return res.status(500).json({ ok: false, error: "Error eliminando pago" });
  }
};