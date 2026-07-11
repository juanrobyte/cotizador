import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import Sidebar from "../partials/Sidebar";
import Header from "../partials/Header";
import Banner from "../partials/Banner";
import { useAuth } from "../utils/AuthContext";
import * as api from "../services/api";
import { notifyError, notifySuccess } from "../utils/notify";
import { formatCotizacionStatus, getStepPath, statusBadgeClass } from "../utils/statusLabels";

const shortcutOptions = [
  { label: "Nueva cotización", path: "/cotizaciones/nueva", icon: "quote" },
  { label: "Cotizaciones", path: "/cotizaciones", icon: "quotes" },
  { label: "Pagos", path: "/pagos", icon: "payments" },
  { label: "Vouchers", path: "/vouchers", icon: "vouchers" },
  { label: "Planes", path: "/planes", icon: "plans" },
  { label: "Trazabilidad", path: "/trazabilidad", icon: "tracking" },
];

function fmtDate(d) {
  if (!d) return "-";
  const s = String(d);
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
    const [y, m, day] = s.slice(0, 10).split("-");
    return `${day}/${m}/${y}`;
  }
  return s;
}

function money(v, abrev = "") {
  const n = Number(v || 0);
  if (!Number.isFinite(n) || n <= 0) return "-";
  return `${n.toLocaleString("es-CO", { maximumFractionDigits: 2 })}${abrev ? ` ${abrev}` : ""}`;
}

function StatusPill({ children }) {
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${statusBadgeClass(children)}`}>{children}</span>;
}

function Dashboard() {
  const { token, user } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [savingShortcuts, setSavingShortcuts] = useState(false);

  const shortcuts = useMemo(() => {
    const saved = data?.shortcuts || [];
    return saved.length ? saved : shortcutOptions.slice(0, 4);
  }, [data]);

  async function load() {
    setLoading(true);
    try {
      const r = await api.getDashboardAdmin(token);
      setData(r);
    } catch (e) {
      notifyError(e, "No se pudo cargar el dashboard");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function toggleShortcut(option) {
    const current = shortcuts.map((s) => ({ label: s.label, path: s.path, icon: s.icon }));
    const exists = current.some((s) => s.path === option.path);
    const next = exists ? current.filter((s) => s.path !== option.path) : [...current, option];
    setSavingShortcuts(true);
    try {
      const r = await api.saveDashboardShortcuts(token, next);
      setData((prev) => ({ ...(prev || {}), shortcuts: r.shortcuts || next }));
      notifySuccess("Atajos actualizados");
    } catch (e) {
      notifyError(e, "No se pudieron guardar los atajos");
    } finally {
      setSavingShortcuts(false);
    }
  }

  const kpis = [
    { label: "Ventas", value: data?.kpis?.ventas || 0, hint: "Pagos o vouchers generados" },
    { label: "Abiertas", value: data?.kpis?.cotizaciones_abiertas || 0, hint: "Cotizaciones por completar" },
    { label: "Pendientes de pago", value: data?.kpis?.pagos_pendientes || 0, hint: "Plan seleccionado sin pago" },
    { label: "Vouchers", value: data?.kpis?.vouchers_emitidos || 0, hint: "Emitidos y activos" },
  ];

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 dark:bg-gray-950">
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

      <div className="relative flex flex-col flex-1 overflow-y-auto overflow-x-hidden">
        <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

        <main className="grow">
          <div className="px-4 sm:px-6 lg:px-8 py-8 w-full max-w-7xl mx-auto">
            <section className="relative overflow-hidden rounded-3xl border border-sky-100 dark:border-sky-900/40 bg-white dark:bg-gray-900 shadow-sm mb-8">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(245,158,11,.22),transparent_34%),linear-gradient(135deg,rgba(11,134,209,.10),transparent_45%)]" />
              <div className="relative p-6 sm:p-8 lg:p-10 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
                <div className="max-w-3xl">
                  <span className="inline-flex rounded-full bg-amber-500/10 px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] text-amber-700 dark:text-amber-300">
                    Operación comercial
                  </span>
                  <h1 className="mt-4 text-3xl md:text-4xl font-black tracking-tight text-gray-900 dark:text-white">
                    {user?.nombre ? `Hola, ${user.nombre}` : "Dashboard Tu Marca"}
                  </h1>
                  <p className="mt-3 text-sm md:text-base text-gray-600 dark:text-gray-300 max-w-2xl">
                    Continúa ventas incompletas, revisa la actividad reciente y entra rápido a tus módulos frecuentes.
                  </p>
                </div>
                <Link to="/cotizaciones/nueva" className="inline-flex items-center justify-center rounded-full bg-gray-900 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-sky-900/10 hover:bg-gray-800 dark:bg-white dark:text-gray-900 dark:hover:bg-gray-100">
                  Nueva cotización
                </Link>
              </div>
            </section>

            <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
              {kpis.map((item) => (
                <div key={item.label} className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm">
                  <div className="text-xs font-bold uppercase tracking-[0.16em] text-gray-400 dark:text-gray-500">{item.label}</div>
                  <div className="mt-3 text-3xl font-black text-gray-900 dark:text-white">{loading ? "..." : item.value}</div>
                  <div className="mt-2 text-sm text-gray-500 dark:text-gray-400">{item.hint}</div>
                </div>
              ))}
            </section>

            <section className="grid grid-cols-1 xl:grid-cols-3 gap-5 mb-8">
              <div className="xl:col-span-2 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between">
                  <h2 className="text-lg font-black text-gray-900 dark:text-white">Continuar cotizaciones</h2>
                  <Link to="/cotizaciones" className="text-sm font-bold text-amber-700 dark:text-amber-300">Ver todas</Link>
                </div>
                <div className="divide-y divide-gray-100 dark:divide-gray-800">
                  {(data?.incompletas || []).map((c) => (
                    <div key={c.id} className="p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                      <div>
                        <div className="font-bold text-gray-900 dark:text-white">Cotización #{c.id} · {c.emailcp || "sin email"}</div>
                        <div className="mt-1 text-sm text-gray-500 dark:text-gray-400">{fmtDate(c.salida)} a {fmtDate(c.retorno)} · {c.plan_nombre || "Sin plan"}</div>
                        <div className="mt-2"><StatusPill>{formatCotizacionStatus(c)}</StatusPill></div>
                      </div>
                      <Link to={getStepPath(c)} className="btn bg-accent-cos hover:bg-accent-2 text-white justify-center">Continuar</Link>
                    </div>
                  ))}
                  {!loading && !(data?.incompletas || []).length ? <div className="p-6 text-sm text-gray-500 dark:text-gray-400">No hay cotizaciones pendientes recientes.</div> : null}
                </div>
              </div>

              <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm p-5">
                <div className="flex items-center justify-between gap-3 mb-4">
                  <h2 className="text-lg font-black text-gray-900 dark:text-white">Mis atajos</h2>
                  {savingShortcuts ? <span className="text-xs text-gray-500">Guardando...</span> : null}
                </div>
                <div className="grid grid-cols-1 gap-3 mb-5">
                  {shortcuts.map((item) => (
                    <Link key={item.path} to={item.path} className="rounded-xl border border-gray-200 dark:border-gray-800 px-4 py-3 text-sm font-bold text-gray-800 dark:text-gray-100 hover:border-amber-300 hover:bg-amber-50/40 dark:hover:bg-white/5">
                      {item.label}
                    </Link>
                  ))}
                </div>
                <div className="text-xs font-bold uppercase tracking-[0.16em] text-gray-400 mb-2">Configurar</div>
                <div className="flex flex-wrap gap-2">
                  {shortcutOptions.map((option) => {
                    const active = shortcuts.some((s) => s.path === option.path);
                    return (
                      <button key={option.path} className={`btn-xs ${active ? "bg-amber-600 text-white" : "border-gray-200 dark:border-gray-700"}`} onClick={() => toggleShortcut(option)}>
                        {active ? "Quitar" : "Agregar"} {option.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            <section className="grid grid-cols-1 xl:grid-cols-2 gap-5">
              <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b border-gray-200 dark:border-gray-800"><h2 className="text-lg font-black text-gray-900 dark:text-white">Últimas ventas</h2></div>
                <div className="divide-y divide-gray-100 dark:divide-gray-800">
                  {(data?.ultimasVentas || []).map((v) => (
                    <div key={v.id} className="p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="font-bold text-gray-900 dark:text-white">#{v.id} · {v.nombrecp || v.emailcp || "Cliente"}</div>
                          <div className="mt-1 text-sm text-gray-500 dark:text-gray-400">{v.plan_nombre || "Plan"} · {v.pago_metodo || v.metodopago || "Pago"}</div>
                        </div>
                        <div className="text-right text-sm font-black text-gray-900 dark:text-white">{money(v.pago_monto || v.totalcambio || v.totalplan, v.abrev)}</div>
                      </div>
                    </div>
                  ))}
                  {!loading && !(data?.ultimasVentas || []).length ? <div className="p-6 text-sm text-gray-500 dark:text-gray-400">Aún no hay ventas recientes.</div> : null}
                </div>
              </div>

              <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b border-gray-200 dark:border-gray-800"><h2 className="text-lg font-black text-gray-900 dark:text-white">Últimas cotizaciones</h2></div>
                <div className="divide-y divide-gray-100 dark:divide-gray-800">
                  {(data?.ultimasCotizaciones || []).slice(0, 6).map((c) => (
                    <div key={c.id} className="p-5 flex items-start justify-between gap-3">
                      <div>
                        <div className="font-bold text-gray-900 dark:text-white">#{c.id} · {c.emailcp || "sin email"}</div>
                        <div className="mt-1 text-sm text-gray-500 dark:text-gray-400">{c.pais_origen_nombre || "Origen"} a {c.pais_destino_nombre || "Destino"}</div>
                        <div className="mt-2"><StatusPill>{formatCotizacionStatus(c)}</StatusPill></div>
                      </div>
                      <Link to={getStepPath(c)} className="text-sm font-bold text-amber-700 dark:text-amber-300">Abrir</Link>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>
        </main>

        <Banner />
      </div>
    </div>
  );
}

export default Dashboard;
