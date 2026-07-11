// cotizacionesAdminController.js
const { conn } = require("../config/db");
const { success, fail, parsePositiveInt } = require("../utils/apiResponse");
const { ensureVoucherForCotizacion } = require("../services/vouchersService");

function toMoney(v) {
  const n = Number(v || 0);
  return Number.isFinite(n) ? Number(n.toFixed(2)) : 0;
}

// Caracas datetime string: "YYYY-MM-DD HH:mm:ss"
function caracasNowSql() {
  return new Date().toLocaleString("sv-SE", {
    timeZone: "America/Caracas",
    hour12: false,
  });
}

exports.listCotizacionesAdmin = async (req, res) => {
  try {
    const {
      q = "",
      status = "",
      date_from = "",
      date_to = "",
      page = "1",
      per_page = "15",
      order = "desc",
    } = req.query;

    const where = [];
    const params = [];

    if (q) {
      const like = `%${String(q).trim()}%`;
      where.push(
        `(c.emailcp LIKE ? OR c.telefonocp LIKE ? OR c.nombrecp LIKE ? OR c.apellidocp LIKE ? OR CAST(c.id AS CHAR) LIKE ?)`
      );
      params.push(like, like, like, like, like);
    }

    if (status !== "") {
      where.push(`c.status = ?`);
      params.push(Number(status));
    }

    if (date_from) {
      where.push(`c.created >= ?`);
      params.push(`${date_from} 00:00:00`);
    }
    if (date_to) {
      where.push(`c.created <= ?`);
      params.push(`${date_to} 23:59:59`);
    }

    const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

    const perPage = Math.max(5, Math.min(100, Number(per_page) || 15));
    const pageNum = Math.max(1, Number(page) || 1);
    const offset = (pageNum - 1) * perPage;

    const ord = String(order).toLowerCase() === "asc" ? "ASC" : "DESC";

    const [[countRow]] = await conn.query(
      `SELECT COUNT(*) AS total FROM cotizaciones c ${whereSql}`,
      params
    );
    const total = Number(countRow?.total || 0);
    const total_pages = Math.max(1, Math.ceil(total / perPage));

    const sql = `
      SELECT
        c.*,
        p_origen.nombre AS pais_origen_nombre,
        pl.nombre AS plan_nombre,
        m.nombre AS moneda_nombre,
        p_dest.nombre AS pais_destino_nombre,
        cd.destino_id AS destino_id
      FROM cotizaciones c
      LEFT JOIN paises p_origen ON p_origen.id = c.paise_id
      LEFT JOIN planes pl ON pl.id = c.plane_id
      LEFT JOIN monedas m ON m.id = c.moneda_id

      LEFT JOIN (
        SELECT cotizacione_id, MIN(destino_id) AS destino_id
        FROM cotizaciones_destinos
        GROUP BY cotizacione_id
      ) cd ON cd.cotizacione_id = c.id

      LEFT JOIN paises p_dest ON p_dest.id = cd.destino_id
      ${whereSql}
      ORDER BY c.id ${ord}
      LIMIT ${perPage} OFFSET ${offset}
    `;

    const [rows] = await conn.query(sql, params);

    return res.json({
      ok: true,
      cotizaciones: rows,
      page: pageNum,
      per_page: perPage,
      total,
      total_pages,
      order: ord.toLowerCase(),
    });
  } catch (e) {
    console.error("listCotizacionesAdmin error:", e);
    return res.status(500).json({ ok: false, error: "Error listando cotizaciones" });
  }
};

exports.getCotizacionAdmin = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id) || id <= 0)
      return res.status(400).json({ ok: false, error: "ID inválido" });

    const [[row]] = await conn.query(
      `
      SELECT
        c.*,
        cd.destino_id AS destino_id,
        cd.destino_ids AS destino_ids
      FROM cotizaciones c
      LEFT JOIN (
        SELECT cotizacione_id, MIN(destino_id) AS destino_id, GROUP_CONCAT(destino_id ORDER BY destino_id ASC) AS destino_ids
        FROM cotizaciones_destinos
        GROUP BY cotizacione_id
      ) cd ON cd.cotizacione_id = c.id
      WHERE c.id = ?
      LIMIT 1
      `,
      [id]
    );

    if (!row) return res.status(404).json({ ok: false, error: "Cotización no encontrada" });
    row.destino_ids = row.destino_ids ? String(row.destino_ids).split(",") : [];
    const [viajerosRows] = await conn.query(
      `SELECT edad FROM cotizaciones_viajeros WHERE cotizacione_id=? ORDER BY id ASC`,
      [id]
    );
    row.passenger_ages = viajerosRows.map((v) => String(v.edad ?? ""));
    return res.json({ ok: true, cotizacion: row });
  } catch (e) {
    console.error("getCotizacionAdmin error:", e);
    return res.status(500).json({ ok: false, error: "Error obteniendo cotización" });
  }
};

exports.updateCotizacionAdmin = async (req, res) => {
  let db;
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id) || id <= 0)
      return res.status(400).json({ ok: false, error: "ID inválido" });

    const body = req.body || {};
    const destinoIds = Array.isArray(body.destino_ids)
      ? body.destino_ids.map(Number).filter((n) => Number.isFinite(n) && n > 0)
      : [Number(body.destino_id || 0)].filter((n) => Number.isFinite(n) && n > 0);
    const passengerAges = Array.isArray(body.passenger_ages)
      ? body.passenger_ages.map(Number).filter((n) => Number.isFinite(n) && n >= 0 && n <= 120)
      : [];

    // ✅ nuevo nombre (frontend manda proveedor)
    const proveedor_id = Number(body.proveedor ?? body.proveedore_id ?? 0) || 0;

    db = (await conn.getConnection?.()) || null;
    const cx = db || conn;

    if (db) await cx.beginTransaction();

    await cx.query(
      `
      UPDATE cotizaciones
      SET
        plane_id=?,
        salida=?,
        retorno=?,
        paise_id=?,
        dias=?,
        viajeros=?,
        moneda_id=?,
        abrev=?,
        tarifa=?,
        totalplan=?,
        totaldescuento=?,
        totalincremento=?,
        totalupgrades=?,
        impuesto=?,
        total=?,
        tipocambio=?,
        totalcambio=?,
        metodopago=?,
        status=?,
        status2=?,
        contactoemergencia=?,
        telefonoemergencia=?,
        emailemergencia=?,
        emailcp=?,
        telefonocp=?,
        nombrecp=?,
        apellidocp=?,
        nacimientocp=?,
        tipodoccp=?,
        documentocp=?,
        generocp=?,
        direccioncp=?,
        proveedore_id=?,
        recibo_id=?,
        pago_id=?,
        voucher_id=?
      WHERE id=?
      LIMIT 1
      `,
      [
        Number(body.plane_id || 0),
        body.salida,
        body.retorno,
        Number(body.paise_id || 0),
        Number(body.dias || 0),
        Number(body.viajeros || 1),
        Number(body.moneda_id || 0),
        body.abrev || null,
        Number(body.tarifa || 0),
        Number(body.totalplan || 0),
        Number(body.totaldescuento || 0),
        Number(body.totalincremento || 0),
        Number(body.totalupgrades || 0),
        Number(body.impuesto || 0),
        Number(body.total || 0),
        Number(body.tipocambio || 1),
        Number(body.totalcambio || 0),
        body.metodopago || "",
        Number(body.status) ? 1 : 0,
        Number(body.status2) ? 1 : 0,
        body.contactoemergencia || "",
        body.telefonoemergencia || "",
        body.emailemergencia || "",
        body.emailcp || "",
        body.telefonocp || "",
        body.nombrecp || null,
        body.apellidocp || null,
        body.nacimientocp || null,
        body.tipodoccp || null,
        body.documentocp || null,
        body.generocp || null,
        body.direccioncp || null,
        proveedor_id,
        Number(body.recibo_id || 0),
        Number(body.pago_id || 0),
        Number(body.voucher_id || 0),
        id,
      ]
    );

    if (destinoIds.length) {
      await cx.query(`DELETE FROM cotizaciones_destinos WHERE cotizacione_id=?`, [id]);
      for (const destinoId of destinoIds) {
        await cx.query(
          `INSERT INTO cotizaciones_destinos (cotizacione_id, destino_id) VALUES (?, ?)`,
          [id, destinoId]
        );
      }
    }

    if (passengerAges.length) {
      await cx.query(`DELETE FROM cotizaciones_viajeros WHERE cotizacione_id=?`, [id]);
      for (const age of passengerAges) {
        await cx.query(
          `INSERT INTO cotizaciones_viajeros (cotizacione_id, edad) VALUES (?, ?)`,
          [id, age]
        );
      }
    }

    if (db) await cx.commit();

    return res.json({ ok: true });
  } catch (e) {
    if (db) {
      try {
        await db.rollback();
      } catch {}
    }
    console.error("updateCotizacionAdmin error:", e);
    return res.status(500).json({ ok: false, error: "Error editando cotización" });
  } finally {
    if (db) {
      try {
        db.release();
      } catch {}
    }
  }
};

exports.deleteCotizacionAdmin = async (req, res) => {
  let db;
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id) || id <= 0)
      return res.status(400).json({ ok: false, error: "ID inválido" });

    db = (await conn.getConnection?.()) || null;
    const cx = db || conn;

    if (db) await cx.beginTransaction();

    await cx.query(`DELETE FROM cotizaciones_destinos WHERE cotizacione_id=?`, [id]);
    await cx.query(`DELETE FROM cotizaciones WHERE id=? LIMIT 1`, [id]);

    if (db) await cx.commit();

    return res.json({ ok: true });
  } catch (e) {
    if (db) {
      try {
        await db.rollback();
      } catch {}
    }
    console.error("deleteCotizacionAdmin error:", e);
    return res.status(500).json({ ok: false, error: "Error eliminando cotización" });
  } finally {
    if (db) {
      try {
        db.release();
      } catch {}
    }
  }
};

exports.createCotizacionAdmin = async (req, res) => {
  try {
    const body = req.body || {};

    const salida = body.salida;
    const retorno = body.retorno;
    const paise_id = Number(body.paise_id);
    const dias = Number(body.dias);
    const viajeros = Number(body.viajeros ?? 1);
    const emailcp = String(body.emailcp || "").trim();
    const telefonocp = String(body.telefonocp || "").trim();

    if (!salida || !retorno) {
      return res.status(400).json({ ok: false, error: "Faltan fechas: salida y retorno" });
    }
    if (!Number.isFinite(paise_id) || paise_id <= 0) {
      return res.status(400).json({ ok: false, error: "paise_id inválido" });
    }
    if (!Number.isFinite(dias) || dias <= 0) {
      return res.status(400).json({ ok: false, error: "dias inválido" });
    }
    if (!emailcp) return res.status(400).json({ ok: false, error: "emailcp es requerido" });
    if (!telefonocp) return res.status(400).json({ ok: false, error: "telefonocp es requerido" });

    const plane_id = Number(body.plane_id ?? 0) || 0;
    const moneda_id = Number(body.moneda_id ?? 0) || 0;
    const abrev = body.abrev ? String(body.abrev).trim() : null;

    const tarifa = Number(body.tarifa ?? 0) || 0;
    const totalplan = Number(body.totalplan ?? 0) || 0;
    const totaldescuento = Number(body.totaldescuento ?? 0) || 0;
    const totalincremento = Number(body.totalincremento ?? 0) || 0;
    const totalupgrades = Number(body.totalupgrades ?? 0) || 0;
    const impuesto = Number(body.impuesto ?? 0) || 0;
    const total = Number(body.total ?? 0) || 0;
    const tipocambio = Number(body.tipocambio ?? 1) || 1;
    const totalcambio = Number(body.totalcambio ?? 0) || 0;

    const metodopago = body.metodopago ? String(body.metodopago).trim() : "";
    const status = body.status === undefined ? 1 : Number(body.status) ? 1 : 0;
    const status2 = body.status2 === undefined ? 1 : Number(body.status2) ? 1 : 0;

    const contactoemergencia = body.contactoemergencia ? String(body.contactoemergencia).trim() : "";
    const telefonoemergencia = body.telefonoemergencia ? String(body.telefonoemergencia).trim() : "";
    const emailemergencia = body.emailemergencia ? String(body.emailemergencia).trim() : "";

    const nombrecp = body.nombrecp ? String(body.nombrecp).trim() : null;
    const apellidocp = body.apellidocp ? String(body.apellidocp).trim() : null;
    const nacimientocp = body.nacimientocp || null;
    const tipodoccp = body.tipodoccp ? String(body.tipodoccp).trim() : null;
    const documentocp = body.documentocp ? String(body.documentocp).trim() : null;
    const generocp = body.generocp ? String(body.generocp).trim() : null;
    const direccioncp = body.direccioncp ? String(body.direccioncp).trim() : null;

    const proveedore_id = Number(body.proveedor ?? body.proveedore_id ?? 0) || 0;
    const recibo_id = Number(body.recibo_id ?? 0) || 0;
    const pago_id = Number(body.pago_id ?? 0) || 0;
    const voucher_id = Number(body.voucher_id ?? 0) || 0;

    const created = caracasNowSql();
    const creator = req.user
      ? `id:${req.user.id} ${req.user.email || ""}`.trim()
      : "system";

    const [result] = await conn.query(
      `
      INSERT INTO cotizaciones (
        plane_id, salida, retorno, paise_id, dias, viajeros,
        moneda_id, abrev, tarifa,
        totalplan, totaldescuento, totalincremento, totalupgrades,
        impuesto, total, tipocambio, totalcambio,
        metodopago, status, status2,
        contactoemergencia, telefonoemergencia, emailemergencia,
        emailcp, telefonocp, nombrecp, apellidocp, nacimientocp,
        tipodoccp, documentocp, generocp, direccioncp,
        created, creator,
        proveedore_id, recibo_id, pago_id, voucher_id
      ) VALUES (
        ?, ?, ?, ?, ?, ?,
        ?, ?, ?,
        ?, ?, ?, ?,
        ?, ?, ?, ?,
        ?, ?, ?,
        ?, ?, ?,
        ?, ?, ?, ?, ?,
        ?, ?, ?, ?,
        ?, ?,
        ?, ?, ?, ?
      )
      `,
      [
        plane_id,
        salida,
        retorno,
        paise_id,
        dias,
        viajeros,
        moneda_id,
        abrev,
        tarifa,
        totalplan,
        totaldescuento,
        totalincremento,
        totalupgrades,
        impuesto,
        total,
        tipocambio,
        totalcambio,
        metodopago,
        status,
        status2,
        contactoemergencia,
        telefonoemergencia,
        emailemergencia,
        emailcp,
        telefonocp,
        nombrecp,
        apellidocp,
        nacimientocp,
        tipodoccp,
        documentocp,
        generocp,
        direccioncp,
        created,
        creator,
        proveedore_id,
        recibo_id,
        pago_id,
        voucher_id,
      ]
    );

    return res.json({ ok: true, id: result.insertId, created, creator });
  } catch (e) {
    console.error("createCotizacionAdmin error:", e);
    return res.status(500).json({ ok: false, error: "Error creando cotización" });
  }
};

exports.finalizarCotizacionAdmin = async (req, res) => {
  let db;
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id) || id <= 0) {
      return res.status(400).json({ ok: false, error: "ID inválido" });
    }

    const body = req.body || {};
    const metodo = String(body.metodo || "").trim().toLowerCase();
    const metodosValidos = ["transferencia", "tarjeta", "paypal"];
    if (!metodosValidos.includes(metodo)) {
      return res.status(400).json({ ok: false, error: "Selecciona transferencia, tarjeta o PayPal" });
    }

    const referencia = String(body.referencia || body.paypal_order_id || body.link_pago || "").trim();
    if (!referencia) {
      return res.status(400).json({ ok: false, error: "La referencia del pago es requerida" });
    }

    db = await conn.getConnection();
    await db.beginTransaction();

    const [[cotizacion]] = await db.query(
      `SELECT * FROM cotizaciones WHERE id=? LIMIT 1 FOR UPDATE`,
      [id]
    );
    if (!cotizacion) {
      await db.rollback();
      return res.status(404).json({ ok: false, error: "Cotización no encontrada" });
    }

    const missing = [];
    if (!Number(cotizacion.plane_id || 0)) missing.push("plan");
    if (!Number(cotizacion.moneda_id || 0)) missing.push("moneda");
    if (!String(cotizacion.nombrecp || "").trim()) missing.push("nombre del titular");
    if (!String(cotizacion.apellidocp || "").trim()) missing.push("apellido del titular");
    if (!String(cotizacion.documentocp || "").trim()) missing.push("documento del titular");
    if (!String(cotizacion.emailcp || "").trim()) missing.push("email del titular");
    if (missing.length) {
      await db.rollback();
      return res.status(400).json({ ok: false, error: `Faltan datos antes de finalizar: ${missing.join(", ")}` });
    }

    let pagoId = Number(cotizacion.pago_id || 0);
    let pago = null;
    const monto = Number(body.monto ?? cotizacion.totalcambio ?? cotizacion.total ?? cotizacion.totalplan ?? 0) || 0;
    if (monto <= 0) {
      await db.rollback();
      return res.status(400).json({ ok: false, error: "El monto del pago debe ser mayor a cero" });
    }

    const creator = req.user
      ? `id:${req.user.id} ${req.user.email || ""}`.trim()
      : "system";

    if (!pagoId) {
      const [payResult] = await db.query(
        `INSERT INTO pagos
          (status, recibo_id, cotizacione_id, proveedore_id, monto, referencia, fechapago, creator, created, paypal, metodo)
         VALUES
          (1, 0, ?, ?, ?, ?, CURRENT_TIMESTAMP, ?, CURDATE(), ?, ?)`,
        [
          id,
          Number(cotizacion.proveedore_id || 0),
          monto,
          referencia,
          creator,
          metodo === "paypal" ? referencia : "",
          metodo,
        ]
      );
      pagoId = payResult.insertId;

      if (body.comprobante?.url) {
        await db.query(
          `UPDATE pagos SET img=?, imgdir=? WHERE id=? LIMIT 1`,
          [String(body.comprobante.filename || ""), String(body.comprobante.url || ""), pagoId]
        );
      }
    }

    await db.query(
      `UPDATE cotizaciones SET pago_id=?, metodopago=?, status=1, status2=1 WHERE id=? LIMIT 1`,
      [pagoId, metodo, id]
    );

    const [[pagoRow]] = await db.query(`SELECT * FROM pagos WHERE id=? LIMIT 1`, [pagoId]);
    pago = pagoRow || null;

    await db.commit();
    db.release();
    db = null;

    const voucherResult = await ensureVoucherForCotizacion(id);

    return res.json({
      ok: true,
      message: "Venta finalizada correctamente",
      cotizacion_id: id,
      pago,
      voucher: voucherResult.voucher || null,
    });
  } catch (e) {
    if (db) {
      try { await db.rollback(); } catch {}
    }
    console.error("finalizarCotizacionAdmin error:", e);
    return res.status(500).json({ ok: false, error: e.message || "Error finalizando cotización" });
  } finally {
    if (db) {
      try { db.release(); } catch {}
    }
  }
};

exports.suggestPlanesAdmin = async (req, res) => {
  try {
    const origen = Number(req.query.origen || req.query.paise_id || 0);
    const destinos = String(req.query.destinos || req.query.destino || req.query.destino_id || "")
      .split(",")
      .map(Number)
      .filter((n) => Number.isFinite(n) && n > 0);
    const dias = Number(req.query.dias || 0);
    const viajeros = Number(req.query.viajeros || 1);
    const edades = String(req.query.edades || "")
      .split(",")
      .map(Number)
      .filter((n) => Number.isFinite(n) && n >= 0 && n <= 120);
    const minAge = edades.length ? Math.min(...edades) : 0;
    const maxAge = edades.length ? Math.max(...edades) : 120;
    const moneda_id = Number(req.query.moneda_id || 0);

    if (!origen) return fail(res, 400, "Origen requerido");
    if (!destinos.length) return fail(res, 400, "Destino requerido");
    if (!dias) return fail(res, 400, "Días requerido");
    if (!moneda_id) return fail(res, 400, "Moneda requerida");

    const [[moneda]] = await conn.query(
      `SELECT id, nombre, abrev, tasa, impuesto, porcentaje, simbolo FROM monedas WHERE id=? LIMIT 1`,
      [moneda_id]
    );
    if (!moneda) return fail(res, 404, "Moneda no encontrada");

    const [categorias] = await conn.query(`SELECT id, nombre FROM categorias ORDER BY orden ASC, id ASC`);

    const [planes] = await conn.query(
      `
      SELECT
        pl.id, pl.nombre, pl.razonrecomendado, pl.masinfo, pl.proveedore_id,
        pl.incremento, pl.minincremento, pl.maxincremento, pl.porcentajeincremento,
        pr.nombrecomercial AS proveedor_nombre
      FROM planes pl
      INNER JOIN planes_paises pp ON pp.plane_id = pl.id AND pp.paise_id = ?
      INNER JOIN planes_destinos pd ON pd.plane_id = pl.id AND pd.destino_id IN (?)
      LEFT JOIN proveedores pr ON pr.id = pl.proveedore_id
      WHERE pl.status = 1
        AND ? BETWEEN pl.mindias AND pl.maxdias
        AND ? >= pl.minedad
        AND ? <= pl.maxedad
      GROUP BY pl.id
      HAVING COUNT(DISTINCT pd.destino_id) = ?
      ORDER BY COALESCE(pl.orden, 999999) ASC, pl.nombre ASC
      `,
      [origen, destinos, dias, minAge, maxAge, destinos.length]
    );

    const tasa = Number(moneda.tasa || 1) || 1;
    const impuestoPct = Number(moneda.porcentaje || 0) || 0;
    const result = [];

    for (const plan of planes) {
      const [[tarifaRow]] = await conn.query(
        `SELECT id, dia, tarifa, tarifaventa FROM planes_tarifas WHERE plane_id=? AND dia <= ? ORDER BY (dia = ?) DESC, dia DESC LIMIT 1`,
        [plan.id, dias, dias]
      );
      if (!tarifaRow) continue;

      const tarifaventa = Number(tarifaRow.tarifaventa || tarifaRow.tarifa || 0) || 0;
      const totalplan = toMoney(tarifaventa * dias * viajeros);
      let totalincremento = 0;
      if (Number(plan.incremento) === 1) {
        const min = Number(plan.minincremento || 0);
        const max = Number(plan.maxincremento || 999999);
        const pct = Number(plan.porcentajeincremento || 0);
        if (pct > 0 && dias >= min && dias <= max) totalincremento = toMoney(totalplan * (pct / 100));
      }
      const subtotal = totalplan + totalincremento;
      const impuesto = toMoney(subtotal * (impuestoPct / 100));
      const total = toMoney(subtotal + impuesto);
      const totalcambio = toMoney(total * tasa);

      const [coberturas] = await conn.query(
        `
        SELECT pc.cobertura_id, pc.alcance, c.nombre, c.categoria_id, c.destacada, c.informacion
        FROM planes_coberturas pc
        LEFT JOIN coberturas c ON c.id = pc.cobertura_id
        WHERE pc.plane_id=?
        ORDER BY c.destacada DESC, c.orden ASC, c.id ASC
        `,
        [plan.id]
      );

      result.push({
        plan,
        moneda,
        tarifa: { id: tarifaRow.id, dia: tarifaRow.dia, tarifa: Number(tarifaRow.tarifa || 0), tarifaventa },
        calc: { dias, viajeros, abrev: moneda.abrev, tasa, impuestoPct, totalplan, totaldescuento: 0, totalincremento, totalupgrades: 0, impuesto, total, totalcambio },
        categorias,
        coberturas,
      });
    }

    return success(res, { planes: result });
  } catch (e) {
    console.error("suggestPlanesAdmin error:", e);
    return fail(res, 500, "Error sugiriendo planes");
  }
};

exports.uploadPagoComprobanteAdmin = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ ok: false, error: "Archivo requerido" });
    return res.json({
      ok: true,
      file: {
        filename: req.file.filename,
        originalname: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size,
        url: `/uploads/pagos/${req.paymentProofDir}/${req.file.filename}`,
      },
    });
  } catch (e) {
    console.error("uploadPagoComprobanteAdmin error:", e);
    return res.status(500).json({ ok: false, error: "Error subiendo comprobante" });
  }
};

// ===== CATALOGOS ADMIN (PROVEEDORES / MONEDAS / PLANES) =====
exports.listProveedoresAdmin = async (req, res) => {
  try {
    const [rows] = await conn.query(
      `
      SELECT id, nombrecomercial, status
      FROM proveedores
      WHERE status = 1
      ORDER BY nombrecomercial ASC
      `
    );
    return success(res, { proveedores: rows });
  } catch (e) {
    console.error("listProveedoresAdmin error:", e);
    return fail(res, 500, "Error listando proveedores");
  }
};

exports.listMonedasAdmin = async (req, res) => {
  try {
    const [rows] = await conn.query(
      `
      SELECT id, nombre, abrev, tasa, impuesto, porcentaje, simbolo, status
      FROM monedas
      WHERE status = 1
      ORDER BY nombre ASC
      `
    );
    return success(res, { monedas: rows });
  } catch (e) {
    console.error("listMonedasAdmin error:", e);
    return fail(res, 500, "Error listando monedas");
  }
};

exports.listPlanesAdmin = async (req, res) => {
  try {
    const [rows] = await conn.query(
      `
      SELECT
        pl.id,
        pl.nombre,
        pl.proveedore_id,
        pl.status,
        pl.orden,
        pr.nombrecomercial AS proveedor_nombre
      FROM planes pl
      LEFT JOIN proveedores pr ON pr.id = pl.proveedore_id
      WHERE pl.status = 1
      ORDER BY COALESCE(pl.orden, 999999) ASC, pl.nombre ASC
      `
    );
    return success(res, { planes: rows });
  } catch (e) {
    console.error("listPlanesAdmin error:", e);
    return fail(res, 500, "Error listando planes");
  }
};

// ===== CALCULO AUTOMATICO POR PLAN (TARIFAS / DESCUENTOS / IMPUESTOS / INCREMENTOS) =====
exports.calcPlanAdmin = async (req, res) => {
  try {
    const plane_id = parsePositiveInt(req.query.plane_id, "plane_id");
    const dias = parsePositiveInt(req.query.dias, "dias");
    const viajeros = parsePositiveInt(req.query.viajeros || 1, "viajeros");
    const moneda_id = req.query.moneda_id ? parsePositiveInt(req.query.moneda_id, "moneda_id") : 0;

    if (dias > 3650) return fail(res, 400, "dias fuera de rango");
    if (viajeros > 500) return fail(res, 400, "viajeros fuera de rango");

    // Plan (proveedor e incrementos)
    const [[plan]] = await conn.query(
      `
      SELECT id, nombre, proveedore_id, incremento, minincremento, maxincremento, porcentajeincremento
      FROM planes
      WHERE id=?
      LIMIT 1
      `,
      [plane_id]
    );
    if (!plan) return fail(res, 404, "Plan no existe");

    // Moneda (tasa, porcentaje impuesto, abrev)
    let moneda = null;
    if (moneda_id) {
      const [[m]] = await conn.query(
        `
        SELECT id, nombre, abrev, tasa, impuesto, porcentaje, simbolo
        FROM monedas
        WHERE id=?
        LIMIT 1
        `,
        [moneda_id]
      );
      moneda = m || null;
    }

    const tasa = Number(moneda?.tasa ?? 1) || 1;
    const impuestoNombre = moneda?.impuesto ?? "";
    const impuestoPct = Number(moneda?.porcentaje ?? 0) || 0;
    const abrev = moneda?.abrev ?? "";

    // Tarifa exacta por día; si no hay, usar la más cercana hacia abajo.
    const [[tarifaRow]] = await conn.query(
      `
      SELECT dia, tarifa, tarifaventa
      FROM planes_tarifas
      WHERE plane_id=? AND dia <= ?
      ORDER BY (dia = ?) DESC, dia DESC
      LIMIT 1
      `,
      [plane_id, dias, dias]
    );

    const tarifa = Number(tarifaRow?.tarifa ?? 0) || 0;
    const tarifaventa = Number(tarifaRow?.tarifaventa ?? 0) || 0;

    // LOGICA: totalplan = tarifaventa * dias * viajeros (ajustable si tu negocio lo hace distinto)
    const totalplan = tarifaventa * dias * viajeros;

    // Descuento global (porque pivotes están vacías)
    const [[desc]] = await conn.query(
      `
      SELECT id, descuento
      FROM descuentos
      WHERE status=1
        AND ? BETWEEN minimo AND maximo
        AND ? BETWEEN mindias AND maxdias
      ORDER BY id DESC
      LIMIT 1
      `,
      [viajeros, dias]
    );

    const descuentoPct = Number(desc?.descuento ?? 0) || 0;
    const totaldescuento = totalplan * (descuentoPct / 100);

    // Incremento del plan
    let totalincremento = 0;
    const incOn = Number(plan.incremento) === 1;
    const minInc = Number(plan.minincremento ?? 0) || 0;
    const maxInc = Number(plan.maxincremento ?? 0) || 0;
    const incPct = Number(plan.porcentajeincremento ?? 0) || 0;

    if (incOn && incPct > 0) {
      const aplica =
        (!minInc && !maxInc) ||
        (dias >= (minInc || 0) && dias <= (maxInc || 999999));
      if (aplica) totalincremento = totalplan * (incPct / 100);
    }

    // Upgrades (por ahora 0)
    const totalupgrades = 0;

    const base = totalplan - totaldescuento + totalincremento + totalupgrades;
    const impuesto = base * (impuestoPct / 100);

    const total = base + impuesto;
    const totalcambio = total * tasa;

    return success(res, {
      plan: {
        id: plan.id,
        nombre: plan.nombre,
        proveedore_id: plan.proveedore_id,
      },
      moneda: moneda
        ? {
            id: moneda.id,
            nombre: moneda.nombre,
            abrev,
            tasa,
            impuesto: impuestoNombre,
            porcentaje: impuestoPct,
            simbolo: moneda.simbolo,
          }
        : null,
      tarifa: {
        dia: tarifaRow?.dia ?? null,
        tarifa,
        tarifaventa,
      },
      calc: {
        dias,
        viajeros,
        abrev,
        tasa,
        impuestoNombre,
        impuestoPct,
        descuentoPct,
        incPct,
        tarifa,
        tarifaventa,
        totalplan,
        totaldescuento,
        totalincremento,
        totalupgrades,
        impuesto,
        total,
        totalcambio,
      },
    });
  } catch (e) {
    console.error("calcPlanAdmin error:", e);
    return fail(res, e.status || 500, e.status ? e.message : "Error calculando plan");
  }
};
