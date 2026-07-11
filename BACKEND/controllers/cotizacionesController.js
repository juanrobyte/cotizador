const { conn } = require("../config/db");
const { calcularCotizacion, updatePlanCotizacion } = require("../services/cotizacionesService");
const tracking = require("../services/trackingService");
const getCotizaciones = async (req, res) => {
  try {
    const query = "SELECT * FROM cotizaciones";
    const [cotizaciones] = await conn.query(query);

    res.send({ cotizaciones });
  } catch (err) {
    console.error("Error al obtener cotizaciones", err);
    res.status(500).send({ error: "DB error (cotizaciones)" });
  }
};

const postCotizacion = async (req, res) => {
  try {
    const result = await calcularCotizacion(req.body);
    res.send(result);
  } catch (err) {
    console.error("Error en la cotización", err);
    res.status(500).send({ error: "Error en /api/cotizar" });
  }
};

/**
 * PUT /api/cotizaciones/:id/titular
 * Actualiza datos del titular (cp) y contacto de emergencia en la tabla cotizaciones
 */
const putTitularCotizacion = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id) || id <= 0) {
      return res.status(400).send({ error: "ID de cotización inválido" });
    }

    const {
      nombrecp,
      apellidocp,
      nacimientocp, // "YYYY-MM-DD"
      tipodoccp,
      documentocp,
      generocp, // opcional
      direccioncp, // opcional
      contactoemergencia,
      telefonoemergencia,
      emailemergencia,
    } = req.body || {};

    // Validación mínima: titular
    if (!nombrecp || !String(nombrecp).trim() || !apellidocp || !String(apellidocp).trim()) {
      return res.status(400).send({ error: "Falta nombre o apellido del titular" });
    }

    const sql = `
      UPDATE cotizaciones
      SET
        nombrecp = ?,
        apellidocp = ?,
        nacimientocp = ?,
        tipodoccp = ?,
        documentocp = ?,
        generocp = ?,
        direccioncp = ?,
        contactoemergencia = ?,
        telefonoemergencia = ?,
        emailemergencia = ?
      WHERE id = ?
      LIMIT 1
    `;

    const params = [
      String(nombrecp).trim(),
      String(apellidocp).trim(),
      nacimientocp || null,
      tipodoccp || null,
      documentocp || null,
      generocp || null,
      direccioncp || null,
      contactoemergencia || null,
      telefonoemergencia || null,
      emailemergencia || null,
      id,
    ];

    const [result] = await conn.query(sql, params);

    if (!result.affectedRows) {
      return res.status(404).send({ error: "Cotización no encontrada" });
    }

    await tracking.updateSessionByCotizacion(id, {
      status: "travelers_completed",
      current_step: "travelers_completed",
    }).catch((e) => console.error("tracking travelers update error:", e));
    await tracking.recordEvent({
      cotizacionId: id,
      eventName: "travelers_completed",
      step: "travelers_completed",
      payload: { titular: true, emergency: !!contactoemergencia },
    }).catch((e) => console.error("tracking travelers event error:", e));

    return res.send({ ok: true, id });
  } catch (err) {
    console.error("Error putTitularCotizacion:", err);
    return res.status(500).send({ error: "Error actualizando titular" });
  }
};


/**
 * ✅ PUT /api/cotizaciones/:id/plan
 * Guarda: plane_id (en BD), tarifa, moneda_id, abrev, tipocambio, totalplan
 * Nota: el frontend puede enviar `plan_id` o `plane_id` y aquí lo aceptamos.
 */
const putPlanCotizacion = async (req, res) => {
  try {
    const cotizacionId = Number(req.params.id);
    if (!Number.isFinite(cotizacionId) || cotizacionId <= 0) {
      return res.status(400).send({ error: "ID de cotización inválido" });
    }

    const body = req.body || {};
    const plane_id = Number(body.plan_id ?? body.plane_id);

    if (!Number.isFinite(plane_id) || plane_id <= 0) {
      return res.status(400).send({ error: "plan_id (o plane_id) es requerido" });
    }

    const tarifa = body.tarifa != null ? Number(body.tarifa) : null;
    const moneda_id = body.moneda_id != null ? Number(body.moneda_id) : null;
    const abrev = body.abrev ? String(body.abrev).trim().slice(0, 5) : null;
    const tipocambio = body.tipocambio != null ? Number(body.tipocambio) : null;
    const totalplan = body.totalplan != null ? Number(body.totalplan) : null;

    const [exists] = await conn.query("SELECT id FROM cotizaciones WHERE id=? LIMIT 1", [cotizacionId]);
    if (!exists?.length) return res.status(404).send({ error: "Cotización no encontrada" });

    const result = await updatePlanCotizacion({
      cotizacionId,
      plane_id,
      tarifa,
      moneda_id,
      abrev,
      tipocambio,
      totalplan,
    });

    if (!result.affectedRows) {
      return res.status(400).send({ error: "No se pudo actualizar la cotización" });
    }

    await tracking.updateSessionByCotizacion(cotizacionId, {
      status: "plan_selected",
      current_step: "plan_selected",
      selected_plan_id: plane_id,
      selected_currency: abrev,
    }).catch((e) => console.error("tracking plan update error:", e));
    await tracking.recordEvent({
      cotizacionId,
      eventName: "plan_selected",
      step: "plan_selected",
      payload: { plan_id: plane_id, tarifa, moneda_id, abrev, totalplan },
    }).catch((e) => console.error("tracking plan event error:", e));

    return res.send({ ok: true, id: cotizacionId });
  } catch (err) {
    console.error("Error putPlanCotizacion:", err);
    return res.status(500).send({ error: "Error actualizando plan de la cotización" });
  }
};


module.exports = { getCotizaciones, postCotizacion, putTitularCotizacion ,
  putPlanCotizacion
};
