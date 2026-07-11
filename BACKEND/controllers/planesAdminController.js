const { conn } = require("../config/db");
const { success, fail, parsePositiveInt, parsePage, cleanIdArray } = require("../utils/apiResponse");

function toInt(v, def = 0) {
  const n = Number(v);
  return Number.isFinite(n) ? n : def;
}

function toFloat(v, def = 0) {
  const n = Number(String(v ?? "").replace(",", "."));
  return Number.isFinite(n) ? n : def;
}

function toNullableInt(v) {
  if (v === undefined || v === null || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function toNullableText(v) {
  if (v === undefined || v === null) return null;
  const s = String(v);
  return s.trim() ? s : null;
}

function bool01(v, def = 0) {
  if (v === undefined || v === null || v === "") return def ? 1 : 0;
  return Number(v) ? 1 : 0;
}

function validateRange(min, max, label) {
  if (min < 0 || max < 0) throw Object.assign(new Error(`${label} no puede ser negativo`), { status: 400 });
  if (max > 0 && min > max) throw Object.assign(new Error(`${label}: mínimo no puede ser mayor al máximo`), { status: 400 });
}

function normalizePlanPayload(body = {}) {
  const nombre = String(body.nombre || "").trim();
  const nombre_eng = String(body.nombre_eng || "").trim();
  if (!nombre) throw Object.assign(new Error("nombre requerido"), { status: 400 });
  if (!nombre_eng) throw Object.assign(new Error("nombre_eng requerido"), { status: 400 });

  const mindias = toInt(body.mindias, 0);
  const maxdias = toInt(body.maxdias, 0);
  const minedad = toInt(body.minedad, 0);
  const maxedad = toInt(body.maxedad, 0);
  validateRange(mindias, maxdias, "Días");
  validateRange(minedad, maxedad, "Edades");

  const porcentajeincremento = toFloat(body.porcentajeincremento, 0);
  if (porcentajeincremento < 0 || porcentajeincremento > 1000) {
    throw Object.assign(new Error("porcentajeincremento inválido"), { status: 400 });
  }

  return {
    nombre,
    nombre_eng,
    producto_id: toNullableInt(body.producto_id),
    proveedore_id: toNullableInt(body.proveedore_id),
    status: bool01(body.status, 1),
    mindias,
    maxdias,
    minedad,
    maxedad,
    incremento: bool01(body.incremento, 0),
    minincremento: toNullableInt(body.minincremento),
    maxincremento: toInt(body.maxincremento, 0),
    porcentajeincremento,
    orden: toInt(body.orden, 0),
    recomendado: bool01(body.recomendado, 0),
    razonrecomendado: toNullableText(body.razonrecomendado),
    masinfo: toNullableText(body.masinfo),
    nacional: body.nacional === "" ? null : toNullableInt(body.nacional),
  };
}

// =========================
// PLANES CRUD
// =========================
exports.listPlanesAdmin = async (req, res) => {
  try {
    const {
      q = "",
      status = "",
      proveedor_id = "",
      recomendado = "",
      incremento = "",
      nacional = "",
      page = "1",
      per_page = "15",
      order = "desc",
    } = req.query;

    const where = [];
    const params = [];

    if (status !== "") {
      where.push(`pl.status = ?`);
      params.push(toInt(status));
    }

    if (proveedor_id !== "") {
      where.push(`pl.proveedore_id = ?`);
      params.push(toInt(proveedor_id));
    }

    if (recomendado !== "") {
      where.push(`pl.recomendado = ?`);
      params.push(toInt(recomendado));
    }

    if (incremento !== "") {
      where.push(`pl.incremento = ?`);
      params.push(Number(incremento));
    }

    if (nacional !== "") {
      where.push(`COALESCE(pl.nacional, 0) = ?`);
      params.push(toInt(nacional));
    }

    if (incremento !== "") {
      where.push(`pl.incremento = ?`);
      params.push(Number(incremento));
    }

    if (q) {
      const like = `%${String(q).trim()}%`;
      const qNum = Number(q);
      const isNum = Number.isFinite(qNum);

      where.push(`(
        pl.nombre LIKE ?
        OR pl.nombre_eng LIKE ?
        OR pr.nombrecomercial LIKE ?
        OR CAST(pl.id AS CHAR) LIKE ?
        ${isNum ? "OR pl.id = ?" : ""}
      )`);
      params.push(like, like, like, like);
      if (isNum) params.push(qNum);
    }

    const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

    const { page: pageNum, per_page: perPage, offset, order: ord } = parsePage({ page, per_page, order });

    const [[countRow]] = await conn.query(
      `
      SELECT COUNT(*) AS total
      FROM planes pl
      LEFT JOIN proveedores pr ON pr.id = pl.proveedore_id
      ${whereSql}
      `,
      params,
    );

    const total = Number(countRow?.total || 0);
    const total_pages = Math.max(1, Math.ceil(total / perPage));

    const [rows] = await conn.query(
      `
      SELECT
        pl.*,
        pr.nombrecomercial AS proveedor_nombre
      FROM planes pl
      LEFT JOIN proveedores pr ON pr.id = pl.proveedore_id
      ${whereSql}
      ORDER BY pl.id ${ord}
      LIMIT ${perPage} OFFSET ${offset}
      `,
      params,
    );

    return success(res, {
      planes: rows,
      page: pageNum,
      per_page: perPage,
      total,
      total_pages,
      order: ord.toLowerCase(),
    });
  } catch (e) {
    console.error("listPlanesAdmin error:", e);
    return fail(res, 500, "Error listando planes");
  }
};

exports.getPlanAdmin = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id, "ID");

    const [[row]] = await conn.query(
      `
      SELECT pl.*, pr.nombrecomercial AS proveedor_nombre
      FROM planes pl
      LEFT JOIN proveedores pr ON pr.id = pl.proveedore_id
      WHERE pl.id = ?
      LIMIT 1
      `,
      [id],
    );

    if (!row)
      return fail(res, 404, "Plan no encontrado");
    return success(res, { plan: row });
  } catch (e) {
    console.error("getPlanAdmin error:", e);
    return fail(res, e.status || 500, e.status ? e.message : "Error obteniendo plan");
  }
};

exports.createPlanAdmin = async (req, res) => {
  try {
    const payload = normalizePlanPayload(req.body || {});

    const [r] = await conn.query(
      `
      INSERT INTO planes (
        nombre, nombre_eng, producto_id, proveedore_id, status,
        mindias, maxdias, minedad, maxedad,
        incremento, minincremento, maxincremento, porcentajeincremento,
        orden, recomendado, razonrecomendado, masinfo, nacional
      ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
      `,
      [
        payload.nombre,
        payload.nombre_eng,
        payload.producto_id,
        payload.proveedore_id,
        payload.status,
        payload.mindias,
        payload.maxdias,
        payload.minedad,
        payload.maxedad,
        payload.incremento,
        payload.minincremento,
        payload.maxincremento,
        payload.porcentajeincremento,
        payload.orden,
        payload.recomendado,
        payload.razonrecomendado,
        payload.masinfo,
        payload.nacional,
      ],
    );

    return success(res, { id: r.insertId }, 201);
  } catch (e) {
    console.error("createPlanAdmin error:", e);
    return fail(res, e.status || 500, e.status ? e.message : "Error creando plan");
  }
};

exports.updatePlanAdmin = async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id, "ID");
    const payload = normalizePlanPayload(req.body || {});

    await conn.query(
      `
      UPDATE planes
      SET
        nombre=?,
        nombre_eng=?,
        producto_id=?,
        proveedore_id=?,
        status=?,
        mindias=?,
        maxdias=?,
        minedad=?,
        maxedad=?,
        incremento=?,
        minincremento=?,
        maxincremento=?,
        porcentajeincremento=?,
        orden=?,
        recomendado=?,
        razonrecomendado=?,
        masinfo=?,
        nacional=?
      WHERE id=?
      LIMIT 1
      `,
      [
        payload.nombre,
        payload.nombre_eng,
        payload.producto_id,
        payload.proveedore_id,
        payload.status,
        payload.mindias,
        payload.maxdias,
        payload.minedad,
        payload.maxedad,
        payload.incremento,
        payload.minincremento,
        payload.maxincremento,
        payload.porcentajeincremento,
        payload.orden,
        payload.recomendado,
        payload.razonrecomendado,
        payload.masinfo,
        payload.nacional,
        id,
      ],
    );

    return success(res);
  } catch (e) {
    console.error("updatePlanAdmin error:", e);
    return fail(res, e.status || 500, e.status ? e.message : "Error actualizando plan");
  }
};

exports.deletePlanAdmin = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id) || id <= 0) {
      return res.status(400).json({ ok: false, error: "ID inválido" });
    }

    const [r] = await conn.query(`DELETE FROM planes WHERE id=? LIMIT 1`, [id]);
    if (r.affectedRows === 0)
      return res.status(404).json({ ok: false, error: "Plan no encontrado" });

    return res.json({ ok: true });
  } catch (e) {
    console.error("deletePlanAdmin error:", e);
    return res.status(500).json({ ok: false, error: "Error eliminando plan" });
  }
};

// =========================
// TARIFAS (planes_tarifa)
// =========================
exports.getPlanTarifasAdmin = async (req, res) => {
  try {
    const plane_id = parsePositiveInt(req.params.id, "ID");
    if (!Number.isFinite(plane_id) || plane_id <= 0) {
      return res.status(400).json({ ok: false, error: "ID inválido" });
    }

    const [[plan]] = await conn.query(
      `SELECT id, mindias, maxdias FROM planes WHERE id=? LIMIT 1`,
      [plane_id],
    );
    if (!plan)
      return res.status(404).json({ ok: false, error: "Plan no encontrado" });

    const [rows] = await conn.query(
      `SELECT id, plane_id, dia, tarifa, tarifaventa FROM planes_tarifas WHERE plane_id=? ORDER BY dia ASC`,
      [plane_id],
    );

    return res.json({ ok: true, plan, tarifas: rows });
  } catch (e) {
    console.error("getPlanTarifasAdmin error:", e);
    return res
      .status(500)
      .json({ ok: false, error: "Error obteniendo tarifas" });
  }
};

exports.savePlanTarifasAdmin = async (req, res) => {
  let c;
  try {
    const plane_id = Number(req.params.id);
    const tarifas = Array.isArray(req.body?.tarifas) ? req.body.tarifas : [];

    c = await conn.getConnection();
    await c.beginTransaction();

    const [[plan]] = await c.query(
      `SELECT id, mindias, maxdias FROM planes WHERE id=? FOR UPDATE`,
      [plane_id],
    );
    if (!plan) {
      await c.rollback();
      return fail(res, 404, "Plan no encontrado");
    }

    // Reemplazo completo (simple y consistente)
    await c.query(`DELETE FROM planes_tarifas WHERE plane_id=?`, [plane_id]);

    if (tarifas.length) {
      const values = [];
      const params = [];
      const seenDays = new Set();
      for (const t of tarifas) {
        const dia = toInt(t.dia, 0);
        const tarifa = toFloat(t.tarifa, 0);
        const tarifaventa = toFloat(t.tarifaventa, 0);
        if (dia <= 0 || seenDays.has(dia)) continue;
        if (tarifa < 0 || tarifaventa < 0) {
          await c.rollback();
          return fail(res, 400, "Las tarifas no pueden ser negativas");
        }
        seenDays.add(dia);
        values.push("(?,?,?,?)");
        params.push(plane_id, dia, tarifa, tarifaventa);
      }

      if (values.length) {
        await c.query(
          `INSERT INTO planes_tarifas (plane_id, dia, tarifa, tarifaventa) VALUES ${values.join(",")}`,
          params,
        );
      }
    }

    await c.commit();
    return success(res);
  } catch (e) {
    if (c)
      try {
        await c.rollback();
      } catch {}
    console.error("savePlanTarifasAdmin error:", e);
    return fail(res, e.status || 500, e.status ? e.message : "Error guardando tarifas");
  } finally {
    if (c) c.release();
  }
};

// =========================
// PAISES / DESTINOS (sync)
// =========================
async function getAssignedIds(table, plane_id, key) {
  const [rows] = await conn.query(
    `SELECT ${key} AS id FROM ${table} WHERE plane_id=?`,
    [plane_id],
  );
  return rows.map((r) => Number(r.id)).filter((n) => Number.isFinite(n));
}

exports.getPlanPaisesAdmin = async (req, res) => {
  try {
    const plane_id = parsePositiveInt(req.params.id, "ID");
    const assigned = await getAssignedIds(
      "planes_paises",
      plane_id,
      "paise_id",
    );
    return success(res, { plane_id, paise_ids: assigned });
  } catch (e) {
    console.error("getPlanPaisesAdmin error:", e);
    return fail(res, e.status || 500, e.status ? e.message : "Error obteniendo países del plan");
  }
};

exports.savePlanPaisesAdmin = async (req, res) => {
  let c;
  try {
    const plane_id = parsePositiveInt(req.params.id, "ID");
    const paise_ids = cleanIdArray(req.body?.paise_ids);

    c = await conn.getConnection();
    await c.beginTransaction();

    const [[plan]] = await c.query(
      `SELECT id FROM planes WHERE id=? FOR UPDATE`,
      [plane_id],
    );
    if (!plan) {
      await c.rollback();
      return fail(res, 404, "Plan no encontrado");
    }

    await c.query(`DELETE FROM planes_paises WHERE plane_id=?`, [plane_id]);

    const ids = paise_ids;
    if (ids.length) {
      const values = [];
      const params = [];
      for (const id of ids) {
        values.push("(?,?)");
        params.push(plane_id, id);
      }
      await c.query(
        `INSERT INTO planes_paises (plane_id, paise_id) VALUES ${values.join(",")}`,
        params,
      );
    }

    await c.commit();
    return success(res);
  } catch (e) {
    if (c)
      try {
        await c.rollback();
      } catch {}
    console.error("savePlanPaisesAdmin error:", e);
    return fail(res, e.status || 500, e.status ? e.message : "Error guardando países del plan");
  } finally {
    if (c) c.release();
  }
};

exports.getPlanDestinosAdmin = async (req, res) => {
  try {
    const plane_id = parsePositiveInt(req.params.id, "ID");
    const assigned = await getAssignedIds(
      "planes_destinos",
      plane_id,
      "destino_id",
    );
    return success(res, { plane_id, destino_ids: assigned });
  } catch (e) {
    console.error("getPlanDestinosAdmin error:", e);
    return fail(res, e.status || 500, e.status ? e.message : "Error obteniendo destinos del plan");
  }
};

exports.savePlanDestinosAdmin = async (req, res) => {
  let c;
  try {
    const plane_id = parsePositiveInt(req.params.id, "ID");
    const destino_ids = cleanIdArray(req.body?.destino_ids);

    c = await conn.getConnection();
    await c.beginTransaction();

    const [[plan]] = await c.query(
      `SELECT id FROM planes WHERE id=? FOR UPDATE`,
      [plane_id],
    );
    if (!plan) {
      await c.rollback();
      return fail(res, 404, "Plan no encontrado");
    }

    await c.query(`DELETE FROM planes_destinos WHERE plane_id=?`, [plane_id]);

    const ids = destino_ids;
    if (ids.length) {
      const values = [];
      const params = [];
      for (const id of ids) {
        values.push("(?,?)");
        params.push(plane_id, id);
      }
      await c.query(
        `INSERT INTO planes_destinos (plane_id, destino_id) VALUES ${values.join(",")}`,
        params,
      );
    }

    await c.commit();
    return success(res);
  } catch (e) {
    if (c)
      try {
        await c.rollback();
      } catch {}
    console.error("savePlanDestinosAdmin error:", e);
    return fail(res, e.status || 500, e.status ? e.message : "Error guardando destinos del plan");
  } finally {
    if (c) c.release();
  }
};

// =========================
// COBERTURAS (sync con alcance)
// =========================
exports.getPlanCoberturasAdmin = async (req, res) => {
  try {
    const plane_id = parsePositiveInt(req.params.id, "ID");

    const [rows] = await conn.query(
      `SELECT id, cobertura_id, alcance, alcance_eng
       FROM planes_coberturas
       WHERE plane_id=?
       ORDER BY id ASC`,
      [plane_id],
    );

    return success(res, { plane_id, coberturas: rows });
  } catch (e) {
    console.error("getPlanCoberturasAdmin error:", e);
    return fail(res, e.status || 500, e.status ? e.message : "Error obteniendo coberturas del plan");
  }
};

exports.savePlanCoberturasAdmin = async (req, res) => {
  let c;
  try {
    const plane_id = parsePositiveInt(req.params.id, "ID");
    const items = Array.isArray(req.body?.coberturas)
      ? req.body.coberturas
      : [];

    c = await conn.getConnection();
    await c.beginTransaction();

    const [[plan]] = await c.query(
      `SELECT id FROM planes WHERE id=? FOR UPDATE`,
      [plane_id],
    );
    if (!plan) {
      await c.rollback();
      return fail(res, 404, "Plan no encontrado");
    }

    await c.query(`DELETE FROM planes_coberturas WHERE plane_id=?`, [plane_id]);

    const clean = [];
    const seen = new Set();
    for (const it of items) {
      const cobertura_id = Number(it.cobertura_id);
      if (!Number.isInteger(cobertura_id) || cobertura_id <= 0 || seen.has(cobertura_id)) continue;
      const alcance = String(it.alcance || "").trim();
      if (!alcance) continue;
      seen.add(cobertura_id);
      clean.push({ cobertura_id, alcance });
    }

    if (clean.length) {
      const values = [];
      const params = [];
      for (const it of clean) {
        values.push("(?,?,?,?)");
        params.push(plane_id, it.cobertura_id, it.alcance, it.alcance);
      }
      await c.query(
        `INSERT INTO planes_coberturas (plane_id, cobertura_id, alcance, alcance_eng)
         VALUES ${values.join(",")}`,
        params,
      );
    }

    await c.commit();
    return success(res);
  } catch (e) {
    if (c)
      try {
        await c.rollback();
      } catch {}
    console.error("savePlanCoberturasAdmin error:", e);
    return fail(res, e.status || 500, e.status ? e.message : "Error guardando coberturas del plan");
  } finally {
    if (c) c.release();
  }
};

// =========================
// LOOKUP: coberturas
// =========================
exports.listCoberturasAdmin = async (req, res) => {
  try {
    const { q = "" } = req.query;
    const where = [];
    const params = [];

    if (q) {
      const like = `%${String(q).trim()}%`;
      where.push(
        `(nombre LIKE ? OR nombre_eng LIKE ? OR CAST(id AS CHAR) LIKE ?)`,
      );
      params.push(like, like, like);
    }

    // no status column in coberturas; ignore "status" if sent
    const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

    const [rows] = await conn.query(
      `SELECT id, nombre, nombre_eng, categoria_id, destacada, orden, informacion, filtro
       FROM coberturas
       ${whereSql}
       ORDER BY orden ASC, id ASC`,
      params,
    );

    return success(res, { coberturas: rows });
  } catch (e) {
    console.error("listCoberturasAdmin error:", e);
    return fail(res, 500, "Error listando coberturas");
  }
};
