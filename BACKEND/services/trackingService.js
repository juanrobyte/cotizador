const crypto = require("crypto");
const { conn } = require("../config/db");

let readyPromise = null;

const VALID_STATUS = new Set([
  "started",
  "quote_started",
  "quote_submitted",
  "quoted",
  "plans_viewed",
  "plan_selected",
  "travelers_started",
  "travelers_completed",
  "payment_started",
  "payment_approved",
  "voucher_sent",
  "abandoned",
  "error",
]);

function uid(prefix) {
  return `${prefix}_${crypto.randomBytes(16).toString("hex")}`;
}

function hashValue(value) {
  const clean = String(value || "").trim().toLowerCase();
  if (!clean) return null;
  return crypto.createHash("sha256").update(clean).digest("hex");
}

function safeJson(value) {
  if (value === undefined) return null;
  try {
    const text = JSON.stringify(value);
    return text.length > 12000 ? text.slice(0, 12000) : text;
  } catch {
    return null;
  }
}

function sanitizePayload(payload = {}) {
  const clone = { ...(payload || {}) };
  delete clone.documento;
  delete clone.numeroDocumento;
  delete clone.documentocp;
  delete clone.password;
  delete clone.token;
  if (clone.email) clone.email_hash = hashValue(clone.email);
  if (clone.correo) clone.email_hash = hashValue(clone.correo);
  if (clone.telefono) clone.phone_hash = hashValue(clone.telefono);
  delete clone.email;
  delete clone.correo;
  delete clone.telefono;
  return clone;
}

function getRequestContext(req) {
  const ip =
    req.headers["x-forwarded-for"]?.split(",")?.[0]?.trim() ||
    req.socket?.remoteAddress ||
    "";
  return {
    ip_address: ip,
    ip_hash: hashValue(ip),
    user_agent: String(req.headers["user-agent"] || "").slice(0, 600),
    referrer: String(req.headers.referer || req.headers.referrer || "").slice(0, 1000),
  };
}

async function ensureColumn(table, column, definition) {
  const [rows] = await conn.query(`SHOW COLUMNS FROM ${table} LIKE ?`, [column]);
  if (!rows.length) await conn.query(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
}

async function ensureTables() {
  if (!readyPromise) {
    readyPromise = (async () => {
      await conn.query(`
        CREATE TABLE IF NOT EXISTS web_visitors (
          id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
          visitor_uid VARCHAR(80) NOT NULL UNIQUE,
          first_seen_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          last_seen_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          user_agent VARCHAR(600) NULL,
          ip_address VARCHAR(64) NULL,
          ip_hash CHAR(64) NULL,
          country_code VARCHAR(8) NULL,
          created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          INDEX idx_web_visitors_last_seen (last_seen_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
      `);

      await conn.query(`
        CREATE TABLE IF NOT EXISTS quote_sessions (
          id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
          session_uid VARCHAR(80) NOT NULL UNIQUE,
          visitor_uid VARCHAR(80) NOT NULL,
          cotizacion_id BIGINT NULL,
          status VARCHAR(40) NOT NULL DEFAULT 'started',
          current_step VARCHAR(80) NULL,
          email_hash CHAR(64) NULL,
          phone_hash CHAR(64) NULL,
          ip_address VARCHAR(64) NULL,
          ip_hash CHAR(64) NULL,
          origin_id BIGINT NULL,
          destination_ids_json TEXT NULL,
          travelers_count INT NULL,
          start_date DATE NULL,
          end_date DATE NULL,
          selected_plan_id BIGINT NULL,
          selected_provider_id BIGINT NULL,
          selected_currency VARCHAR(12) NULL,
          source VARCHAR(120) NULL,
          medium VARCHAR(120) NULL,
          campaign VARCHAR(180) NULL,
          referrer VARCHAR(1000) NULL,
          landing_path VARCHAR(1000) NULL,
          last_path VARCHAR(1000) NULL,
          started_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          completed_at DATETIME NULL,
          abandoned_at DATETIME NULL,
          INDEX idx_quote_sessions_cotizacion (cotizacion_id),
          INDEX idx_quote_sessions_visitor (visitor_uid),
          INDEX idx_quote_sessions_status (status),
          INDEX idx_quote_sessions_updated (updated_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
      `);

      await ensureColumn("web_visitors", "ip_address", "VARCHAR(64) NULL AFTER user_agent");
      await ensureColumn("quote_sessions", "ip_address", "VARCHAR(64) NULL AFTER phone_hash");
      await ensureColumn("quote_sessions", "ip_hash", "CHAR(64) NULL AFTER ip_address");

      await conn.query(`
        CREATE TABLE IF NOT EXISTS quote_events (
          id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
          quote_session_id BIGINT UNSIGNED NULL,
          session_uid VARCHAR(80) NULL,
          cotizacion_id BIGINT NULL,
          event_name VARCHAR(100) NOT NULL,
          step VARCHAR(80) NULL,
          path VARCHAR(1000) NULL,
          payload_json TEXT NULL,
          created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          INDEX idx_quote_events_session_id (quote_session_id),
          INDEX idx_quote_events_session_uid (session_uid),
          INDEX idx_quote_events_cotizacion (cotizacion_id),
          INDEX idx_quote_events_name (event_name),
          INDEX idx_quote_events_created (created_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
      `);

      await conn.query(`
        CREATE TABLE IF NOT EXISTS cookie_consents (
          id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
          visitor_uid VARCHAR(80) NOT NULL,
          necessary TINYINT(1) NOT NULL DEFAULT 1,
          preferences TINYINT(1) NOT NULL DEFAULT 0,
          analytics TINYINT(1) NOT NULL DEFAULT 0,
          marketing TINYINT(1) NOT NULL DEFAULT 0,
          raw_json TEXT NULL,
          created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          INDEX idx_cookie_consents_visitor (visitor_uid)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
      `);

      try {
        await conn.query(
          `INSERT INTO permissions (code, nombre, description)
           VALUES (?, ?, ?)
           ON DUPLICATE KEY UPDATE nombre=VALUES(nombre), description=VALUES(description)`,
          ["tracking.view", "Ver trazabilidad", "Acceso a analíticas y trazabilidad de usuarios"],
        );
      } catch (e) {
        if (!String(e?.message || "").includes("permissions")) throw e;
      }
    })();
  }
  return readyPromise;
}

async function getOrCreateVisitor({ visitorUid, req, countryCode }) {
  await ensureTables();
  const context = req ? getRequestContext(req) : {};
  const cleanUid = visitorUid || uid("vis");
  await conn.query(
    `INSERT INTO web_visitors (visitor_uid, user_agent, ip_address, ip_hash, country_code, last_seen_at)
     VALUES (?, ?, ?, ?, ?, NOW())
     ON DUPLICATE KEY UPDATE last_seen_at=NOW(), user_agent=COALESCE(VALUES(user_agent), user_agent), ip_address=COALESCE(VALUES(ip_address), ip_address), ip_hash=COALESCE(VALUES(ip_hash), ip_hash), country_code=COALESCE(VALUES(country_code), country_code)`,
    [cleanUid, context.user_agent || null, context.ip_address || null, context.ip_hash || null, countryCode || null],
  );
  return cleanUid;
}

async function startSession({ visitorUid, sessionUid, req, meta = {} }) {
  await ensureTables();
  const context = req ? getRequestContext(req) : {};
  const vuid = await getOrCreateVisitor({ visitorUid, req, countryCode: meta.country_code });
  const suid = sessionUid || uid("qs");
  const status = VALID_STATUS.has(meta.status) ? meta.status : "started";

  await conn.query(
    `INSERT INTO quote_sessions
      (session_uid, visitor_uid, status, current_step, ip_address, ip_hash, source, medium, campaign, referrer, landing_path, last_path)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE updated_at=NOW(), last_path=VALUES(last_path), ip_address=COALESCE(VALUES(ip_address), ip_address), ip_hash=COALESCE(VALUES(ip_hash), ip_hash)`,
    [
      suid,
      vuid,
      status,
      meta.current_step || "quote_started",
      context.ip_address || null,
      context.ip_hash || null,
      meta.source || null,
      meta.medium || null,
      meta.campaign || null,
      meta.referrer || context.referrer || null,
      meta.landing_path || null,
      meta.last_path || meta.landing_path || null,
    ],
  );

  await recordEvent({ sessionUid: suid, eventName: "quote_session_started", step: "quote_started", path: meta.landing_path, payload: meta });
  return { visitor_uid: vuid, session_uid: suid };
}

async function getSessionByUid(sessionUid) {
  if (!sessionUid) return null;
  await ensureTables();
  const [[row]] = await conn.query("SELECT * FROM quote_sessions WHERE session_uid=? LIMIT 1", [sessionUid]);
  return row || null;
}

async function recordEvent({ sessionUid, cotizacionId, eventName, step, path, payload }) {
  await ensureTables();
  if (!eventName) return null;
  let session = sessionUid ? await getSessionByUid(sessionUid) : null;
  if (!session && cotizacionId) {
    const [[row]] = await conn.query("SELECT * FROM quote_sessions WHERE cotizacion_id=? ORDER BY id DESC LIMIT 1", [cotizacionId]);
    session = row || null;
  }
  await conn.query(
    `INSERT INTO quote_events (quote_session_id, session_uid, cotizacion_id, event_name, step, path, payload_json)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      session?.id || null,
      session?.session_uid || sessionUid || null,
      cotizacionId || session?.cotizacion_id || null,
      String(eventName).slice(0, 100),
      step ? String(step).slice(0, 80) : null,
      path ? String(path).slice(0, 1000) : null,
      safeJson(sanitizePayload(payload || {})),
    ],
  );
  return true;
}

async function updateSession(sessionUid, patch = {}) {
  if (!sessionUid) return null;
  await ensureTables();
  const fields = [];
  const values = [];
  const allowed = {
    status: "status",
    current_step: "current_step",
    cotizacion_id: "cotizacion_id",
    origin_id: "origin_id",
    travelers_count: "travelers_count",
    start_date: "start_date",
    end_date: "end_date",
    selected_plan_id: "selected_plan_id",
    selected_provider_id: "selected_provider_id",
    selected_currency: "selected_currency",
    last_path: "last_path",
  };
  for (const [key, column] of Object.entries(allowed)) {
    if (patch[key] !== undefined) {
      if (key === "status" && !VALID_STATUS.has(patch[key])) continue;
      fields.push(`${column}=?`);
      values.push(patch[key] || null);
    }
  }
  if (patch.destination_ids !== undefined) {
    fields.push("destination_ids_json=?");
    values.push(safeJson(patch.destination_ids));
  }
  if (patch.email !== undefined || patch.correo !== undefined) {
    fields.push("email_hash=?");
    values.push(hashValue(patch.email || patch.correo));
  }
  if (patch.phone !== undefined || patch.telefono !== undefined) {
    fields.push("phone_hash=?");
    values.push(hashValue(patch.phone || patch.telefono));
  }
  if (patch.status === "payment_approved" || patch.status === "voucher_sent") {
    fields.push("completed_at=COALESCE(completed_at, NOW())");
  }
  if (patch.status === "abandoned") {
    fields.push("abandoned_at=NOW()");
  }
  if (!fields.length) return getSessionByUid(sessionUid);
  values.push(sessionUid);
  await conn.query(`UPDATE quote_sessions SET ${fields.join(", ")}, updated_at=NOW() WHERE session_uid=? LIMIT 1`, values);
  return getSessionByUid(sessionUid);
}

async function updateSessionByCotizacion(cotizacionId, patch = {}) {
  if (!cotizacionId) return null;
  await ensureTables();
  const [[row]] = await conn.query(
    "SELECT session_uid FROM quote_sessions WHERE cotizacion_id=? ORDER BY id DESC LIMIT 1",
    [cotizacionId],
  );
  if (!row?.session_uid) return null;
  return updateSession(row.session_uid, patch);
}

async function linkCotizacion(sessionUid, cotizacionId, patch = {}) {
  if (!sessionUid || !cotizacionId) return null;
  const session = await updateSession(sessionUid, {
    ...patch,
    cotizacion_id: cotizacionId,
    status: patch.status || "quoted",
    current_step: patch.current_step || "quoted",
  });
  await recordEvent({ sessionUid, cotizacionId, eventName: "quote_created", step: "quoted", payload: { cotizacionId } });
  return session;
}

async function recordConsent({ visitorUid, consent = {} }) {
  await ensureTables();
  if (!visitorUid) return null;
  await conn.query(
    `INSERT INTO cookie_consents (visitor_uid, necessary, preferences, analytics, marketing, raw_json)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      visitorUid,
      consent.necessary === false ? 0 : 1,
      consent.preferences ? 1 : 0,
      consent.analytics ? 1 : 0,
      consent.marketing ? 1 : 0,
      safeJson(consent),
    ],
  );
  return true;
}

module.exports = {
  ensureTables,
  getRequestContext,
  getOrCreateVisitor,
  startSession,
  updateSession,
  updateSessionByCotizacion,
  recordEvent,
  linkCotizacion,
  recordConsent,
  hashValue,
};
