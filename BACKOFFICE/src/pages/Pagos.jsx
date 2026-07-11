import React, { useEffect, useMemo, useState } from "react";
import Sidebar from "../partials/Sidebar";
import Header from "../partials/Header";
import { useAuth } from "../utils/AuthContext";
import * as api from "../services/api";
import { FiEye, FiEdit2, FiTrash2, FiSlash } from "react-icons/fi";

// shadcn
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// =========================
// Helpers (sin comentarios)
// =========================
function num(v, def = 0) {
  const n = Number(String(v ?? "").replace(",", "."));
  return Number.isFinite(n) ? n : def;
}

function fmtDate(d) {
  if (!d) return "-";
  const s = String(d);

  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const [y, m, day] = s.split("-");
    return `${day}/${m}/${y}`;
  }

  const dt = new Date(s);
  if (!Number.isNaN(dt.getTime())) {
    const day = String(dt.getDate()).padStart(2, "0");
    const month = String(dt.getMonth() + 1).padStart(2, "0");
    const year = dt.getFullYear();
    return `${day}/${month}/${year}`;
  }

  return s;
}

function ShadcnSelect({
  value,
  onValueChange,
  placeholder,
  items,
  className = "",
}) {
  const safeValue = value === "" || value == null ? undefined : String(value);

  return (
    <Select value={safeValue} onValueChange={(v) => onValueChange?.(v)}>
      <SelectTrigger
        className={[
          "w-full rounded-lg",
          "bg-white dark:bg-gray-800",
          "border-gray-200 dark:border-gray-700",
          "text-gray-900 dark:text-gray-100",
          "focus:ring-2 focus:ring-[color:var(--accent)]/30",
          className,
        ].join(" ")}
      >
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>

      <SelectContent className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
        {items.map((it) => (
          <SelectItem key={it.value} value={String(it.value)}>
            {it.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function StatusBadge({ value }) {
  const active = Number(value) === 1;
  return (
    <span
      className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-semibold ${
        active
          ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-200"
          : "bg-gray-100 text-gray-700 dark:bg-gray-700/40 dark:text-gray-200"
      }`}
    >
      {active ? "Activo" : "Anulado"}
    </span>
  );
}

// =========================
// Modales
// =========================
function DetailsModal({ open, onClose, item }) {
  if (!open || !item) return null;

  const fields = [
    ["id", item.id],
    ["status", item.status],
    ["cotizacione_id", item.cotizacione_id],
    ["recibo_id", item.recibo_id],
    ["proveedore_id", item.proveedore_id],
    ["canale_id", item.canale_id],
    ["monto", item.monto],
    ["referencia", item.referencia],
    ["paypal", item.paypal],
    ["metodo", item.metodo],
    ["fechapago", item.fechapago],
    ["created", item.created],
    ["creator", item.creator],
    ["anulacion", item.anulacion],
    ["fechaanulado", item.fechaanulado],
  ];

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-3xl rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
          <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">
            Pago #{item.id}
          </h3>
          <button
            className="btn-sm border-gray-200 dark:border-gray-700"
            onClick={onClose}
          >
            Cerrar
          </button>
        </div>

        <div className="p-5 max-h-[75vh] overflow-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {fields.map(([k, v]) => (
              <div
                key={k}
                className="rounded-xl border border-gray-200 dark:border-gray-700 p-3"
              >
                <div className="text-[11px] uppercase tracking-wide text-gray-500 dark:text-gray-400">
                  {k}
                </div>
                <div className="text-sm text-gray-900 dark:text-gray-100 break-words">
                  {v == null || v === "" ? "-" : String(v)}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function PagoFormModal({ open, onClose, onSubmit, saving, initial }) {
  const [form, setForm] = useState(() => initial || {});

  useEffect(() => setForm(initial || {}), [initial]);

  const set = (k, v) => setForm((s) => ({ ...s, [k]: v }));

  if (!open) return null;

  const isEdit = Boolean(initial?.id);

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-2xl rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
          <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">
            {isEdit ? `Editar pago #${initial.id}` : "Registrar pago"}
          </h3>
          <button
            className="btn-sm border-gray-200 dark:border-gray-700"
            onClick={onClose}
          >
            Cerrar
          </button>
        </div>

        <form
          className="p-5 space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit?.(form);
          }}
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                status (1 / 0)
              </div>
              <input
                className="form-input w-full rounded-lg"
                value={form.status ?? 1}
                onChange={(e) => set("status", e.target.value)}
              />
            </div>

            <div>
              <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                cotizacione_id *
              </div>
              <input
                className="form-input w-full rounded-lg"
                value={form.cotizacione_id ?? ""}
                onChange={(e) => set("cotizacione_id", e.target.value)}
                required
              />
            </div>

            <div>
              <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                monto
              </div>
              <input
                className="form-input w-full rounded-lg"
                value={form.monto ?? ""}
                onChange={(e) => set("monto", e.target.value)}
              />
            </div>

            <div className="md:col-span-2">
              <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                referencia
              </div>
              <input
                className="form-input w-full rounded-lg"
                value={form.referencia ?? "S/R"}
                onChange={(e) => set("referencia", e.target.value)}
              />
            </div>

            <div>
              <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                método
              </div>
              <input
                className="form-input w-full rounded-lg"
                value={form.metodo ?? "paypal"}
                onChange={(e) => set("metodo", e.target.value)}
              />
            </div>

            <div className="md:col-span-2">
              <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                paypal
              </div>
              <input
                className="form-input w-full rounded-lg"
                value={form.paypal ?? ""}
                onChange={(e) => set("paypal", e.target.value)}
              />
            </div>

            <div>
              <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                recibo_id
              </div>
              <input
                className="form-input w-full rounded-lg"
                value={form.recibo_id ?? 0}
                onChange={(e) => set("recibo_id", e.target.value)}
              />
            </div>

            <div>
              <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                proveedore_id
              </div>
              <input
                className="form-input w-full rounded-lg"
                value={form.proveedore_id ?? 0}
                onChange={(e) => set("proveedore_id", e.target.value)}
              />
            </div>

            <div>
              <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                canale_id (opcional)
              </div>
              <input
                className="form-input w-full rounded-lg"
                value={form.canale_id ?? ""}
                onChange={(e) => set("canale_id", e.target.value)}
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              className="btn-sm border-gray-200 dark:border-gray-700"
              onClick={onClose}
              disabled={saving}
            >
              Cancelar
            </button>
            <button
              className="btn-sm bg-accent-cos hover:bg-accent-2 text-white"
              disabled={saving}
            >
              {saving ? "Guardando..." : "Guardar"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// =========================
// Page
// =========================
export default function Pagos() {
  const { token } = useAuth();

  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [order, setOrder] = useState("desc");

  const [page, setPage] = useState(1);
  const [per_page] = useState(15);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [detailsOpen, setDetailsOpen] = useState(false);
  const [detailsItem, setDetailsItem] = useState(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  const pages = useMemo(() => {
    const arr = [];
    for (let i = 1; i <= totalPages; i++) arr.push(i);
    return arr;
  }, [totalPages]);

  async function load(nextPage = page, opts = {}) {
    setErr("");
    setLoading(true);
    try {
      const r = await api.listPagosAdmin(token, {
        q: opts.q ?? q,
        status: opts.status ?? status,
        order: opts.order ?? order,
        page: nextPage,
        per_page,
      });

      const list = r.pagos || r.data || [];
      setItems(list);
      setPage(r.page || nextPage);
      setTotalPages(r.total_pages || 1);
      setTotal(r.total || 0);
    } catch (e) {
      setErr(e.message || "Error cargando pagos");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function openDetails(item) {
    setDetailsItem(item);
    setDetailsOpen(true);
  }

  function openCreate() {
    setEditing(null);
    setFormOpen(true);
  }

  function openEdit(item) {
    setEditing(item);
    setFormOpen(true);
  }

  async function onSubmit(form) {
    setErr("");
    setSaving(true);
    try {
      const payload = {
        ...form,
        status: form.status == null || form.status === "" ? 1 : Number(form.status),
        recibo_id: num(form.recibo_id, 0),
        cotizacione_id: num(form.cotizacione_id, 0),
        proveedore_id: num(form.proveedore_id, 0),
        canale_id:
          form.canale_id == null || form.canale_id === ""
            ? null
            : Number(form.canale_id),
        monto: num(form.monto, 0),
        referencia: (form.referencia ?? "S/R").toString(),
        paypal: (form.paypal ?? "").toString(),
        metodo: (form.metodo ?? "paypal").toString(),
      };

      if (!payload.cotizacione_id) {
        setErr("cotizacione_id es obligatorio");
        return;
      }

      if (editing?.id) {
        await api.updatePagoAdmin(token, editing.id, payload);
      } else {
        await api.createPagoAdmin(token, payload);
      }

      setFormOpen(false);
      await load(1);
    } catch (e) {
      setErr(e.message || "Error guardando pago");
    } finally {
      setSaving(false);
    }
  }

  async function onAnular(item) {
    setErr("");
    try {
      const motivo = window.prompt("Motivo de anulación (opcional):", "") ?? "";
      await api.anularPagoAdmin(token, item.id, motivo);
      await load(page);
    } catch (e) {
      setErr(e.message || "Error anulando pago");
    }
  }

  async function onDelete(item) {
    setErr("");
    try {
      if (!window.confirm(`¿Eliminar el pago #${item.id}? Esto no se puede deshacer.`)) return;
      await api.deletePagoAdmin(token, item.id);
      const next = items.length <= 1 && page > 1 ? page - 1 : page;
      await load(next);
    } catch (e) {
      setErr(e.message || "Error eliminando pago");
    }
  }

  async function onSearch() {
    await load(1);
  }

  async function onClearFilters() {
    setQ("");
    setStatus("");
    setOrder("desc");
    await load(1, { q: "", status: "", order: "desc" });
  }

  const statusFilterItems = [
    { value: "1", label: "Activos" },
    { value: "0", label: "Anulados" },
  ];

  const orderItems = [
    { value: "desc", label: "ID descendente (recientes)" },
    { value: "asc", label: "ID ascendente (antiguos)" },
  ];

  const pageItems = pages.map((p) => ({ value: String(p), label: String(p) }));

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 dark:bg-gray-950">
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
      <div className="relative flex flex-col flex-1 overflow-y-auto overflow-x-hidden">
        <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

        <main className="grow">
          <div className="px-4 sm:px-6 lg:px-8 py-8 w-full max-w-9xl mx-auto">
            <div className="sm:flex sm:justify-between sm:items-center mb-6">
              <div className="mb-4 sm:mb-0">
                <h1 className="text-2xl md:text-3xl text-gray-800 dark:text-gray-100 font-bold">
                  Pagos
                </h1>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Mostrando {items.length} de {total}
                </p>
              </div>

              <div className="flex gap-2">
                <button
                  className="btn bg-accent-cos hover:bg-accent-2 text-white"
                  onClick={openCreate}
                >
                  Registrar pago
                </button>
              </div>
            </div>

            {err ? (
              <div className="mb-4 p-3 rounded-lg bg-red-50 text-red-700 border border-red-200 dark:bg-red-900/20 dark:text-red-200 dark:border-red-800/50">
                {err}
              </div>
            ) : null}

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-4">
              <div>
                <ShadcnSelect
                  value={status}
                  onValueChange={(v) => setStatus(v)}
                  placeholder="Todos (status)"
                  items={statusFilterItems}
                />
              </div>

              <div>
                <ShadcnSelect
                  value={order}
                  onValueChange={(v) => setOrder(v)}
                  placeholder="Orden"
                  items={orderItems}
                />
              </div>

              <div className="md:col-span-2">
                <input
                  className="form-input w-full rounded-lg"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Buscar por ID, referencia, paypal, método, cotización..."
                />
              </div>

              <div className="flex gap-2 md:col-span-4">
                <button
                  className="btn flex-1 bg-gray-900 text-gray-100 hover:bg-gray-800 dark:bg-gray-100 dark:text-gray-900"
                  onClick={onSearch}
                >
                  Buscar
                </button>

                <button
                  className="btn flex-1 border-gray-200 dark:border-gray-700"
                  onClick={onClearFilters}
                >
                  Limpiar
                </button>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 shadow-xs rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="table-auto w-full">
                  <thead className="text-xs font-semibold uppercase text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-900/20 border-b border-gray-200 dark:border-gray-700">
                    <tr>
                      <th className="px-4 py-3 text-center">ID</th>
                      <th className="px-4 py-3 text-center">Status</th>
                      <th className="px-4 py-3 text-center">Cotización</th>
                      <th className="px-4 py-3 text-center">Monto</th>
                      <th className="px-4 py-3 text-center">Referencia</th>
                      <th className="px-4 py-3 text-center">Método</th>
                      <th className="px-4 py-3 text-center">Fecha</th>
                      <th className="px-4 py-3 text-center">Acciones</th>
                    </tr>
                  </thead>

                  <tbody className="text-sm divide-y divide-gray-200 dark:divide-gray-700">
                    {items.map((p) => (
                      <tr key={p.id}>
                        <td className="px-4 py-3 text-center text-gray-700 dark:text-gray-200">
                          {p.id}
                        </td>

                        <td className="px-4 py-3 text-center">
                          <StatusBadge value={p.status} />
                        </td>

                        <td className="px-4 py-3 text-center text-gray-700 dark:text-gray-200">
                          #{p.cotizacione_id}
                        </td>

                        <td className="px-4 py-3 text-center text-gray-700 dark:text-gray-200">
                          {num(p.monto, 0)}
                        </td>

                        <td className="px-4 py-3 text-center text-gray-700 dark:text-gray-200">
                          {p.referencia || "S/R"}
                        </td>

                        <td className="px-4 py-3 text-center text-gray-700 dark:text-gray-200">
                          {p.metodo || "-"}
                        </td>

                        <td className="px-4 py-3 text-center text-gray-700 dark:text-gray-200">
                          {fmtDate(p.fechapago)}
                        </td>

                        <td className="px-4 py-3 text-center">
                          <div className="inline-flex items-center gap-2">
                            <button
                              className="relative group inline-flex items-center justify-center h-9 w-9 rounded-lg border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700/30 transition"
                              onClick={() => openDetails(p)}
                              title="Ver"
                            >
                              <FiEye size={18} />
                            </button>

                            <button
                              className="relative group inline-flex items-center justify-center h-9 w-9 rounded-lg border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700/30 transition"
                              onClick={() => openEdit(p)}
                              title="Editar"
                            >
                              <FiEdit2 size={18} />
                            </button>

                            <button
                              className="relative group inline-flex items-center justify-center h-9 w-9 rounded-lg border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700/30 transition disabled:opacity-50"
                              onClick={() => onAnular(p)}
                              disabled={Number(p.status) !== 1}
                              title="Anular"
                            >
                              <FiSlash size={18} />
                            </button>

                            <button
                              className="relative group inline-flex items-center justify-center h-9 w-9 rounded-lg border border-red-200 dark:border-red-900/40 text-red-600 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-900/20 transition"
                              onClick={() => onDelete(p)}
                              title="Eliminar"
                            >
                              <FiTrash2 size={18} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}

                    {!items.length && (
                      <tr>
                        <td
                          className="px-4 py-6 text-center text-gray-500 dark:text-gray-400"
                          colSpan={8}
                        >
                          {loading ? "Cargando..." : "Sin resultados"}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="px-4 py-4 border-t border-gray-200 dark:border-gray-700 flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  Página {page} de {totalPages}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    className="btn-xs border-gray-200 dark:border-gray-700"
                    onClick={() => load(Math.max(1, page - 1))}
                    disabled={page <= 1 || loading}
                  >
                    ◀
                  </button>

                  <div className="min-w-[90px]">
                    <ShadcnSelect
                      value={String(page)}
                      onValueChange={(val) => load(Number(val))}
                      placeholder="Página"
                      items={pageItems}
                      className="h-[36px]"
                    />
                  </div>

                  <button
                    className="btn-xs border-gray-200 dark:border-gray-700"
                    onClick={() => load(Math.min(totalPages, page + 1))}
                    disabled={page >= totalPages || loading}
                  >
                    ▶
                  </button>
                </div>
              </div>
            </div>

            <DetailsModal
              open={detailsOpen}
              onClose={() => setDetailsOpen(false)}
              item={detailsItem}
            />

            <PagoFormModal
              open={formOpen}
              onClose={() => setFormOpen(false)}
              onSubmit={onSubmit}
              saving={saving}
              initial={editing}
            />
          </div>
        </main>
      </div>
    </div>
  );
}
