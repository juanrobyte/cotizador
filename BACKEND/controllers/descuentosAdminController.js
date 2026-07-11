const { conn } = require("../config/db");
const { success, fail, parsePositiveInt, cleanIdArray } = require("../utils/apiResponse");

function toInt(v, def = 0) {
  const n = Number(v);
  return Number.isFinite(n) ? n : def;
}

function toFloat(v, def = 0) {
  const n = Number(String(v ?? "").replace(",", "."));
  return Number.isFinite(n) ? n : def;
}

function bool01(v, def = 0) {
  if (v === undefined || v === null || v === "") return def ? 1 : 0;
  return Number(v) ? 1 : 0;
}

async function replaceRelations(table, keyField, descuentoId, ids = []) {
  parsePositiveInt(descuentoId, "descuento_id");
  await conn.query(`DELETE FROM ${table} WHERE descuento_id = ?`, [descuentoId]);

  const cleanIds = cleanIdArray(ids);
  if (!cleanIds.length) return;

  const values = cleanIds.map((id) => [descuentoId, id]);
  await conn.query(
    `INSERT INTO ${table} (descuento_id, ${keyField}) VALUES ?`,
    [values]
  );
}

async function queryOptional(sql, params = [], fallback = []) {
  try {
    const [rows] = await conn.query(sql, params);
    return rows;
  } catch (e) {
    if (e?.code === "ER_NO_SUCH_TABLE") return fallback;
    throw e;
  }
}

// =========================
// CRUD BASE
// =========================
exports.listDescuentosAdmin = async (req, res) => {
  try {
    const {
      q = "",
      status = "",
      page = "1",
      per_page = "15",
      order = "desc",
    } = req.query;

    const where = [];
    const params = [];

    if (status !== "") {
      where.push("d.status = ?");
      params.push(toInt(status));
    }

    if (q) {
      const like = `%${String(q).trim()}%`;
      const qNum = Number(q);
      const isNum = Number.isFinite(qNum);

      where.push(`
        (
          d.nombre LIKE ?
          OR CAST(d.id AS CHAR) LIKE ?
          ${isNum ? "OR d.id = ?" : ""}
        )
      `);
      params.push(like, like);
      if (isNum) params.push(qNum);
    }

    const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
    const perPage = Math.max(5, Math.min(100, Number(per_page) || 15));
    const pageNum = Math.max(1, Number(page) || 1);
    const offset = (pageNum - 1) * perPage;
    const ord = String(order).toLowerCase() === "asc" ? "ASC" : "DESC";

    const [[countRow]] = await conn.query(
      `
      SELECT COUNT(*) AS total
      FROM descuentos d
      ${whereSql}
      `,
      params
    );

    const total = Number(countRow?.total || 0);
    const total_pages = Math.max(1, Math.ceil(total / perPage));

    const [rows] = await conn.query(
      `
      SELECT d.*
      FROM descuentos d
      ${whereSql}
      ORDER BY d.id ${ord}
      LIMIT ${perPage} OFFSET ${offset}
      `,
      params
    );

    return res.json({
      ok: true,
      descuentos: rows,
      page: pageNum,
      per_page: perPage,
      total,
      total_pages,
      order: ord.toLowerCase(),
    });
  } catch (e) {
    console.error("listDescuentosAdmin error:", e);
    return res.status(500).json({ ok: false, error: "Error listando descuentos" });
  }
};

exports.getDescuentoAdmin = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id) || id <= 0) {
      return res.status(400).json({ ok: false, error: "ID inválido" });
    }

    const [[row]] = await conn.query(
      `SELECT * FROM descuentos WHERE id = ? LIMIT 1`,
      [id]
    );

    if (!row) {
      return res.status(404).json({ ok: false, error: "Descuento no encontrado" });
    }

    return res.json({ ok: true, descuento: row });
  } catch (e) {
    console.error("getDescuentoAdmin error:", e);
    return res.status(500).json({ ok: false, error: "Error obteniendo descuento" });
  }
};

exports.createDescuentoAdmin = async (req, res) => {
  try {
    const b = req.body || {};

    const nombre = String(b.nombre || "").trim();
    if (!nombre) {
      return res.status(400).json({ ok: false, error: "nombre requerido" });
    }

    const payload = {
      nombre,
      descuento: toFloat(b.descuento, 0),
      minimo: toInt(b.minimo, 1),
      maximo: toInt(b.maximo, 1),
      mindias: toInt(b.mindias, 1),
      maxdias: toInt(b.maxdias, 1),
      status: bool01(b.status, 1),
    };

    const [exists] = await conn.query(
      `SELECT id FROM descuentos WHERE LOWER(TRIM(nombre)) = LOWER(TRIM(?)) LIMIT 1`,
      [payload.nombre]
    );

    if (exists?.length) {
      return res.status(400).json({ ok: false, error: "Ya existe un descuento con ese nombre" });
    }

    const [r] = await conn.query(
      `
      INSERT INTO descuentos (
        nombre, descuento, minimo, maximo, mindias, maxdias, status
      ) VALUES (?,?,?,?,?,?,?)
      `,
      [
        payload.nombre,
        payload.descuento,
        payload.minimo,
        payload.maximo,
        payload.mindias,
        payload.maxdias,
        payload.status,
      ]
    );

    return res.json({ ok: true, id: r.insertId });
  } catch (e) {
    console.error("createDescuentoAdmin error:", e);
    return res.status(500).json({ ok: false, error: "Error creando descuento" });
  }
};

exports.updateDescuentoAdmin = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id) || id <= 0) {
      return res.status(400).json({ ok: false, error: "ID inválido" });
    }

    const b = req.body || {};
    const nombre = String(b.nombre || "").trim();

    if (!nombre) {
      return res.status(400).json({ ok: false, error: "nombre requerido" });
    }

    const payload = {
      nombre,
      descuento: toFloat(b.descuento, 0),
      minimo: toInt(b.minimo, 1),
      maximo: toInt(b.maximo, 1),
      mindias: toInt(b.mindias, 1),
      maxdias: toInt(b.maxdias, 1),
      status: bool01(b.status, 1),
    };

    const [exists] = await conn.query(
      `
      SELECT id
      FROM descuentos
      WHERE LOWER(TRIM(nombre)) = LOWER(TRIM(?))
        AND id <> ?
      LIMIT 1
      `,
      [payload.nombre, id]
    );

    if (exists?.length) {
      return res.status(400).json({ ok: false, error: "Ya existe otro descuento con ese nombre" });
    }

    const [r] = await conn.query(
      `
      UPDATE descuentos
      SET
        nombre = ?,
        descuento = ?,
        minimo = ?,
        maximo = ?,
        mindias = ?,
        maxdias = ?,
        status = ?
      WHERE id = ?
      LIMIT 1
      `,
      [
        payload.nombre,
        payload.descuento,
        payload.minimo,
        payload.maximo,
        payload.mindias,
        payload.maxdias,
        payload.status,
        id,
      ]
    );

    if (!r.affectedRows) {
      return res.status(404).json({ ok: false, error: "Descuento no encontrado" });
    }

    return res.json({ ok: true });
  } catch (e) {
    console.error("updateDescuentoAdmin error:", e);
    return res.status(500).json({ ok: false, error: "Error actualizando descuento" });
  }
};

exports.deleteDescuentoAdmin = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id) || id <= 0) {
      return res.status(400).json({ ok: false, error: "ID inválido" });
    }

    await conn.query(`DELETE FROM descuentos_planes WHERE descuento_id = ?`, [id]);
    await conn.query(`DELETE FROM descuentos_paises WHERE descuento_id = ?`, [id]);
    await conn.query(`DELETE FROM descuentos_destinos WHERE descuento_id = ?`, [id]);
    await conn.query(`DELETE FROM descuentos_proveedores WHERE descuento_id = ?`, [id]);
    await conn.query(`DELETE FROM descuentos_tclientes WHERE descuento_id = ?`, [id]);

    const [r] = await conn.query(
      `DELETE FROM descuentos WHERE id = ? LIMIT 1`,
      [id]
    );

    if (!r.affectedRows) {
      return res.status(404).json({ ok: false, error: "Descuento no encontrado" });
    }

    return res.json({ ok: true });
  } catch (e) {
    console.error("deleteDescuentoAdmin error:", e);
    return res.status(500).json({ ok: false, error: "Error eliminando descuento" });
  }
};

// =========================
// CATÁLOGOS
// =========================
exports.getDescuentoCatalogosAdmin = async (req, res) => {
  try {
    const [planes] = await conn.query(
      `SELECT id, nombre FROM planes WHERE status = 1 ORDER BY nombre ASC`
    );

    const [paises, destinos, proveedores, tclientes] = await Promise.all([
      queryOptional(`SELECT id, nombre FROM paises WHERE status = 1 ORDER BY nombre ASC`),
      queryOptional(`SELECT id, nombre FROM destinos WHERE status = 1 ORDER BY nombre ASC`),
      queryOptional(`
        SELECT
          id,
          CASE
            WHEN TRIM(COALESCE(nombrecomercial, '')) <> '' THEN nombrecomercial
            ELSE razonsocial
          END AS nombre
        FROM proveedores
        WHERE status = 1
        ORDER BY nombre ASC
      `),
      queryOptional(`SELECT id, nombre FROM tclientes WHERE status = 1 ORDER BY nombre ASC`),
    ]);

    return success(res, {
      planes,
      paises,
      destinos,
      proveedores,
      tclientes,
    });
  } catch (e) {
    console.error("getDescuentoCatalogosAdmin error:", e);
    return fail(res, 500, "Error cargando catálogos");
  }
};

// =========================
// GET RELACIONES
// =========================
exports.getDescuentoPlanesAdmin = async (req, res) => {
  try {
    const descuentoId = parsePositiveInt(req.params.id, "ID");
    const [rows] = await conn.query(
      `SELECT plane_id FROM descuentos_planes WHERE descuento_id = ?`,
      [descuentoId]
    );
    return success(res, { plane_ids: rows.map((r) => Number(r.plane_id)) });
  } catch (e) {
    console.error("getDescuentoPlanesAdmin error:", e);
    return fail(res, e.status || 500, e.status ? e.message : "Error obteniendo planes del descuento");
  }
};

exports.getDescuentoPaisesAdmin = async (req, res) => {
  try {
    const descuentoId = parsePositiveInt(req.params.id, "ID");
    const [rows] = await conn.query(
      `SELECT paise_id FROM descuentos_paises WHERE descuento_id = ?`,
      [descuentoId]
    );
    return success(res, { paise_ids: rows.map((r) => Number(r.paise_id)) });
  } catch (e) {
    console.error("getDescuentoPaisesAdmin error:", e);
    return fail(res, e.status || 500, e.status ? e.message : "Error obteniendo países del descuento");
  }
};

exports.getDescuentoDestinosAdmin = async (req, res) => {
  try {
    const descuentoId = parsePositiveInt(req.params.id, "ID");
    const [rows] = await conn.query(
      `SELECT destino_id FROM descuentos_destinos WHERE descuento_id = ?`,
      [descuentoId]
    );
    return success(res, { destino_ids: rows.map((r) => Number(r.destino_id)) });
  } catch (e) {
    console.error("getDescuentoDestinosAdmin error:", e);
    return fail(res, e.status || 500, e.status ? e.message : "Error obteniendo destinos del descuento");
  }
};

exports.getDescuentoProveedoresAdmin = async (req, res) => {
  try {
    const descuentoId = parsePositiveInt(req.params.id, "ID");
    const rows = await queryOptional(
      `SELECT proveedore_id FROM descuentos_proveedores WHERE descuento_id = ?`,
      [descuentoId]
    );
    return success(res, { proveedore_ids: rows.map((r) => Number(r.proveedore_id)) });
  } catch (e) {
    console.error("getDescuentoProveedoresAdmin error:", e);
    return fail(res, e.status || 500, e.status ? e.message : "Error obteniendo proveedores del descuento");
  }
};

exports.getDescuentoTClientesAdmin = async (req, res) => {
  try {
    const descuentoId = parsePositiveInt(req.params.id, "ID");
    const rows = await queryOptional(
      `SELECT tcliente_id FROM descuentos_tclientes WHERE descuento_id = ?`,
      [descuentoId]
    );
    return success(res, { tcliente_ids: rows.map((r) => Number(r.tcliente_id)) });
  } catch (e) {
    console.error("getDescuentoTClientesAdmin error:", e);
    return fail(res, e.status || 500, e.status ? e.message : "Error obteniendo tipos de cliente del descuento");
  }
};

// =========================
// SAVE RELACIONES
// =========================
exports.saveDescuentoPlanesAdmin = async (req, res) => {
  try {
    const descuentoId = Number(req.params.id);
    await replaceRelations("descuentos_planes", "plane_id", descuentoId, req.body?.plane_ids || []);
    return res.json({ ok: true });
  } catch (e) {
    console.error("saveDescuentoPlanesAdmin error:", e);
    return res.status(500).json({ ok: false, error: "Error guardando planes del descuento" });
  }
};

exports.saveDescuentoPaisesAdmin = async (req, res) => {
  try {
    const descuentoId = Number(req.params.id);
    await replaceRelations("descuentos_paises", "paise_id", descuentoId, req.body?.paise_ids || []);
    return res.json({ ok: true });
  } catch (e) {
    console.error("saveDescuentoPaisesAdmin error:", e);
    return res.status(500).json({ ok: false, error: "Error guardando países del descuento" });
  }
};

exports.saveDescuentoDestinosAdmin = async (req, res) => {
  try {
    const descuentoId = Number(req.params.id);
    await replaceRelations("descuentos_destinos", "destino_id", descuentoId, req.body?.destino_ids || []);
    return res.json({ ok: true });
  } catch (e) {
    console.error("saveDescuentoDestinosAdmin error:", e);
    return res.status(500).json({ ok: false, error: "Error guardando destinos del descuento" });
  }
};

exports.saveDescuentoProveedoresAdmin = async (req, res) => {
  try {
    const descuentoId = Number(req.params.id);
    await replaceRelations("descuentos_proveedores", "proveedore_id", descuentoId, req.body?.proveedore_ids || []);
    return res.json({ ok: true });
  } catch (e) {
    console.error("saveDescuentoProveedoresAdmin error:", e);
    return res.status(500).json({ ok: false, error: "Error guardando proveedores del descuento" });
  }
};

exports.saveDescuentoTClientesAdmin = async (req, res) => {
  try {
    const descuentoId = Number(req.params.id);
    await replaceRelations("descuentos_tclientes", "tcliente_id", descuentoId, req.body?.tcliente_ids || []);
    return res.json({ ok: true });
  } catch (e) {
    console.error("saveDescuentoTClientesAdmin error:", e);
    return res.status(500).json({ ok: false, error: "Error guardando tipos de cliente del descuento" });
  }
};
