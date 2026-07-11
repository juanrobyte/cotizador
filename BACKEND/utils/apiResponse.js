function success(res, data = {}, status = 200) {
  return res.status(status).json({ ok: true, ...data });
}

function fail(res, status = 500, error = "Error interno", details) {
  const payload = { ok: false, error };
  if (details !== undefined) payload.details = details;
  return res.status(status).json(payload);
}

function parsePositiveInt(value, field = "id") {
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0) {
    const err = new Error(`${field} inválido`);
    err.status = 400;
    throw err;
  }
  return n;
}

function parsePage(query = {}) {
  const page = Math.max(1, Number(query.page) || 1);
  const per_page = Math.max(5, Math.min(100, Number(query.per_page) || 15));
  const offset = (page - 1) * per_page;
  const order = String(query.order || "desc").toLowerCase() === "asc" ? "ASC" : "DESC";
  return { page, per_page, offset, order };
}

function cleanIdArray(value, max = 500) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.map(Number).filter((n) => Number.isInteger(n) && n > 0))].slice(0, max);
}

module.exports = {
  success,
  fail,
  parsePositiveInt,
  parsePage,
  cleanIdArray,
};
