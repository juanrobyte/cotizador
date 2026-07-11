const API = import.meta.env.VITE_API_URL?.replace(/\/+$/, "") || "";
const VISITOR_COOKIE = "cs_visitor_id";
const SESSION_COOKIE = "cs_quote_session";
const CONSENT_COOKIE = "cs_cookie_consent";
const UTM_COOKIE = "cs_utm";
const CHECKOUT_KEY = "cs_checkout_state";
const DRAFT_KEY = "cs_quote_draft";
const MAX_RESUME_AGE_MS = 7 * 24 * 60 * 60 * 1000;

function randomId(prefix) {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return `${prefix}_${Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("")}`;
}

function setCookie(name, value, days = 365) {
  const maxAge = days * 24 * 60 * 60;
  document.cookie = `${name}=${encodeURIComponent(value)}; Max-Age=${maxAge}; Path=/; SameSite=Lax`;
}

function deleteCookie(name) {
  document.cookie = `${name}=; Max-Age=0; Path=/; SameSite=Lax`;
}

function getCookie(name) {
  const prefix = `${name}=`;
  const match = document.cookie
    .split(";")
    .map((x) => x.trim())
    .find((x) => x.startsWith(prefix));
  return match ? decodeURIComponent(match.slice(prefix.length)) : "";
}

async function post(path, body) {
  try {
    const res = await fetch(`${API}/api${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body || {}),
      keepalive: true,
    });
    return await res.json().catch(() => null);
  } catch {
    return null;
  }
}

async function patch(path, body) {
  try {
    const res = await fetch(`${API}/api${path}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body || {}),
      keepalive: true,
    });
    return await res.json().catch(() => null);
  } catch {
    return null;
  }
}

export function getVisitorUid() {
  let uid = getCookie(VISITOR_COOKIE);
  if (!uid) {
    uid = randomId("vis");
    setCookie(VISITOR_COOKIE, uid, 365);
  }
  return uid;
}

export function getQuoteSessionUid() {
  return getCookie(SESSION_COOKIE);
}

function getUtmMeta() {
  const params = new URLSearchParams(window.location.search);
  const fresh = {
    source: params.get("utm_source") || "",
    medium: params.get("utm_medium") || "",
    campaign: params.get("utm_campaign") || "",
  };
  if (fresh.source || fresh.medium || fresh.campaign) {
    setCookie(UTM_COOKIE, JSON.stringify(fresh), 90);
    return fresh;
  }
  try {
    return JSON.parse(getCookie(UTM_COOKIE) || "{}") || {};
  } catch {
    return {};
  }
}

export async function ensureQuoteSession(meta = {}) {
  const visitor_uid = getVisitorUid();
  let session_uid = getQuoteSessionUid();
  if (session_uid) return session_uid;

  session_uid = randomId("qs");
  setCookie(SESSION_COOKIE, session_uid, 7);

  const utm = getUtmMeta();
  const result = await post("/tracking/session/start", {
    visitor_uid,
    session_uid,
    meta: {
      ...utm,
      ...meta,
      landing_path: window.location.pathname + window.location.search,
      last_path: window.location.pathname + window.location.search,
      referrer: document.referrer || "",
    },
  });

  if (result?.session_uid) {
    setCookie(SESSION_COOKIE, result.session_uid, 7);
    return result.session_uid;
  }
  return session_uid;
}

export async function trackEvent(event_name, payload = {}, options = {}) {
  const session_uid = options.requireSession === false ? getQuoteSessionUid() : await ensureQuoteSession(options.meta || {});
  return post("/tracking/event", {
    session_uid,
    cotizacion_id: payload?.cotizacionId || payload?.cotizacion_id || null,
    event_name,
    step: options.step || payload?.step || null,
    path: window.location.pathname + window.location.search,
    payload,
  });
}

export async function trackOnce(key, eventName, payload = {}, options = {}) {
  const storageKey = `cs_track_once_${key}`;
  if (sessionStorage.getItem(storageKey)) return null;
  sessionStorage.setItem(storageKey, "1");
  return trackEvent(eventName, payload, options);
}

export async function updateTrackingSession(patchBody = {}) {
  const session_uid = getQuoteSessionUid();
  if (!session_uid) return null;
  return patch(`/tracking/session/${encodeURIComponent(session_uid)}`, patchBody);
}

export function persistCheckoutState(state) {
  const value = { ...(state || {}), savedAt: Date.now() };
  try {
    sessionStorage.setItem(CHECKOUT_KEY, JSON.stringify(value));
    localStorage.setItem(CHECKOUT_KEY, JSON.stringify(value));
  } catch {}
}

export function getCheckoutState() {
  try {
    const raw = sessionStorage.getItem(CHECKOUT_KEY) || localStorage.getItem(CHECKOUT_KEY);
    const parsed = JSON.parse(raw || "null");
    if (!parsed) return null;
    if (parsed.savedAt && Date.now() - Number(parsed.savedAt) > MAX_RESUME_AGE_MS) {
      clearCheckoutState();
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearCheckoutState() {
  try {
    sessionStorage.removeItem(CHECKOUT_KEY);
    localStorage.removeItem(CHECKOUT_KEY);
    sessionStorage.removeItem(DRAFT_KEY);
    localStorage.removeItem(DRAFT_KEY);
    deleteCookie(SESSION_COOKIE);
    Object.keys(sessionStorage)
      .filter((key) => key.startsWith("cs_track_once_"))
      .forEach((key) => sessionStorage.removeItem(key));
  } catch {}
}

export function persistQuoteDraft(draft) {
  const hasData =
    draft?.origen ||
    (Array.isArray(draft?.destino) && draft.destino.length) ||
    draft?.fechaStart ||
    draft?.fechaEnd ||
    draft?.email ||
    draft?.phone ||
    draft?.coupon ||
    (Array.isArray(draft?.travellers?.passengers) && draft.travellers.passengers.some((p) => p?.age));
  if (!hasData) return;
  const value = { ...draft, route: "/", savedAt: Date.now() };
  try {
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify(value));
    localStorage.setItem(DRAFT_KEY, JSON.stringify(value));
  } catch {}
}

export function getQuoteDraft() {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY) || localStorage.getItem(DRAFT_KEY);
    const parsed = JSON.parse(raw || "null");
    if (!parsed) return null;
    if (parsed.savedAt && Date.now() - Number(parsed.savedAt) > MAX_RESUME_AGE_MS) {
      clearCheckoutState();
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function getCookieConsent() {
  try {
    return JSON.parse(getCookie(CONSENT_COOKIE) || "null");
  } catch {
    return null;
  }
}

export async function saveCookieConsent(consent) {
  const visitor_uid = getVisitorUid();
  const value = {
    necessary: true,
    preferences: !!consent?.preferences,
    analytics: !!consent?.analytics,
    marketing: !!consent?.marketing,
  };
  setCookie(CONSENT_COOKIE, JSON.stringify(value), 365);
  await post("/tracking/consent", { visitor_uid, consent: value });
  return value;
}
