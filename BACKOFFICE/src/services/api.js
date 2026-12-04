const API_BASE = import.meta.env.VITE_API_URL;

async function request(path, { method = 'GET', token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  let json;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }

  if (!res.ok) {
    const msg = json?.error || json?.message || `HTTP ${res.status}`;
    const err = new Error(msg);
    err.status = res.status;
    err.payload = json;
    throw err;
  }

  return json;
}

async function upload(path, { token, file } = {}) {
  const form = new FormData();
  form.append("file", file);
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${API_BASE}${path}`, { method: "POST", headers, body: form });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const err = new Error(data?.error || data?.message || `HTTP ${res.status}`);
    err.status = res.status;
    err.payload = data;
    throw err;
  }
  return data;
}

/**
 * Intentamos varias rutas comunes para login, para que funcione con tu backend actual
 * sin importar si lo montaste como /api/login o /api/auth/login.
 */
export async function login(email, password) {
  const paths = ['/auth/login', '/login'];
  let lastErr;

  for (const p of paths) {
    try {
      return await request(p, { method: 'POST', body: { email, password } });
    } catch (e) {
      // 404 -> probamos el siguiente
      lastErr = e;
      if (e?.status !== 404) break;
    }
  }
  throw lastErr || new Error('No se pudo iniciar sesión');
}

export async function me(token) {
  const paths = ['/auth/me', '/me'];
  let lastErr;
  for (const p of paths) {
    try {
      return await request(p, { token });
    } catch (e) {
      lastErr = e;
      if (e?.status !== 404) break;
    }
  }
  throw lastErr || new Error('No se pudo validar sesión');
}

export async function logout(token) {
  const paths = ['/auth/logout', '/logout'];
  let lastErr;
  for (const p of paths) {
    try {
      return await request(p, { method: 'POST', token });
    } catch (e) {
      lastErr = e;
      if (e?.status !== 404) break;
    }
  }
  // Si tu backend no tiene logout, simplemente devolvemos ok
  return { ok: true };
}

export async function getSiteConfigAdmin(token) {
  return request(`/site-config_admin`, { token });
}

export async function saveSiteConfigAdmin(token, config) {
  return request(`/site-config_admin`, { method: "PUT", token, body: { config } });
}

export async function uploadSiteAsset(token, file) {
  const form = new FormData();
  form.append("file", file);
  const res = await fetch(`${API_BASE}/site-config_admin/assets`, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: form });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error || "Error subiendo archivo");
  return data;
}

// --- USUARIOS / ROLES ---
export async function listRoles(token) {
  return request(`/roles`, { token });
}

export async function listPermissions(token) {
  return request(`/permissions`, { token });
}

export async function getRolePermissions(token, roleId) {
  return request(`/roles/${roleId}/permissions`, { token });
}

export async function saveRolePermissions(token, roleId, permissions) {
  return request(`/roles/${roleId}/permissions`, {
    method: "PUT",
    token,
    body: { permissions },
  });
}

export async function getUserPermissions(token, userId) {
  return request(`/users/${userId}/permissions`, { token });
}

export async function saveUserPermissions(token, userId, overrides) {
  return request(`/users/${userId}/permissions`, {
    method: "PUT",
    token,
    body: { overrides },
  });
}

export async function listUsers(token, { q = "", estatus = "", role_id = "" } = {}) {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (estatus !== "") params.set("estatus", estatus);
  if (role_id !== "") params.set("role_id", role_id);
  const qs = params.toString() ? `?${params.toString()}` : "";
  return request(`/users${qs}`, { token });
}

export async function createUser(token, payload) {
  return request(`/users`, { method: "POST", token, body: payload });
}

export async function updateUser(token, id, payload) {
  return request(`/users/${id}`, { method: "PUT", token, body: payload });
}

export async function updateUserPassword(token, id, password) {
  return request(`/users/${id}/password`, { method: "PUT", token, body: { password } });
}

export async function setUserStatus(token, id, estatus) {
  return request(`/users/${id}/status`, { method: "PATCH", token, body: { estatus } });
}

export async function uploadUserPhoto(token, userId, file) {
  const form = new FormData();
  form.append("photo", file);

  const res = await fetch(`${API_BASE}/users/${userId}/photo`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      // NO pongas Content-Type aquí, fetch lo setea con boundary
    },
    body: form,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error || "Error subiendo foto");
  return data;
}

export async function deleteUser(token, id) {
  return request(`/users/${id}`, { method: "DELETE", token });
}

export async function listCotizacionesAdmin(token, { q="", status="", page=1, per_page=15, order="desc" } = {}) {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (status !== "") params.set("status", status);
  params.set("page", String(page));
  params.set("per_page", String(per_page));
  params.set("order", order);
  return request(`/cotizaciones_admin?${params.toString()}`, { token });
}

export async function getCotizacionAdmin(token, id) {
  return request(`/cotizaciones_admin/${id}`, { token });
}

export async function createCotizacionAdmin(token, payload) {
  return request(`/cotizaciones_admin`, { method: "POST", token, body: payload });
}

export async function updateCotizacionAdmin(token, id, payload) {
  return request(`/cotizaciones_admin/${id}`, { method: "PUT", token, body: payload });
}

export async function cotizarPublico(payload) {
  return request(`/cotizar`, { method: "POST", body: payload });
}

export async function updateCotizacionPlan(token, id, payload) {
  return request(`/cotizaciones/${id}/plan`, { method: "PUT", token, body: payload });
}

export async function finalizarCotizacionAdmin(token, id, payload) {
  return request(`/cotizaciones_admin/${id}/finalizar`, { method: "POST", token, body: payload });
}

export async function deleteCotizacionAdmin(token, id) {
  return request(`/cotizaciones_admin/${id}`, { method: "DELETE", token });
}

export async function listPaises(token) {
  return request(`/paises`, { token });
}

export async function listProveedoresAdmin(token) {
  return request("/catalogos/proveedores", { token });
}

export async function listPlanesAdmin(token) {
  return request("/catalogos/planes", { token });
}

export async function listMonedasAdmin(token) {
  return request("/catalogos/monedas", { token });
}

export async function calcPlanAdmin(token, params) {
  const qs = new URLSearchParams(params).toString();
  return request(`/catalogos/calc-plan?${qs}`, { token });
}

export async function suggestPlanesAdmin(token, params) {
  const qs = new URLSearchParams(params).toString();
  return request(`/catalogos/suggest-planes?${qs}`, { token });
}

export async function uploadPagoComprobante(token, file) {
  return upload(`/cotizaciones_admin/upload-comprobante`, { token, file });
}

// ===== VOUCHERS (ADMIN) =====
export async function listVouchersAdmin(token, { q="", status="", page=1, per_page=15, order="desc" } = {}) {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (status !== "") params.set("status", status);
  params.set("page", String(page));
  params.set("per_page", String(per_page));
  params.set("order", order);
  return request(`/vouchers_admin?${params.toString()}`, { token });
}

export async function getVoucherAdmin(token, id) {
  return request(`/vouchers_admin/${id}`, { token });
}

export async function createVoucherAdmin(token, payload) {
  return request(`/vouchers_admin`, { method: "POST", token, body: payload });
}

export async function updateVoucherAdmin(token, id, payload) {
  return request(`/vouchers_admin/${id}`, { method: "PUT", token, body: payload });
}

export async function deleteVoucherAdmin(token, id) {
  return request(`/vouchers_admin/${id}`, { method: "DELETE", token });
}

export async function sendVoucherByCotizacion(token, cotizacionId, email = "") {
  return request(`/vouchers/${cotizacionId}/send`, { method: "POST", token, body: { email } });
}

export function voucherPdfUrl(cotizacionId) {
  return `${API_BASE}/vouchers/${cotizacionId}/pdf`;
}

// ===== PAGOS (ADMIN CRUD) =====
export async function listPagosAdmin(
  token,
  { q = "", status = "", page = 1, per_page = 15, order = "desc" } = {},
) {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (status !== "") params.set("status", status);
  params.set("page", String(page));
  params.set("per_page", String(per_page));
  params.set("order", order);
  return request(`/pagos_admin?${params.toString()}`, { token });
}

export async function createPagoAdmin(token, payload) {
  return request(`/pagos_admin`, { method: "POST", token, body: payload });
}

export async function updatePagoAdmin(token, id, payload) {
  return request(`/pagos_admin/${id}`, { method: "PUT", token, body: payload });
}

export async function anularPagoAdmin(token, id, payload = {}) {
  return request(`/pagos_admin/${id}/anular`, { method: "PATCH", token, body: payload });
}

export async function deletePagoAdmin(token, id) {
  return request(`/pagos_admin/${id}`, { method: "DELETE", token });
}

// ===== PLANES (ADMIN CRUD) =====
export async function listPlanesCrudAdmin(
  token,
  { q = "", status = "", proveedor_id = "", recomendado = "", incremento = "", nacional = "", page = 1, per_page = 15, order = "desc" } = {},
) {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (status !== "") params.set("status", status);
  if (proveedor_id !== "") params.set("proveedor_id", proveedor_id);
  if (recomendado !== "") params.set("recomendado", recomendado);
  if (incremento !== "") params.set("incremento", incremento);
  if (nacional !== "") params.set("nacional", nacional);
  params.set("page", String(page));
  params.set("per_page", String(per_page));
  params.set("order", order);
  return request(`/planes_admin?${params.toString()}`, { token });
}

export async function getPlanAdmin(token, id) {
  return request(`/planes_admin/${id}`, { token });
}

export async function createPlanAdmin(token, payload) {
  return request(`/planes_admin`, { method: "POST", token, body: payload });
}

export async function updatePlanAdmin(token, id, payload) {
  return request(`/planes_admin/${id}`, { method: "PUT", token, body: payload });
}

export async function deletePlanAdmin(token, id) {
  return request(`/planes_admin/${id}`, { method: "DELETE", token });
}

// --- Aliases usados en Planes.jsx (compatibilidad) ---
export const createPlanCrudAdmin = createPlanAdmin;
export const updatePlanCrudAdmin = updatePlanAdmin;
export const deletePlanCrudAdmin = deletePlanAdmin;

// --- Catálogos para Planes ---
export async function getPaisesDestinos(token) {
  // /paises devuelve { paises, destinos }
  return request(`/paises`, { token });
}

export async function listCoberturasAdmin(token) {
  return request(`/coberturas_admin`, { token });
}

// --- Acciones principales de Planes ---
export async function getPlanTarifasAdmin(token, plane_id) {
  return request(`/planes_admin/${plane_id}/tarifas`, { token });
}

export async function savePlanTarifasAdmin(token, plane_id, payload) {
  return request(`/planes_admin/${plane_id}/tarifas`, {
    method: "PUT",
    token,
    body: { tarifas: payload },
  });
}

export async function getPlanPaisesAdmin(token, plane_id) {
  return request(`/planes_admin/${plane_id}/paises`, { token });
}

export async function savePlanPaisesAdmin(token, plane_id, ids) {
  return request(`/planes_admin/${plane_id}/paises`, {
    method: "PUT",
    token,
    body: { paise_ids: ids }, // ✅ FIX
  });
}

export async function getPlanDestinosAdmin(token, plane_id) {
  return request(`/planes_admin/${plane_id}/destinos`, { token });
}

export async function savePlanDestinosAdmin(token, plane_id, ids) {
  return request(`/planes_admin/${plane_id}/destinos`, {
    method: "PUT",
    token,
    body: { destino_ids: ids }, // ✅ FIX
  });
}

export async function getPlanCoberturasAdmin(token, plane_id) {
  return request(`/planes_admin/${plane_id}/coberturas`, { token });
}

export async function savePlanCoberturasAdmin(token, plane_id, rows) {
  return request(`/planes_admin/${plane_id}/coberturas`, {
    method: "PUT",
    token,
    body: { coberturas: rows }, // ✅ FIX (más robusto)
  });
}

// ===== DESCUENTOS (ADMIN CRUD) =====
export async function listDescuentosAdmin(
  token,
  { q = "", status = "", page = 1, per_page = 15, order = "desc" } = {}
) {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (status !== "") params.set("status", status);
  params.set("page", String(page));
  params.set("per_page", String(per_page));
  params.set("order", order);

  return request(`/descuentos_admin?${params.toString()}`, { token });
}

export async function getDescuentoAdmin(token, id) {
  return request(`/descuentos_admin/${id}`, { token });
}

export async function createDescuentoAdmin(token, payload) {
  return request(`/descuentos_admin`, {
    method: "POST",
    token,
    body: payload,
  });
}

export async function updateDescuentoAdmin(token, id, payload) {
  return request(`/descuentos_admin/${id}`, {
    method: "PUT",
    token,
    body: payload,
  });
}

export async function deleteDescuentoAdmin(token, id) {
  return request(`/descuentos_admin/${id}`, {
    method: "DELETE",
    token,
  });
}

// ===== DESCUENTOS CATÁLOGOS =====
export async function getDescuentoCatalogosAdmin(token) {
  return request(`/descuentos_admin/catalogos`, { token });
}

// ===== DESCUENTOS RELACIONES =====
export async function getDescuentoPlanesAdmin(token, descuento_id) {
  return request(`/descuentos_admin/${descuento_id}/planes`, { token });
}
export async function saveDescuentoPlanesAdmin(token, descuento_id, ids) {
  return request(`/descuentos_admin/${descuento_id}/planes`, {
    method: "PUT",
    token,
    body: { plane_ids: ids },
  });
}

export async function getDescuentoPaisesAdmin(token, descuento_id) {
  return request(`/descuentos_admin/${descuento_id}/paises`, { token });
}
export async function saveDescuentoPaisesAdmin(token, descuento_id, ids) {
  return request(`/descuentos_admin/${descuento_id}/paises`, {
    method: "PUT",
    token,
    body: { paise_ids: ids },
  });
}

export async function getDescuentoDestinosAdmin(token, descuento_id) {
  return request(`/descuentos_admin/${descuento_id}/destinos`, { token });
}
export async function saveDescuentoDestinosAdmin(token, descuento_id, ids) {
  return request(`/descuentos_admin/${descuento_id}/destinos`, {
    method: "PUT",
    token,
    body: { destino_ids: ids },
  });
}

export async function getDescuentoProveedoresAdmin(token, descuento_id) {
  return request(`/descuentos_admin/${descuento_id}/proveedores`, { token });
}
export async function saveDescuentoProveedoresAdmin(token, descuento_id, ids) {
  return request(`/descuentos_admin/${descuento_id}/proveedores`, {
    method: "PUT",
    token,
    body: { proveedore_ids: ids },
  });
}

export async function getDescuentoTClientesAdmin(token, descuento_id) {
  return request(`/descuentos_admin/${descuento_id}/tclientes`, { token });
}
export async function saveDescuentoTClientesAdmin(token, descuento_id, ids) {
  return request(`/descuentos_admin/${descuento_id}/tclientes`, {
    method: "PUT",
    token,
    body: { tcliente_ids: ids },
  });
}

// ===== TRAZABILIDAD / ANALÍTICAS =====
export async function getTrackingSummary(token, { days = 30 } = {}) {
  return request(`/tracking_admin/summary?days=${encodeURIComponent(days)}`, { token });
}

export async function getTrackingFunnel(token, { days = 30 } = {}) {
  return request(`/tracking_admin/funnel?days=${encodeURIComponent(days)}`, { token });
}

export async function listTrackingSessions(token, { q = "", page = 1, per_page = 15 } = {}) {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  params.set("page", String(page));
  params.set("per_page", String(per_page));
  return request(`/tracking_admin/sessions?${params.toString()}`, { token });
}

export async function getTrackingSession(token, id) {
  return request(`/tracking_admin/sessions/${encodeURIComponent(id)}`, { token });
}

// ===== DASHBOARD ADMIN =====
export async function getDashboardAdmin(token) {
  return request(`/dashboard_admin`, { token });
}

export async function saveDashboardShortcuts(token, shortcuts) {
  return request(`/dashboard_admin/shortcuts`, {
    method: "PUT",
    token,
    body: { shortcuts },
  });
}
