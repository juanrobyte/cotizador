// src/pages/Vouchers.jsx
import React, { useEffect, useMemo, useState } from "react";
import Sidebar from "../partials/Sidebar";
import Header from "../partials/Header";
import { useAuth } from "../utils/AuthContext";
import * as api from "../services/api";
import { notifyError, notifySuccess } from "../utils/notify";
import { FiEye, FiEdit2, FiTrash2 } from "react-icons/fi";

// shadcn
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";

// =========================
// Helpers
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

function nowLocalDateTime() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  const yyyy = d.getFullYear();
  const mm = pad(d.getMonth() + 1);
  const dd = pad(d.getDate());
  const hh = pad(d.getHours());
  const mi = pad(d.getMinutes());
  const ss = pad(d.getSeconds());
  return `${yyyy}-${mm}-${dd} ${hh}:${mi}:${ss}`;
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
          ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-200"
          : "bg-gray-100 text-gray-700 dark:bg-gray-700/40 dark:text-gray-200"
      }`}
    >
      {active ? "Activo" : "Inactivo"}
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
    ["cotizacione_id", item.cotizacione_id],
    ["canale_id", item.canale_id],
    ["codigocanal", item.codigocanal],
    ["recibo_id", item.recibo_id],
    ["plane_id", item.plane_id],
    ["moneda_id", item.moneda_id],
    ["tarifa_id", item.tarifa_id],
    ["total", item.total],
    ["cambio", item.cambio],
    ["pasajeros", item.pasajeros],
    ["status", item.status],
    ["status2", item.status2],
    ["codigo", item.codigo],
    ["proveedore_id", item.proveedore_id],
    ["comentario", item.comentario],
    ["creator", item.creator],
    ["created", item.created],
    ["modified", item.modified],
    ["anulacion", item.anulacion],
    ["fechaanulacion", item.fechaanulacion],
    ["anuladopor", item.anuladopor],
    ["enviado", item.enviado],
    ["razonedicion", item.razonedicion],
    ["fechaedicion", item.fechaedicion],
    ["editado", item.editado],
    ["editadopor", item.editadopor],
    ["extendido", item.extendido],
    ["extension", item.extension],
    ["voucherid", item.voucherid],
    ["razonextension", item.razonextension],
    ["solicitudextension", item.solicitudextension],
    ["fechasolextension", item.fechasolextension],
    ["solextensionpor", item.solextensionpor],
    ["fechaextension", item.fechaextension],
    ["extendidopor", item.extendidopor],
    ["limiteextension", item.limiteextension],

    ["—", "—"],
    ["cotizacion.id", item.cotizacion_id],
    ["cotizacion.salida", fmtDate(item.cotizacion_salida)],
    ["cotizacion.retorno", fmtDate(item.cotizacion_retorno)],
    ["cotizacion.dias", item.cotizacion_dias],
    ["cotizacion.viajeros", item.cotizacion_viajeros],
    ["cotizacion.metodopago", item.cotizacion_metodopago],
    ["cotizacion.emailcp", item.cotizacion_emailcp],
    ["cotizacion.telefonocp", item.cotizacion_telefonocp],
    ["cotizacion.nombrecp", item.cotizacion_nombrecp],
    ["cotizacion.apellidocp", item.cotizacion_apellidocp],
    ["cotizacion.nacimientocp", fmtDate(item.cotizacion_nacimientocp)],
    ["cotizacion.tipodoccp", item.cotizacion_tipodoccp],
    ["cotizacion.documentocp", item.cotizacion_documentocp],
    ["cotizacion.direccioncp", item.cotizacion_direccioncp],
    ["cotizacion.status", item.cotizacion_status],
    ["cotizacion.status2", item.cotizacion_status2],
    ["cotizacion.pago_id", item.cotizacion_pago_id],
    ["cotizacion.recibo_id", item.cotizacion_recibo_id],
    ["cotizacion.voucher_id", item.cotizacion_voucher_id],
  ];

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-3xl rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">
              Detalle de Voucher #{item.id}
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Incluye voucher + cotización relacionada
            </p>
          </div>
          <button
            className="btn-sm border-gray-200 dark:border-gray-700"
            onClick={onClose}
          >
            Cerrar
          </button>
        </div>

        <div className="p-5 max-h-[75vh] overflow-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {fields.map(([k, v], idx) => (
              <div
                key={`${k}-${idx}`}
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

function VoucherFormModal({ token, open, onClose, onSubmit, saving, initial }) {
  const [form, setForm] = useState(() => initial || {});
  const [loadingCot, setLoadingCot] = useState(false);
  const [cotPreview, setCotPreview] = useState(null);

  useEffect(() => setForm(initial || {}), [initial]);

  const set = (k, v) => setForm((s) => ({ ...s, [k]: v }));

  // ✅ created siempre display; modified SOLO cuando se marca editado
  useEffect(() => {
    if (!open) return;
    const now = nowLocalDateTime();

    if (!initial?.id) {
      setForm((s) => ({
        ...s,
        created: now,
        modified: "",
        editado: 0,
      }));
    } else {
      // NO tocar modified aquí
      setForm((s) => ({
        ...s,
        created: s.created ?? initial.created ?? s.created,
        // si el registro ya venía editado=1, se permite mostrar NOW al abrir (audit del cambio actual)
        modified: Number(s.editado ?? initial.editado) === 1 ? now : "",
      }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initial?.id]);

  // Autopoblar cotización
  useEffect(() => {
    if (!open) return;

    const id = Number(form.cotizacione_id);
    if (!Number.isFinite(id) || id <= 0) {
      setCotPreview(null);
      return;
    }

    const t = setTimeout(async () => {
      try {
        setLoadingCot(true);
        const r = await api.getCotizacionAdmin(token, id);

        const c =
          r?.cotizacion ||
          r?.data?.cotizacion ||
          r?.row ||
          r?.result ||
          r?.cotizacion_admin ||
          null;

        if (!c) {
          setCotPreview(null);
          return;
        }

        setCotPreview(c);

        setForm((s) => ({
          ...s,
          pasajeros:
            s.pasajeros == null || s.pasajeros === ""
              ? (c.viajeros ?? s.pasajeros)
              : s.pasajeros,
          plane_id:
            s.plane_id == null || s.plane_id === ""
              ? (c.plane_id ?? s.plane_id)
              : s.plane_id,
          moneda_id:
            s.moneda_id == null || s.moneda_id === ""
              ? (c.moneda_id ?? s.moneda_id)
              : s.moneda_id,
          tarifa_id:
            s.tarifa_id == null || s.tarifa_id === ""
              ? (c.tarifa_id ?? s.tarifa_id)
              : s.tarifa_id,
          proveedore_id:
            s.proveedore_id == null || s.proveedore_id === ""
              ? (c.proveedore_id ?? s.proveedore_id)
              : s.proveedore_id,
          total:
            s.total == null || s.total === "" ? (c.total ?? s.total) : s.total,
          cambio:
            s.cambio == null || s.cambio === ""
              ? (c.cambio ?? s.cambio)
              : s.cambio,
        }));
      } catch {
        setCotPreview(null);
      } finally {
        setLoadingCot(false);
      }
    }, 350);

    return () => clearTimeout(t);
  }, [form.cotizacione_id, open, token]);

  if (!open) return null;

  const isEditado = Number(form.editado) === 1;
  const isExtendido = Number(form.extendido) === 1;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-4xl rounded-2xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">
              {initial?.id ? `Editar Voucher #${initial.id}` : "Crear Voucher"}
            </h3>
          </div>
          <button
            className="btn-sm border-gray-200 dark:border-gray-700"
            onClick={onClose}
          >
            Cerrar
          </button>
        </div>

        <form
          className="p-5"
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit?.(form);
          }}
        >
          {cotPreview && (
            <div className="mb-4 rounded-2xl border border-gray-200 dark:border-gray-700 p-3 bg-gray-50/60 dark:bg-gray-900/20">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
                <div className="text-sm text-gray-900 dark:text-gray-100 font-semibold">
                  Cotización #{cotPreview.id}
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  Viaje: {fmtDate(cotPreview.salida)} →{" "}
                  {fmtDate(cotPreview.retorno)} | Viajeros:{" "}
                  {cotPreview.viajeros ?? "-"}
                </div>
              </div>
              <div className="mt-2 grid grid-cols-1 md:grid-cols-3 gap-2">
                <div className="text-xs text-gray-700 dark:text-gray-200">
                  <span className="text-gray-500 dark:text-gray-400">
                    Email:
                  </span>{" "}
                  {cotPreview.emailcp || "-"}
                </div>
                <div className="text-xs text-gray-700 dark:text-gray-200">
                  <span className="text-gray-500 dark:text-gray-400">Tel:</span>{" "}
                  {cotPreview.telefonocp || "-"}
                </div>
                <div className="text-xs text-gray-700 dark:text-gray-200">
                  <span className="text-gray-500 dark:text-gray-400">
                    Nombre:
                  </span>{" "}
                  {`${cotPreview.nombrecp || ""} ${cotPreview.apellidocp || ""}`.trim() ||
                    "-"}
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                cotizacione_id
              </div>
              <input
                className="form-input w-full rounded-lg"
                value={form.cotizacione_id ?? ""}
                onChange={(e) => set("cotizacione_id", e.target.value)}
                placeholder="ID cotización"
              />
              {loadingCot && (
                <div className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
                  Cargando datos de cotización...
                </div>
              )}
            </div>

            <div>
              <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                plane_id
              </div>
              <input
                className="form-input w-full rounded-lg"
                value={form.plane_id ?? ""}
                onChange={(e) => set("plane_id", e.target.value)}
                placeholder="ID plan"
              />
            </div>

            <div>
              <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                moneda_id
              </div>
              <input
                className="form-input w-full rounded-lg"
                value={form.moneda_id ?? ""}
                onChange={(e) => set("moneda_id", e.target.value)}
                placeholder="ID moneda"
              />
            </div>

            <div>
              <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                tarifa_id
              </div>
              <input
                className="form-input w-full rounded-lg"
                value={form.tarifa_id ?? ""}
                onChange={(e) => set("tarifa_id", e.target.value)}
                placeholder="ID tarifa"
              />
            </div>

            <div>
              <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                proveedore_id
              </div>
              <input
                className="form-input w-full rounded-lg"
                value={form.proveedore_id ?? ""}
                onChange={(e) => set("proveedore_id", e.target.value)}
                placeholder="ID proveedor"
              />
            </div>

            <div>
              <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                codigo
              </div>
              <input
                className="form-input w-full rounded-lg"
                value={form.codigo ?? ""}
                onChange={(e) => set("codigo", e.target.value)}
                placeholder="CS-000000001"
                disabled={!isEditado}
              />
              {!isEditado && (
                <p className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
                  Para editar, marca <b>editado</b>.
                </p>
              )}
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 md:grid-cols-4 gap-3">
            <div>
              <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                total
              </div>
              <input
                className="form-input w-full rounded-lg"
                value={form.total ?? ""}
                onChange={(e) => set("total", e.target.value)}
                placeholder="0.00"
              />
            </div>
            <div>
              <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                cambio
              </div>
              <input
                className="form-input w-full rounded-lg"
                value={form.cambio ?? ""}
                onChange={(e) => set("cambio", e.target.value)}
                placeholder="0.00"
              />
            </div>
            <div>
              <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                pasajeros
              </div>
              <input
                className="form-input w-full rounded-lg"
                value={form.pasajeros ?? ""}
                onChange={(e) => set("pasajeros", e.target.value)}
                placeholder="1"
              />
            </div>
            <div>
              <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                recibo_id
              </div>
              <input
                className="form-input w-full rounded-lg"
                value={form.recibo_id ?? ""}
                onChange={(e) => set("recibo_id", e.target.value)}
                placeholder="0"
              />
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                canale_id
              </div>
              <input
                className="form-input w-full rounded-lg"
                value={form.canale_id ?? ""}
                onChange={(e) => set("canale_id", e.target.value)}
                placeholder="ID canal"
              />
            </div>
            <div>
              <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                codigocanal
              </div>
              <input
                className="form-input w-full rounded-lg"
                value={form.codigocanal ?? ""}
                onChange={(e) => set("codigocanal", e.target.value)}
                placeholder="Código canal"
              />
            </div>

            <div className="flex items-center gap-5">
              <div className="flex items-center gap-2">
                <Checkbox
                  checked={Number(form.enviado) === 1}
                  onCheckedChange={(v) => set("enviado", v ? 1 : 0)}
                />
                <span className="text-sm text-gray-700 dark:text-gray-200">
                  enviado
                </span>
              </div>

              <div className="flex items-center gap-2">
                <Checkbox
                  checked={Number(form.editado) === 1}
                  onCheckedChange={(v) => {
                    const on = !!v;
                    set("editado", on ? 1 : 0);
                    // ✅ solo si editado=1 se setea modified display
                    if (on) set("modified", nowLocalDateTime());
                    else set("modified", "");
                  }}
                />
                <span className="text-sm text-gray-700 dark:text-gray-200">
                  editado
                </span>
              </div>

              <div className="flex items-center gap-2">
                <Checkbox
                  checked={Number(form.extendido) === 1}
                  onCheckedChange={(v) => set("extendido", v ? 1 : 0)}
                />
                <span className="text-sm text-gray-700 dark:text-gray-200">
                  extendido
                </span>
              </div>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                created
              </div>
              <input
                className="form-input w-full rounded-lg opacity-80"
                value={String(form.created ?? "")}
                disabled
                readOnly
              />
            </div>

            {/* ✅ SOLO SI editado=1 */}
            {isEditado && (
              <div>
                <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                  modified
                </div>
                <input
                  className="form-input w-full rounded-lg opacity-80"
                  value={String(form.modified ?? "")}
                  disabled
                  readOnly
                />
              </div>
            )}

            <div>
              <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                fechaextension
              </div>
              <input
                className="form-input w-full rounded-lg"
                value={String(form.fechaextension ?? "")}
                onChange={(e) => set("fechaextension", e.target.value)}
                placeholder="YYYY-MM-DD HH:mm:ss"
                disabled={!isExtendido}
              />
              {!isExtendido && (
                <div className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
                  Marca <b>extendido</b> para habilitar.
                </div>
              )}
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                comentario
              </div>
              <textarea
                className="form-textarea w-full rounded-lg min-h-[64px]"
                rows={2}
                value={form.comentario ?? ""}
                onChange={(e) => set("comentario", e.target.value)}
              />
            </div>
            <div>
              <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                anulacion
              </div>
              <textarea
                className="form-textarea w-full rounded-lg min-h-[64px]"
                rows={2}
                value={form.anulacion ?? ""}
                onChange={(e) => set("anulacion", e.target.value)}
              />
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                status
              </div>
              <input
                className="form-input w-full rounded-lg"
                value={form.status ?? ""}
                onChange={(e) => set("status", e.target.value)}
                placeholder="1"
              />
            </div>
            <div>
              <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                status2
              </div>
              <input
                className="form-input w-full rounded-lg"
                value={form.status2 ?? ""}
                onChange={(e) => set("status2", e.target.value)}
                placeholder="1"
              />
            </div>
            <div>
              <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                pago_id (si aplica)
              </div>
              <input
                className="form-input w-full rounded-lg"
                value={form.pago_id ?? ""}
                onChange={(e) => set("pago_id", e.target.value)}
                placeholder="(si backend lo maneja)"
              />
            </div>
          </div>

          <div className="mt-5 flex items-center justify-end gap-2">
            <button
              type="button"
              className="btn border-gray-200 dark:border-gray-700"
              onClick={onClose}
              disabled={saving}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="btn bg-accent-cos hover:bg-accent-2 text-white"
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
export default function Vouchers() {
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
      const r = await api.listVouchersAdmin(token, {
        q: opts.q ?? q,
        status: opts.status ?? status,
        order: opts.order ?? order,
        page: nextPage,
        per_page,
      });

      setItems(r.vouchers || []);
      setPage(r.page || nextPage);
      setTotalPages(r.total_pages || 1);
      setTotal(r.total || 0);
    } catch (e) {
      setErr(e.message || "Error cargando vouchers");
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

        cotizacione_id: Number(form.cotizacione_id),
        canale_id:
          form.canale_id == null || form.canale_id === ""
            ? null
            : Number(form.canale_id),
        recibo_id:
          form.recibo_id == null || form.recibo_id === ""
            ? null
            : Number(form.recibo_id),

        plane_id: Number(form.plane_id),
        moneda_id: Number(form.moneda_id),
        tarifa_id: Number(form.tarifa_id),

        total: num(form.total, 0),
        cambio: num(form.cambio, 0),

        pasajeros:
          form.pasajeros == null || form.pasajeros === ""
            ? null
            : Number(form.pasajeros),

        status:
          form.status == null || form.status === "" ? 1 : Number(form.status),
        status2:
          form.status2 == null || form.status2 === ""
            ? 1
            : Number(form.status2),

        proveedore_id: Number(form.proveedore_id),

        enviado: Number(form.enviado) === 1 ? 1 : 0,
        editado: Number(form.editado) === 1 ? 1 : 0,
        extendido: Number(form.extendido) === 1 ? 1 : 0,

        // ✅ solo si editado=1
        codigo: Number(form.editado) === 1 ? (form.codigo ?? "") : "",

        // ✅ solo si extendido=1
        fechaextension:
          Number(form.extendido) === 1 ? (form.fechaextension ?? null) : null,
      };

      // ✅ nunca se mandan created/modified
      delete payload.created;
      delete payload.modified;

      if (editing?.id) {
        await api.updateVoucherAdmin(token, editing.id, payload);
      } else {
        await api.createVoucherAdmin(token, payload);
      }

      setFormOpen(false);
      await load(1);
    } catch (e) {
      setErr(e.message || "Error guardando voucher");
    } finally {
      setSaving(false);
    }
  }

  async function onDelete(item) {
    setErr("");
    try {
      if (
        !window.confirm(
          `¿Eliminar el voucher #${item.id}? Esto no se puede deshacer.`,
        )
      )
        return;
      await api.deleteVoucherAdmin(token, item.id);
      const next = items.length <= 1 && page > 1 ? page - 1 : page;
      await load(next);
    } catch (e) {
      setErr(e.message || "Error eliminando voucher");
    }
  }

  async function onSend(item) {
    try {
      await api.sendVoucherByCotizacion(token, item.cotizacione_id, item.cotizacion_emailcp || "");
      notifySuccess("Voucher reenviado", item.cotizacion_emailcp || undefined);
      await load(page);
    } catch (e) {
      notifyError(e, "No se pudo reenviar el voucher");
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
    { value: "0", label: "Inactivos" },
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
                  Vouchers
                </h1>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Mostrando {items.length} de {total}
                </p>
              </div>

              <div className="flex gap-2">
                <span className="inline-flex items-center rounded-full bg-amber-50 dark:bg-amber-900/20 px-3 py-1 text-xs font-bold text-amber-700 dark:text-amber-200">
                  Emisión automática desde cotización
                </span>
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
                  placeholder="Buscar por ID, código voucher, email, teléfono..."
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
                      <th className="px-4 py-3 text-left">Cotización</th>
                      <th className="px-4 py-3 text-left">Viaje</th>
                      <th className="px-4 py-3 text-left">Plan</th>
                      <th className="px-4 py-3 text-left">Voucher</th>
                      <th className="px-4 py-3 text-left">Contacto</th>
                      <th className="px-4 py-3 text-left">Status</th>
                      <th className="px-4 py-3 text-right">Acciones</th>
                    </tr>
                  </thead>

                  <tbody className="text-sm divide-y divide-gray-200 dark:divide-gray-700">
                    {items.map((v) => (
                      <tr key={v.id}>
                        <td className="px-4 py-3 text-gray-700 dark:text-gray-200">
                          #{v.cotizacione_id}
                        </td>

                        <td className="px-4 py-3 text-gray-700 dark:text-gray-200">
                          {fmtDate(v.cotizacion_salida)} →{" "}
                          {fmtDate(v.cotizacion_retorno)}
                        </td>

                        <td className="px-4 py-3 text-gray-700 dark:text-gray-200">
                          {v.plan_nombre ||
                            (v.plane_id ? `Plan #${v.plane_id}` : "-")}
                        </td>

                        <td className="px-4 py-3 text-gray-700 dark:text-gray-200">
                          <div className="text-xs text-gray-900 dark:text-gray-100">
                            {v.codigo || "-"}
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400">
                            Total: {v.total ?? "-"}
                          </div>
                        </td>

                        <td className="px-4 py-3">
                          <div className="text-gray-900 dark:text-gray-100 text-xs">
                            {v.cotizacion_emailcp || "-"}
                          </div>
                          <div className="text-gray-500 dark:text-gray-400 text-xs">
                            {v.cotizacion_telefonocp || "-"}
                          </div>
                        </td>

                        <td className="px-4 py-3">
                          <StatusBadge value={v.status} />
                        </td>

                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              className="relative group inline-flex items-center justify-center h-9 w-9 rounded-lg border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700/30 transition"
                              onClick={() => openDetails(v)}
                            >
                              <FiEye size={18} />
                            </button>

                            <button
                              className="relative group inline-flex items-center justify-center h-9 w-9 rounded-lg border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700/30 transition"
                              onClick={() => openEdit(v)}
                            >
                              <FiEdit2 size={18} />
                            </button>

                            <a
                              className="inline-flex items-center justify-center h-9 px-3 rounded-lg border border-amber-200 dark:border-amber-900/40 text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-900/20 transition text-xs font-bold"
                              href={api.voucherPdfUrl(v.cotizacione_id)}
                              target="_blank"
                              rel="noreferrer"
                            >
                              PDF
                            </a>

                            <button
                              className="inline-flex items-center justify-center h-9 px-3 rounded-lg border border-sky-200 dark:border-sky-900/40 text-sky-700 dark:text-sky-300 hover:bg-sky-50 dark:hover:bg-sky-900/20 transition text-xs font-bold"
                              onClick={() => onSend(v)}
                            >
                              Reenviar
                            </button>

                            <button
                              className="relative group inline-flex items-center justify-center h-9 w-9 rounded-lg border border-red-200 dark:border-red-900/40 text-red-600 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-900/20 transition"
                              onClick={() => onDelete(v)}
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
                          colSpan={7}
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

            <VoucherFormModal
              token={token}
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
