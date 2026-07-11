import React, { useEffect, useMemo, useRef, useState } from "react";
import { Chart, BarController, BarElement, CategoryScale, LinearScale, LineController, LineElement, PointElement, Tooltip, Legend } from "chart.js";
import Sidebar from "../partials/Sidebar";
import Header from "../partials/Header";
import { useAuth } from "../utils/AuthContext";
import * as api from "../services/api";

Chart.register(BarController, BarElement, CategoryScale, LinearScale, LineController, LineElement, PointElement, Tooltip, Legend);

function fmtDate(value) {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString("es-CO", { dateStyle: "short", timeStyle: "short" });
}

const EVENT_LABELS = {
  quote_session_started: "Sesión de cotización iniciada",
  quote_started: "Cotización iniciada",
  quote_submitted: "Formulario de cotización enviado",
  quote_created: "Cotización creada",
  quote_edit_started: "Empezó a editar la cotización",
  quote_resume_clicked: "Retomó una cotización guardada",
  quote_resume_declined: "Inició una cotización nueva",
  origin_selected: "Seleccionó país de origen",
  destination_selected: "Seleccionó destino",
  dates_selected: "Seleccionó fechas de viaje",
  travelers_selected: "Indicó cantidad de viajeros",
  contact_entered: "Ingresó datos de contacto",
  coupon_entered: "Ingresó un cupón",
  plans_viewed: "Vio los planes disponibles",
  plan_selected: "Seleccionó un plan",
  travelers_form_started: "Empezó a llenar datos de viajeros",
  travelers_started: "Datos de viajeros iniciados",
  travelers_completed: "Datos de viajeros completados",
  payment_page_viewed: "Entró a la página de pago",
  payment_method_selected: "Seleccionó método de pago",
  payment_started: "Pago iniciado",
  paypal_order_created: "Orden de PayPal creada",
  payment_approved: "Pago aprobado",
  payment_cancelled: "Pago cancelado",
  payment_failed: "Pago fallido",
  thank_you_viewed: "Vio la confirmación de compra",
  voucher_send_started: "Envío de voucher iniciado",
  voucher_sent: "Voucher enviado",
  voucher_send_failed: "Error enviando voucher",
  voucher_validated: "Voucher validado",
  voucher_validation_failed: "Validación de voucher fallida",
  cookie_consent_saved: "Preferencias de cookies guardadas",
};

const STEP_LABELS = {
  resume: "Recuperación de cotización",
  quote_form: "Formulario de cotización",
  quote_started: "Inicio de cotización",
  quote_submitted: "Formulario enviado",
  quoted: "Cotización generada",
  plans_viewed: "Planes vistos",
  plan_selected: "Plan seleccionado",
  travelers_started: "Datos de viajeros iniciados",
  travelers_completed: "Datos de viajeros completos",
  payment_started: "Pago iniciado",
  payment_approved: "Pago aprobado",
  voucher_sent: "Voucher enviado",
  voucher_send_started: "Envío de voucher iniciado",
  voucher_send_failed: "Error enviando voucher",
  voucher_validation: "Validación de voucher",
  thank_you: "Confirmación de compra",
  error: "Error",
};

const DETAIL_LABELS = {
  cotizacionId: "Cotización",
  cotizacion_id: "Cotización",
  origin_id: "Origen",
  destination_ids: "Destinos",
  travelers_count: "Viajeros",
  plan_id: "Plan",
  provider_id: "Proveedor",
  totalplan: "Total del plan",
  method: "Método de pago",
  orderID: "Orden de pago",
  status: "Estado",
  field: "Dato ingresado",
  target: "Destino de recuperación",
  voucher: "Voucher",
  voucher_codigo: "Código de voucher",
  valid: "Válido",
  error: "Error",
  source: "Fuente",
  medium: "Medio",
  campaign: "Campaña",
  landing_path: "Página de entrada",
  last_path: "Última página",
  referrer: "Referido por",
  current_step: "Paso actual",
  country_code: "País",
};

const DETAIL_VALUES = {
  email: "Correo electrónico",
  phone: "Teléfono",
  paypal: "PayPal",
  success: "Exitoso",
  pending: "Pendiente",
  true: "Sí",
  false: "No",
  "/planes": "Planes disponibles",
  "/viajeros": "Datos de viajeros",
  "/pagos": "Pago",
  "/gracias": "Confirmación",
  "/": "Cotizador",
};

const STATUS_LABELS = {
  started: "Iniciada",
  quote_started: "Cotizando",
  quote_submitted: "Formulario enviado",
  quoted: "Cotizada",
  plans_viewed: "Planes vistos",
  plan_selected: "Plan elegido",
  travelers_started: "Viajeros iniciados",
  travelers_completed: "Viajeros completos",
  payment_started: "Pago iniciado",
  payment_approved: "Pago aprobado",
  voucher_sent: "Voucher enviado",
  abandoned: "Abandonada",
  error: "Con error",
};

function humanizeCode(value) {
  if (!value) return "-";
  return String(value)
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^./, (char) => char.toUpperCase());
}

function eventLabel(value) {
  return EVENT_LABELS[value] || "Evento registrado";
}

function stepLabel(value) {
  if (!value) return "-";
  return STEP_LABELS[value] || "Paso registrado";
}

function statusLabel(value) {
  if (!value) return "-";
  return STATUS_LABELS[value] || "Estado registrado";
}

function detailLabel(value) {
  return DETAIL_LABELS[value] || humanizeCode(value);
}

function detailValue(value) {
  if (Array.isArray(value)) return value.map(detailValue).join(", ");
  if (value && typeof value === "object") return JSON.stringify(value);
  const text = String(value ?? "");
  return DETAIL_VALUES[text] || text || "-";
}

function parsePayload(payload) {
  if (!payload) return [];
  try {
    const parsed = typeof payload === "string" ? JSON.parse(payload) : payload;
    return Object.entries(parsed || {}).filter(([key]) => !["email_hash", "phone_hash"].includes(key));
  } catch {
    return [];
  }
}

function StatCard({ label, value, hint }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
      <div className="text-xs font-bold uppercase tracking-[0.16em] text-gray-400 dark:text-gray-500">{label}</div>
      <div className="mt-3 text-3xl font-black text-gray-900 dark:text-white">{value ?? 0}</div>
      {hint ? <div className="mt-2 text-sm text-gray-500 dark:text-gray-400">{hint}</div> : null}
    </div>
  );
}

function SimpleChart({ type = "bar", labels = [], values = [], color = "#7f1d1d" }) {
  const ref = useRef(null);
  const chartRef = useRef(null);

  useEffect(() => {
    if (!ref.current) return;
    if (chartRef.current) chartRef.current.destroy();
    chartRef.current = new Chart(ref.current, {
      type,
      data: {
        labels,
        datasets: [
          {
            label: "Total",
            data: values,
            borderColor: color,
            backgroundColor: type === "line" ? "rgba(10, 163, 148, .12)" : color,
            tension: 0.35,
            fill: type === "line",
            borderRadius: 10,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false }, ticks: { color: "#64748b" } },
          y: { beginAtZero: true, ticks: { precision: 0, color: "#64748b" }, grid: { color: "rgba(148, 163, 184, .22)" } },
        },
      },
    });
    return () => chartRef.current?.destroy();
  }, [type, labels.join("|"), values.join("|"), color]);

  return <canvas ref={ref} />;
}

function TimelineModal({ open, onClose, detail, loading }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/40 p-4">
      <div className="max-h-[88vh] w-full max-w-4xl overflow-y-auto rounded-3xl bg-white p-6 shadow-xl dark:bg-gray-900">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-black text-gray-900 dark:text-white">Detalle de actividad</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {detail?.session ? `Cotización ${detail.session.cotizacion_id || "sin crear"}` : "Cargando..."}
              {detail?.session?.ip_address ? ` · IP ${detail.session.ip_address}` : ""}
            </p>
          </div>
          <button className="rounded-full px-3 py-1 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800" onClick={onClose}>Cerrar</button>
        </div>

        {loading ? <div className="text-gray-500">Cargando eventos...</div> : null}
        <div className="space-y-3">
          {(detail?.events || []).map((event) => {
            const details = parsePayload(event.payload_json);
            return (
            <div key={event.id} className="rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-950">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-gray-900 dark:text-white">{eventLabel(event.event_name)}</div>
                </div>
                <div className="text-xs text-gray-500">{fmtDate(event.created_at)}</div>
              </div>
              <div className="mt-1 text-sm text-amber-700 dark:text-amber-300">{stepLabel(event.step)}</div>
              {details.length ? (
                <div className="mt-3 grid gap-2 rounded-xl bg-white p-3 text-xs text-gray-600 dark:bg-gray-900 dark:text-gray-300 sm:grid-cols-2">
                  {details.map(([key, value]) => (
                    <div key={key}><span className="font-bold text-gray-800 dark:text-gray-100">{detailLabel(key)}:</span> {detailValue(value)}</div>
                  ))}
                </div>
              ) : null}
            </div>
          );
          })}
          {!loading && !(detail?.events || []).length ? <div className="text-gray-500">Sin eventos registrados.</div> : null}
        </div>
      </div>
    </div>
  );
}

export default function Trazabilidad() {
  const { token } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [days, setDays] = useState(30);
  const [summary, setSummary] = useState(null);
  const [funnel, setFunnel] = useState([]);
  const [daily, setDaily] = useState([]);
  const [events, setEvents] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, per_page: 15, total: 0 });
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [detailOpen, setDetailOpen] = useState(false);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const totalPages = Math.max(1, Math.ceil((pagination.total || 0) / (pagination.per_page || 15)));

  async function load(page = 1) {
    setErr("");
    setLoading(true);
    try {
      const [s, f, rows] = await Promise.all([
        api.getTrackingSummary(token, { days }),
        api.getTrackingFunnel(token, { days }),
        api.listTrackingSessions(token, { q, page, per_page: pagination.per_page || 15 }),
      ]);
      setSummary(s.summary || {});
      setFunnel(f.funnel || []);
      setDaily(f.daily || []);
      setEvents(f.events || []);
      setSessions(rows.sessions || []);
      setPagination(rows.pagination || { page, per_page: 15, total: 0 });
    } catch (e) {
      setErr(e.message || "Error cargando trazabilidad");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days]);

  async function openDetail(session) {
    setDetailOpen(true);
    setDetail(null);
    setDetailLoading(true);
    try {
      const data = await api.getTrackingSession(token, session.id || session.session_uid);
      setDetail(data);
    } catch (e) {
      setDetail({ session, events: [{ id: "err", event_name: e.message || "Error cargando timeline", created_at: new Date().toISOString() }] });
    } finally {
      setDetailLoading(false);
    }
  }

  const dailyLabels = useMemo(() => daily.map((x) => String(x.day).slice(0, 10)), [daily]);
  const dailyValues = useMemo(() => daily.map((x) => Number(x.events || 0)), [daily]);

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 dark:bg-gray-950">
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
      <div className="relative flex flex-1 flex-col overflow-y-auto overflow-x-hidden">
        <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
        <main className="grow">
          <div className="mx-auto w-full max-w-9xl px-4 py-8 sm:px-6 lg:px-8">
            <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <span className="inline-flex rounded-full bg-amber-500/10 px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] text-amber-700 dark:text-amber-300">Analíticas propias</span>
                <h1 className="mt-3 text-2xl font-black text-gray-900 dark:text-white md:text-3xl">Trazabilidad de usuarios</h1>
                <p className="text-sm text-gray-500 dark:text-gray-400">Embudo, abandono y eventos de cotización.</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {[7, 30, 90].map((d) => (
                  <button key={d} className={`rounded-xl px-4 py-2 text-sm font-bold ${days === d ? "bg-amber-600 text-white" : "bg-white text-gray-700 dark:bg-gray-900 dark:text-gray-200"}`} onClick={() => setDays(d)}>{d} días</button>
                ))}
                <button className="rounded-xl bg-sky-600 px-4 py-2 text-sm font-bold text-white" onClick={() => load(1)} disabled={loading}>{loading ? "Cargando..." : "Actualizar"}</button>
              </div>
            </div>

            {err ? <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-red-700 dark:border-red-800/50 dark:bg-red-900/20 dark:text-red-200">{err}</div> : null}

            <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-4 xl:grid-cols-7">
              <StatCard label="Sesiones" value={summary?.sessions} />
              <StatCard label="Cotizaciones" value={summary?.quotes} />
              <StatCard label="Planes elegidos" value={summary?.plan_selected} />
              <StatCard label="Pagos iniciados" value={summary?.payment_started} />
              <StatCard label="Pagos aprobados" value={summary?.payment_approved} />
              <StatCard label="Vouchers" value={summary?.voucher_sent} />
              <StatCard label="Conversión" value={`${summary?.conversion_rate || 0}%`} />
            </div>

            <div className="mb-6 grid grid-cols-1 gap-4 xl:grid-cols-2">
              <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
                <h2 className="mb-4 text-lg font-black text-gray-900 dark:text-white">Funnel de cotización</h2>
                <div className="h-80"><SimpleChart labels={funnel.map((x) => x.label)} values={funnel.map((x) => Number(x.value || 0))} /></div>
              </div>
              <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
                <h2 className="mb-4 text-lg font-black text-gray-900 dark:text-white">Eventos por día</h2>
                <div className="h-80"><SimpleChart type="line" labels={dailyLabels} values={dailyValues} color="#1478a8" /></div>
              </div>
            </div>

            <div className="mb-6 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
              <h2 className="mb-4 text-lg font-black text-gray-900 dark:text-white">Eventos más frecuentes</h2>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3 xl:grid-cols-4">
                {events.map((event) => (
                  <div key={event.event_name} className="rounded-xl bg-slate-50 p-4 dark:bg-gray-950">
                    <div className="text-sm font-bold text-gray-900 dark:text-white">{eventLabel(event.event_name)}</div>
                    <div className="mt-2 text-2xl font-black text-amber-600 dark:text-amber-300">{event.total}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
              <div className="flex flex-col gap-3 border-b border-gray-200 p-5 dark:border-gray-800 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-lg font-black text-gray-900 dark:text-white">Actividad reciente</h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400">{pagination.total || 0} recorridos registrados</p>
                </div>
                <div className="flex gap-2">
                  <input className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-950 dark:text-white" placeholder="Buscar cotización o IP" value={q} onChange={(e) => setQ(e.target.value)} />
                  <button className="rounded-xl bg-amber-600 px-4 py-2 text-sm font-bold text-white" onClick={() => load(1)}>Buscar</button>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-800">
                  <thead className="bg-gray-50 dark:bg-gray-950">
                    <tr>
                      {['Cotización', 'Estado', 'Paso', 'IP', 'Fuente', 'Actualizado', ''].map((h) => <th key={h} className="px-5 py-3 text-left text-xs font-bold uppercase tracking-wider text-gray-500">{h}</th>)}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {sessions.map((session) => (
                      <tr key={session.id} className="hover:bg-slate-50 dark:hover:bg-gray-950/60">
                        <td className="px-5 py-4 text-sm text-gray-700 dark:text-gray-200">{session.cotizacion_id || '-'}</td>
                        <td className="px-5 py-4"><span className="rounded-full bg-amber-50 px-2 py-1 text-xs font-bold text-amber-700 dark:bg-amber-900/20 dark:text-amber-200">{statusLabel(session.status)}</span></td>
                        <td className="px-5 py-4 text-sm text-gray-600 dark:text-gray-300">{stepLabel(session.current_step)}</td>
                        <td className="px-5 py-4 text-sm text-gray-600 dark:text-gray-300">{session.ip_address || '-'}</td>
                        <td className="px-5 py-4 text-sm text-gray-600 dark:text-gray-300">{session.source || session.referrer || '-'}</td>
                        <td className="px-5 py-4 text-sm text-gray-600 dark:text-gray-300">{fmtDate(session.updated_at)}</td>
                        <td className="px-5 py-4 text-right"><button className="rounded-lg bg-sky-50 px-3 py-1.5 text-sm font-bold text-sky-700 dark:bg-sky-900/20 dark:text-sky-200" onClick={() => openDetail(session)}>Ver actividad</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex items-center justify-between p-5 text-sm text-gray-500 dark:text-gray-400">
                <span>Página {pagination.page || 1} de {totalPages}</span>
                <div className="flex gap-2">
                  <button className="rounded-lg border border-gray-200 px-3 py-1.5 dark:border-gray-700" disabled={(pagination.page || 1) <= 1} onClick={() => load((pagination.page || 1) - 1)}>Anterior</button>
                  <button className="rounded-lg border border-gray-200 px-3 py-1.5 dark:border-gray-700" disabled={(pagination.page || 1) >= totalPages} onClick={() => load((pagination.page || 1) + 1)}>Siguiente</button>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
      <TimelineModal open={detailOpen} onClose={() => setDetailOpen(false)} detail={detail} loading={detailLoading} />
    </div>
  );
}
