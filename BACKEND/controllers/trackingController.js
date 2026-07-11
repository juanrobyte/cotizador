const { conn } = require("../config/db");
const tracking = require("../services/trackingService");

function ok(res, data = {}) {
  return res.json({ ok: true, ...data });
}

function num(v, fallback = 0) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

const startTrackingSession = async (req, res) => {
  try {
    const result = await tracking.startSession({
      visitorUid: req.body?.visitor_uid,
      sessionUid: req.body?.session_uid,
      req,
      meta: req.body?.meta || {},
    });
    return ok(res, result);
  } catch (e) {
    console.error("startTrackingSession error:", e);
    return res.status(500).json({ ok: false, error: "Error iniciando trazabilidad" });
  }
};

const postTrackingEvent = async (req, res) => {
  try {
    const { session_uid, cotizacion_id, event_name, step, path, payload } = req.body || {};
    await tracking.recordEvent({ sessionUid: session_uid, cotizacionId: cotizacion_id, eventName: event_name, step, path, payload });
    return ok(res);
  } catch (e) {
    console.error("postTrackingEvent error:", e);
    return res.status(500).json({ ok: false, error: "Error registrando evento" });
  }
};

const patchTrackingSession = async (req, res) => {
  try {
    const session = await tracking.updateSession(req.params.sessionUid, req.body || {});
    return ok(res, { session });
  } catch (e) {
    console.error("patchTrackingSession error:", e);
    return res.status(500).json({ ok: false, error: "Error actualizando sesión" });
  }
};

const recoverTrackingSession = async (req, res) => {
  try {
    await tracking.ensureTables();
    const [[session]] = await conn.query(
      `SELECT * FROM quote_sessions WHERE session_uid=? LIMIT 1`,
      [req.params.sessionUid],
    );
    return ok(res, { session: session || null });
  } catch (e) {
    console.error("recoverTrackingSession error:", e);
    return res.status(500).json({ ok: false, error: "Error recuperando sesión" });
  }
};

const postCookieConsent = async (req, res) => {
  try {
    await tracking.recordConsent({ visitorUid: req.body?.visitor_uid, consent: req.body?.consent || {} });
    return ok(res);
  } catch (e) {
    console.error("postCookieConsent error:", e);
    return res.status(500).json({ ok: false, error: "Error guardando consentimiento" });
  }
};

const adminSummary = async (req, res) => {
  try {
    await tracking.ensureTables();
    const days = Math.min(Math.max(num(req.query.days, 30), 1), 365);
    const [counts] = await conn.query(
      `SELECT
        COUNT(*) AS sessions,
        SUM(cotizacion_id IS NOT NULL) AS quotes,
        SUM(status IN ('plan_selected','travelers_started','travelers_completed','payment_started','payment_approved','voucher_sent')) AS plan_selected,
        SUM(status IN ('payment_started','payment_approved','voucher_sent')) AS payment_started,
        SUM(status IN ('payment_approved','voucher_sent')) AS payment_approved,
        SUM(status = 'voucher_sent') AS voucher_sent
       FROM quote_sessions
       WHERE started_at >= DATE_SUB(NOW(), INTERVAL ? DAY)`,
      [days],
    );
    const row = counts?.[0] || {};
    const sessions = num(row.sessions);
    return ok(res, {
      summary: {
        sessions,
        quotes: num(row.quotes),
        plan_selected: num(row.plan_selected),
        payment_started: num(row.payment_started),
        payment_approved: num(row.payment_approved),
        voucher_sent: num(row.voucher_sent),
        conversion_rate: sessions ? Number(((num(row.payment_approved) / sessions) * 100).toFixed(2)) : 0,
      },
    });
  } catch (e) {
    console.error("adminSummary error:", e);
    return res.status(500).json({ ok: false, error: "Error obteniendo resumen" });
  }
};

const adminFunnel = async (req, res) => {
  try {
    await tracking.ensureTables();
    const days = Math.min(Math.max(num(req.query.days, 30), 1), 365);
    const steps = [
      ["Sesiones", "started_at IS NOT NULL"],
      ["Cotizaciones", "cotizacion_id IS NOT NULL"],
      ["Plan elegido", "status IN ('plan_selected','travelers_started','travelers_completed','payment_started','payment_approved','voucher_sent')"],
      ["Viajeros", "status IN ('travelers_completed','payment_started','payment_approved','voucher_sent')"],
      ["Pago iniciado", "status IN ('payment_started','payment_approved','voucher_sent')"],
      ["Pago aprobado", "status IN ('payment_approved','voucher_sent')"],
      ["Voucher", "status = 'voucher_sent'"],
    ];
    const funnel = [];
    for (const [label, condition] of steps) {
      const [[row]] = await conn.query(
        `SELECT COUNT(*) AS total FROM quote_sessions WHERE started_at >= DATE_SUB(NOW(), INTERVAL ? DAY) AND ${condition}`,
        [days],
      );
      funnel.push({ label, value: num(row?.total) });
    }

    const [daily] = await conn.query(
      `SELECT DATE(created_at) AS day, COUNT(*) AS events
       FROM quote_events
       WHERE created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
       GROUP BY DATE(created_at)
       ORDER BY day ASC`,
      [days],
    );

    const [events] = await conn.query(
      `SELECT event_name, COUNT(*) AS total
       FROM quote_events
       WHERE created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
       GROUP BY event_name
       ORDER BY total DESC
       LIMIT 12`,
      [days],
    );

    return ok(res, { funnel, daily, events });
  } catch (e) {
    console.error("adminFunnel error:", e);
    return res.status(500).json({ ok: false, error: "Error obteniendo funnel" });
  }
};

const adminSessions = async (req, res) => {
  try {
    await tracking.ensureTables();
    const page = Math.max(num(req.query.page, 1), 1);
    const perPage = Math.min(Math.max(num(req.query.per_page, 15), 5), 100);
    const offset = (page - 1) * perPage;
    const q = String(req.query.q || "").trim();
    const where = [];
    const joinedWhere = [];
    const params = [];
    const joinedParams = [];
    if (q) {
      where.push("(session_uid LIKE ? OR visitor_uid LIKE ? OR cotizacion_id = ?)");
      joinedWhere.push("(qs.session_uid LIKE ? OR qs.visitor_uid LIKE ? OR qs.cotizacion_id = ? OR COALESCE(qs.ip_address, wv.ip_address) LIKE ?)");
      params.push(`%${q}%`, `%${q}%`, Number(q) || 0);
      joinedParams.push(`%${q}%`, `%${q}%`, Number(q) || 0, `%${q}%`);
    }
    const clause = where.length ? `WHERE ${where.join(" AND ")}` : "";
    const joinedClause = joinedWhere.length ? `WHERE ${joinedWhere.join(" AND ")}` : "";
    const [[count]] = await conn.query(
      `SELECT COUNT(*) AS total
       FROM quote_sessions qs
       LEFT JOIN web_visitors wv ON wv.visitor_uid = qs.visitor_uid
       ${joinedClause}`,
      joinedParams,
    );
    const [rows] = await conn.query(
      `SELECT qs.*, COALESCE(qs.ip_address, wv.ip_address) AS ip_address
       FROM quote_sessions qs
       LEFT JOIN web_visitors wv ON wv.visitor_uid = qs.visitor_uid
       ${joinedClause}
       ORDER BY qs.updated_at DESC LIMIT ? OFFSET ?`,
      [...joinedParams, perPage, offset],
    );
    return ok(res, { sessions: rows, pagination: { page, per_page: perPage, total: num(count?.total) } });
  } catch (e) {
    console.error("adminSessions error:", e);
    return res.status(500).json({ ok: false, error: "Error listando sesiones" });
  }
};

const adminSessionDetail = async (req, res) => {
  try {
    await tracking.ensureTables();
    const [[session]] = await conn.query(
      `SELECT qs.*, COALESCE(qs.ip_address, wv.ip_address) AS ip_address
       FROM quote_sessions qs
       LEFT JOIN web_visitors wv ON wv.visitor_uid = qs.visitor_uid
       WHERE qs.id=? OR qs.session_uid=? LIMIT 1`,
      [Number(req.params.id) || 0, req.params.id],
    );
    if (!session) return res.status(404).json({ ok: false, error: "Sesión no encontrada" });
    const [events] = await conn.query(
      `SELECT * FROM quote_events WHERE quote_session_id=? OR session_uid=? ORDER BY created_at ASC, id ASC`,
      [session.id, session.session_uid],
    );
    return ok(res, { session, events });
  } catch (e) {
    console.error("adminSessionDetail error:", e);
    return res.status(500).json({ ok: false, error: "Error obteniendo sesión" });
  }
};

const adminCotizacionTimeline = async (req, res) => {
  try {
    await tracking.ensureTables();
    const cotizacionId = Number(req.params.id);
    const [events] = await conn.query(
      `SELECT * FROM quote_events WHERE cotizacion_id=? ORDER BY created_at ASC, id ASC`,
      [cotizacionId],
    );
    return ok(res, { events });
  } catch (e) {
    console.error("adminCotizacionTimeline error:", e);
    return res.status(500).json({ ok: false, error: "Error obteniendo timeline" });
  }
};

module.exports = {
  startTrackingSession,
  postTrackingEvent,
  patchTrackingSession,
  recoverTrackingSession,
  postCookieConsent,
  adminSummary,
  adminFunnel,
  adminSessions,
  adminSessionDetail,
  adminCotizacionTimeline,
};
