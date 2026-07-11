import React, { useEffect, useMemo, useState } from "react";
import Sidebar from "../partials/Sidebar";
import Header from "../partials/Header";
import { useAuth } from "../utils/AuthContext";
import * as api from "../services/api";

import { FiEye, FiEdit2, FiTrash2 } from "react-icons/fi";
import { Package, Globe, MapPin, Briefcase, Search, UsersRound } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const INPUT_CLASS =
  "bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100";

const SELECT_TRIGGER_CLASS = [
  "w-full rounded-lg",
  "bg-white dark:bg-gray-800",
  "border-gray-200 dark:border-gray-700",
  "text-gray-900 dark:text-gray-100",
  "focus:ring-2 focus:ring-[color:var(--color-accent-2)]/30",
].join(" ");

const SELECT_CONTENT_CLASS =
  "bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700";

const BTN_PRIMARY =
  "btn bg-accent-cos hover:bg-accent-2 text-white cursor-pointer";
const BTN_SECONDARY =
  "btn border border-gray-300 dark:border-gray-700 bg-transparent cursor-pointer";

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
      <SelectTrigger className={[SELECT_TRIGGER_CLASS, className].join(" ")}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent className={SELECT_CONTENT_CLASS}>
        {items.map((it) => (
          <SelectItem key={it.value} value={it.value}>
            {it.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function num(v, def = 0) {
  const n = Number(String(v ?? "").replace(",", "."));
  return Number.isFinite(n) ? n : def;
}

function boolish(v) {
  return Number(v) ? 1 : 0;
}

function fmtMoney(v) {
  return num(v, 0).toFixed(2);
}

function chipClass(active) {
  return [
    "inline-flex items-center justify-center rounded-full px-3 py-1 text-xs font-semibold border",
    active
      ? "bg-emerald-200/70 text-emerald-900 border-emerald-300 dark:bg-emerald-900/30 dark:text-emerald-200 dark:border-emerald-700/60"
      : "bg-slate-200/70 text-slate-900 border-slate-300 dark:bg-gray-700/40 dark:text-gray-200 dark:border-gray-600/60",
  ].join(" ");
}

function TooltipIconButton({ title, onClick, children }) {
  return (
    <div className="relative group">
      <button
        type="button"
        title={title}
        onClick={onClick}
        className="inline-flex items-center justify-center h-10 w-10 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700/30 transition"
      >
        {children}
      </button>

      <div className="pointer-events-none absolute left-1/2 -translate-x-1/2 -top-10 z-30 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition">
        <div className="whitespace-nowrap rounded-lg bg-gray-900 text-white text-xs px-2.5 py-1.5 shadow-lg">
          {title}
        </div>
      </div>
    </div>
  );
}

function ModalShell({ title, open, onClose, children, footer }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-5xl rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">
            {title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700/30 transition"
          >
            ✕
          </button>
        </div>

        <div className="p-5 max-h-[75vh] overflow-auto">{children}</div>

        {footer ? (
          <div className="px-5 py-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50/60 dark:bg-gray-900/20">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function DetailsModal({ open, onClose, item }) {
  return (
    <ModalShell
      title={`Descuento #${item?.id ?? ""} — Detalles`}
      open={open}
      onClose={onClose}
    >
      {!item ? (
        <div className="text-gray-600 dark:text-gray-300">Sin datos.</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          {Object.entries(item).map(([k, v]) => (
            <div
              key={k}
              className="rounded-xl border border-gray-200 dark:border-gray-700 p-3"
            >
              <div className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                {k}
              </div>
              <div className="mt-1 text-gray-900 dark:text-gray-100 break-words">
                {v === null || v === undefined || v === "" ? "-" : String(v)}
              </div>
            </div>
          ))}
        </div>
      )}
    </ModalShell>
  );
}

function BulkAssignModal({
  title,
  open,
  onClose,
  items = [],
  getKey,
  getLabel,
  initialSelected = [],
  onSave,
}) {
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState(new Set());
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!open) return;
    setSelected(new Set((initialSelected || []).map(Number)));
    setQ("");
    setBusy(false);
    setErr("");
  }, [open, initialSelected]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return items;
    return items.filter((it) =>
      String(getLabel(it) || "").toLowerCase().includes(term)
    );
  }, [items, q, getLabel]);

  const allFilteredSelected = useMemo(() => {
    if (!filtered.length) return false;
    return filtered.every((it) => selected.has(Number(getKey(it))));
  }, [filtered, selected, getKey]);

  function toggle(id, checked) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (checked) next.add(Number(id));
      else next.delete(Number(id));
      return next;
    });
  }

  function toggleAllFiltered(checked) {
    setSelected((prev) => {
      const next = new Set(prev);
      filtered.forEach((it) => {
        const id = Number(getKey(it));
        if (checked) next.add(id);
        else next.delete(id);
      });
      return next;
    });
  }

  async function save() {
    setBusy(true);
    setErr("");
    try {
      await onSave?.([...selected]);
      onClose?.();
    } catch (e) {
      setErr(e?.message || "Error guardando");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ModalShell
      title={title}
      open={open}
      onClose={onClose}
      footer={
        <div className="flex justify-end gap-2">
          <button type="button" className={BTN_SECONDARY} onClick={onClose} disabled={busy}>
            Cancelar
          </button>
          <button type="button" className={BTN_PRIMARY} onClick={save} disabled={busy}>
            {busy ? "Guardando..." : "Guardar"}
          </button>
        </div>
      }
    >
      {err ? (
        <div className="rounded-xl border border-red-300/50 bg-red-500/10 text-red-200 px-4 py-2 text-sm mb-4">
          {err}
        </div>
      ) : null}

      <div className="rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/20">
          <div className="flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
            <div className="relative w-full md:max-w-md">
              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                size={16}
              />
              <Input
                className={`pl-9 ${INPUT_CLASS}`}
                placeholder="Buscar..."
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>

            <label className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-200">
              <Checkbox
                checked={allFilteredSelected}
                onCheckedChange={(v) => toggleAllFiltered(Boolean(v))}
              />
              Seleccionar todo lo filtrado
            </label>
          </div>
        </div>

        <div className="max-h-[50vh] overflow-auto divide-y divide-gray-200 dark:divide-gray-700">
          {filtered.length ? (
            filtered.map((it) => {
              const id = Number(getKey(it));
              const checked = selected.has(id);

              return (
                <label
                  key={id}
                  className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700/20 cursor-pointer"
                >
                  <Checkbox
                    checked={checked}
                    onCheckedChange={(v) => toggle(id, Boolean(v))}
                  />
                  <div className="text-sm text-gray-900 dark:text-gray-100">
                    {getLabel(it)}
                  </div>
                </label>
              );
            })
          ) : (
            <div className="px-4 py-6 text-sm text-gray-600 dark:text-gray-300">
              Sin resultados
            </div>
          )}
        </div>
      </div>
    </ModalShell>
  );
}

function DescuentoFormModal({ open, onClose, onSaved, initial }) {
  const { token } = useAuth();
  const isEdit = Boolean(initial?.id);

  const [form, setForm] = useState({
    nombre: "",
    descuento: 0,
    minimo: 1,
    maximo: 1,
    mindias: 1,
    maxdias: 1,
    status: 1,
  });

  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!open) return;

    const s = initial || {};
    setForm({
      nombre: s.nombre ?? "",
      descuento: s.descuento ?? 0,
      minimo: s.minimo ?? 1,
      maximo: s.maximo ?? 1,
      mindias: s.mindias ?? 1,
      maxdias: s.maxdias ?? 1,
      status: s.status ?? 1,
    });
    setBusy(false);
    setErr("");
  }, [open, initial]);

  function setField(k, v) {
    setForm((p) => ({ ...p, [k]: v }));
  }

  async function submit(e) {
    e.preventDefault();
    setErr("");
    setBusy(true);

    try {
      const payload = {
        nombre: String(form.nombre || "").trim(),
        descuento: num(form.descuento, 0),
        minimo: num(form.minimo, 1),
        maximo: num(form.maximo, 1),
        mindias: num(form.mindias, 1),
        maxdias: num(form.maxdias, 1),
        status: boolish(form.status),
      };

      if (!payload.nombre) throw new Error("El nombre del descuento es requerido");
      if (payload.minimo > payload.maximo) {
        throw new Error("El mínimo de viajeros no puede ser mayor al máximo");
      }
      if (payload.mindias > payload.maxdias) {
        throw new Error("El mínimo de días no puede ser mayor al máximo");
      }

      if (isEdit) {
        await api.updateDescuentoAdmin(token, initial.id, payload);
      } else {
        await api.createDescuentoAdmin(token, payload);
      }

      onSaved?.();
      onClose();
    } catch (e2) {
      setErr(e2?.message || "Error guardando descuento");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ModalShell
      title={isEdit ? `Editar descuento #${initial?.id}` : "Registrar descuento"}
      open={open}
      onClose={onClose}
      footer={
        <div className="flex items-center justify-end gap-2">
          <button type="button" className={BTN_SECONDARY} onClick={onClose} disabled={busy}>
            Cancelar
          </button>
          <button type="submit" form="descuento-form" className={BTN_PRIMARY} disabled={busy}>
            {busy ? "Guardando..." : "Guardar"}
          </button>
        </div>
      }
    >
      <form id="descuento-form" onSubmit={submit} className="space-y-4">
        {err ? (
          <div className="rounded-xl border border-red-300/50 bg-red-500/10 text-red-200 px-4 py-2 text-sm">
            {err}
          </div>
        ) : null}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <div className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-2">
              Nombre / cupón
            </div>
            <Input
              className={INPUT_CLASS}
              value={form.nombre}
              onChange={(e) => setField("nombre", e.target.value)}
              placeholder="Ej: ANA RUIZ"
            />
          </div>

          <div>
            <div className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-2">
              Descuento (%)
            </div>
            <Input
              className={INPUT_CLASS}
              type="number"
              step="0.01"
              value={form.descuento}
              onChange={(e) => setField("descuento", e.target.value)}
              placeholder="10.00"
            />
          </div>

          <div className="flex items-center gap-4 pt-8">
            <label className="flex items-center gap-2 text-sm text-gray-800 dark:text-gray-200">
              <Checkbox
                checked={Boolean(form.status)}
                onCheckedChange={(v) => setField("status", v ? 1 : 0)}
              />
              Activo
            </label>
          </div>

          <div>
            <div className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-2">
              Viajeros (mínimo / máximo)
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Input
                className={INPUT_CLASS}
                type="number"
                value={form.minimo}
                onChange={(e) => setField("minimo", e.target.value)}
                placeholder="Min"
              />
              <Input
                className={INPUT_CLASS}
                type="number"
                value={form.maximo}
                onChange={(e) => setField("maximo", e.target.value)}
                placeholder="Max"
              />
            </div>
          </div>

          <div>
            <div className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-2">
              Días (mínimo / máximo)
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Input
                className={INPUT_CLASS}
                type="number"
                value={form.mindias}
                onChange={(e) => setField("mindias", e.target.value)}
                placeholder="Min"
              />
              <Input
                className={INPUT_CLASS}
                type="number"
                value={form.maxdias}
                onChange={(e) => setField("maxdias", e.target.value)}
                placeholder="Max"
              />
            </div>
          </div>
        </div>
      </form>
    </ModalShell>
  );
}

export default function Descuentos() {
  const { token } = useAuth();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({
    page: 1,
    per_page: 15,
    total: 0,
    total_pages: 1,
    order: "desc",
  });

  const [q, setQ] = useState("");
  const [status, setStatus] = useState("__all__");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const [planesCatalogo, setPlanesCatalogo] = useState([]);
  const [paisesCatalogo, setPaisesCatalogo] = useState([]);
  const [destinosCatalogo, setDestinosCatalogo] = useState([]);
  const [proveedoresCatalogo, setProveedoresCatalogo] = useState([]);
  const [tclientesCatalogo, setTClientesCatalogo] = useState([]);

  const [modalDetails, setModalDetails] = useState({ open: false, item: null });
  const [modalForm, setModalForm] = useState({ open: false, item: null });

  const [modalPlanes, setModalPlanes] = useState({ open: false, item: null, selected: [] });
  const [modalPaises, setModalPaises] = useState({ open: false, item: null, selected: [] });
  const [modalDestinos, setModalDestinos] = useState({ open: false, item: null, selected: [] });
  const [modalProveedores, setModalProveedores] = useState({ open: false, item: null, selected: [] });
  const [modalTClientes, setModalTClientes] = useState({ open: false, item: null, selected: [] });

  const statusFilterItems = [
    { value: "__all__", label: "Todos" },
    { value: "1", label: "Activos" },
    { value: "0", label: "Inactivos" },
  ];

async function loadCatalogos() {
  try {
    const r = await api.getDescuentoCatalogosAdmin(token);

    setPlanesCatalogo(Array.isArray(r?.planes) ? r.planes : []);
    setPaisesCatalogo(Array.isArray(r?.paises) ? r.paises : []);
    setDestinosCatalogo(Array.isArray(r?.destinos) ? r.destinos : []);
    setProveedoresCatalogo(Array.isArray(r?.proveedores) ? r.proveedores : []);
    setTClientesCatalogo(Array.isArray(r?.tclientes) ? r.tclientes : []);
  } catch (e) {
    console.error("loadCatalogos error:", e);
    setErr(e?.message || "Error cargando catálogos de descuentos");
    setPlanesCatalogo([]);
    setPaisesCatalogo([]);
    setDestinosCatalogo([]);
    setProveedoresCatalogo([]);
    setTClientesCatalogo([]);
  }
}

async function ensureCatalogosLoaded() {
  const empty =
    !planesCatalogo.length &&
    !paisesCatalogo.length &&
    !destinosCatalogo.length &&
    !proveedoresCatalogo.length &&
    !tclientesCatalogo.length;

  if (empty) {
    await loadCatalogos();
  }
}

  async function loadDescuentos(page = meta.page) {
    setLoading(true);
    setErr("");

    try {
      const r = await api.listDescuentosAdmin(token, {
        q,
        status: status === "__all__" ? "" : status,
        page,
        per_page: meta.per_page,
        order: meta.order,
      });

      setItems(r.descuentos || []);
      setMeta({
        page: r.page || 1,
        per_page: r.per_page || 15,
        total: r.total || 0,
        total_pages: r.total_pages || 1,
        order: r.order || "desc",
      });
    } catch (e2) {
      setErr(e2?.message || "Error cargando descuentos");
      setItems([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!token) return;
    loadCatalogos();
    loadDescuentos(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

async function openPlanes(item) {
  try {
    await ensureCatalogosLoaded();
    const r = await api.getDescuentoPlanesAdmin(token, item.id);
    setModalPlanes({ open: true, item, selected: r.plane_ids || [] });
  } catch (e) {
    alert(e?.message || "No se pudieron cargar los planes");
  }
}

async function openPaises(item) {
  try {
    await ensureCatalogosLoaded();
    const r = await api.getDescuentoPaisesAdmin(token, item.id);
    setModalPaises({ open: true, item, selected: r.paise_ids || [] });
  } catch (e) {
    alert(e?.message || "No se pudieron cargar los países");
  }
}

async function openDestinos(item) {
  try {
    await ensureCatalogosLoaded();
    const r = await api.getDescuentoDestinosAdmin(token, item.id);
    setModalDestinos({ open: true, item, selected: r.destino_ids || [] });
  } catch (e) {
    alert(e?.message || "No se pudieron cargar los destinos");
  }
}

async function openProveedores(item) {
  try {
    await ensureCatalogosLoaded();
    const r = await api.getDescuentoProveedoresAdmin(token, item.id);
    setModalProveedores({ open: true, item, selected: r.proveedore_ids || [] });
  } catch (e) {
    alert(e?.message || "No se pudieron cargar los proveedores");
  }
}

async function openTClientes(item) {
  try {
    await ensureCatalogosLoaded();
    const r = await api.getDescuentoTClientesAdmin(token, item.id);
    setModalTClientes({ open: true, item, selected: r.tcliente_ids || [] });
  } catch (e) {
    alert(e?.message || "No se pudieron cargar los tipos de cliente");
  }
}

  async function onDelete(item) {
    const ok = window.confirm(`¿Seguro que deseas eliminar el descuento "${item.nombre}"?`);
    if (!ok) return;

    try {
      await api.deleteDescuentoAdmin(token, item.id);
      await loadDescuentos(meta.page);
    } catch (e2) {
      alert(e2?.message || "No se pudo eliminar");
    }
  }

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 dark:bg-gray-950">
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

      <div className="relative flex flex-col flex-1 overflow-y-auto overflow-x-hidden">
        <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

        <main className="grow">
          <div className="px-4 sm:px-6 lg:px-8 py-8 w-full max-w-9xl mx-auto">
            <div className="sm:flex sm:justify-between sm:items-center mb-8">
              <div className="mb-4 sm:mb-0">
                <h1 className="text-2xl md:text-3xl text-gray-800 dark:text-gray-100 font-bold">
                  Descuentos
                </h1>
              </div>

              <button className={BTN_PRIMARY} onClick={() => setModalForm({ open: true, item: null })}>
                Registrar descuento
              </button>
            </div>

            <div className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4 mb-6">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div className="md:col-span-2">
                  <Input
                    className={INPUT_CLASS}
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder="Buscar por nombre / id"
                  />
                </div>

                <ShadcnSelect
                  value={status}
                  onValueChange={setStatus}
                  placeholder="Status"
                  items={statusFilterItems}
                  className="h-[42px]"
                />

                <button
                  className={BTN_SECONDARY}
                  onClick={() => loadDescuentos(1)}
                  disabled={loading}
                >
                  {loading ? "Buscando..." : "Buscar"}
                </button>
              </div>
            </div>

            {err ? (
              <div className="rounded-xl border border-red-300/50 bg-red-500/10 text-red-200 px-4 py-3 text-sm mb-6">
                {err}
              </div>
            ) : null}

            <div className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="table-auto w-full dark:text-gray-300">
                  <thead className="text-xs uppercase text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-900/20 border-b border-gray-200 dark:border-gray-700">
                    <tr>
                      <th className="px-4 py-3 text-left">ID</th>
                      <th className="px-4 py-3 text-left">Nombre</th>
                      <th className="px-4 py-3 text-left">% Desc.</th>
                      <th className="px-4 py-3 text-left">Viajeros</th>
                      <th className="px-4 py-3 text-left">Días</th>
                      <th className="px-4 py-3 text-left">Estado</th>
                      <th className="px-4 py-3 text-left">Asociaciones</th>
                      <th className="px-4 py-3 text-right">Acciones</th>
                    </tr>
                  </thead>

                  <tbody className="text-sm divide-y divide-gray-200 dark:divide-gray-700">
                    {loading ? (
                      <tr>
                        <td colSpan="8" className="px-4 py-6 text-center text-gray-600 dark:text-gray-300">
                          Cargando...
                        </td>
                      </tr>
                    ) : items.length ? (
                      items.map((item) => (
                        <tr key={item.id}>
                          <td className="px-4 py-3 font-medium text-gray-900 dark:text-gray-100">
                            #{item.id}
                          </td>
                          <td className="px-4 py-3">{item.nombre}</td>
                          <td className="px-4 py-3">{fmtMoney(item.descuento)}%</td>
                          <td className="px-4 py-3">{item.minimo} - {item.maximo}</td>
                          <td className="px-4 py-3">{item.mindias} - {item.maxdias}</td>
                          <td className="px-4 py-3">
                            <span className={chipClass(Boolean(item.status))}>
                              {Number(item.status) ? "Activo" : "Inactivo"}
                            </span>
                          </td>

                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2 flex-wrap">
                              <TooltipIconButton title="Asociar planes" onClick={() => openPlanes(item)}>
                                <Package size={17} />
                              </TooltipIconButton>

                              <TooltipIconButton title="Asociar países" onClick={() => openPaises(item)}>
                                <Globe size={17} />
                              </TooltipIconButton>

                              <TooltipIconButton title="Asociar destinos" onClick={() => openDestinos(item)}>
                                <MapPin size={17} />
                              </TooltipIconButton>

                              <TooltipIconButton title="Asociar proveedores" onClick={() => openProveedores(item)}>
                                <UsersRound size={17} />
                              </TooltipIconButton>

                              <TooltipIconButton title="Asociar tipos de cliente" onClick={() => openTClientes(item)}>
                                <Briefcase size={17} />
                              </TooltipIconButton>
                            </div>
                          </td>

                          <td className="px-4 py-3">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                className="inline-flex items-center justify-center h-9 w-9 rounded-lg border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700/30 transition"
                                onClick={() => setModalDetails({ open: true, item })}
                                title="Ver"
                              >
                                <FiEye size={16} />
                              </button>
                              <button
                                className="inline-flex items-center justify-center h-9 w-9 rounded-lg border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700/30 transition"
                                onClick={() => setModalForm({ open: true, item })}
                                title="Editar"
                              >
                                <FiEdit2 size={16} />
                              </button>
                              <button
                                className="inline-flex items-center justify-center h-9 w-9 rounded-lg border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700/30 transition"
                                onClick={() => onDelete(item)}
                                title="Eliminar"
                              >
                                <FiTrash2 size={16} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="8" className="px-4 py-6 text-center text-gray-600 dark:text-gray-300">
                          Sin registros
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="px-4 py-4 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between">
                <div className="text-sm text-gray-600 dark:text-gray-300">
                  Mostrando {items.length} de {meta.total}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    className={BTN_SECONDARY}
                    onClick={() => loadDescuentos(Math.max(1, meta.page - 1))}
                    disabled={meta.page <= 1 || loading}
                  >
                    Anterior
                  </button>
                  <button
                    className={BTN_SECONDARY}
                    onClick={() => loadDescuentos(Math.min(meta.total_pages, meta.page + 1))}
                    disabled={meta.page >= meta.total_pages || loading}
                  >
                    Siguiente
                  </button>
                </div>
              </div>
            </div>
          </div>
        </main>

        <DetailsModal
          open={modalDetails.open}
          onClose={() => setModalDetails({ open: false, item: null })}
          item={modalDetails.item}
        />

        <DescuentoFormModal
          open={modalForm.open}
          onClose={() => setModalForm({ open: false, item: null })}
          onSaved={() => loadDescuentos(meta.page)}
          initial={modalForm.item}
        />

        <BulkAssignModal
          title={`Planes disponibles — Descuento #${modalPlanes.item?.id ?? ""}`}
          open={modalPlanes.open}
          onClose={() => setModalPlanes({ open: false, item: null, selected: [] })}
          items={planesCatalogo}
          getKey={(it) => Number(it.id)}
          getLabel={(it) => it.nombre}
          initialSelected={modalPlanes.selected}
          onSave={(ids) => api.saveDescuentoPlanesAdmin(token, modalPlanes.item.id, ids)}
        />

        <BulkAssignModal
          title={`Países disponibles — Descuento #${modalPaises.item?.id ?? ""}`}
          open={modalPaises.open}
          onClose={() => setModalPaises({ open: false, item: null, selected: [] })}
          items={paisesCatalogo}
          getKey={(it) => Number(it.id)}
          getLabel={(it) => it.nombre}
          initialSelected={modalPaises.selected}
          onSave={(ids) => api.saveDescuentoPaisesAdmin(token, modalPaises.item.id, ids)}
        />

        <BulkAssignModal
          title={`Destinos disponibles — Descuento #${modalDestinos.item?.id ?? ""}`}
          open={modalDestinos.open}
          onClose={() => setModalDestinos({ open: false, item: null, selected: [] })}
          items={destinosCatalogo}
          getKey={(it) => Number(it.id)}
          getLabel={(it) => it.nombre}
          initialSelected={modalDestinos.selected}
          onSave={(ids) => api.saveDescuentoDestinosAdmin(token, modalDestinos.item.id, ids)}
        />

        <BulkAssignModal
          title={`Proveedores disponibles — Descuento #${modalProveedores.item?.id ?? ""}`}
          open={modalProveedores.open}
          onClose={() => setModalProveedores({ open: false, item: null, selected: [] })}
          items={proveedoresCatalogo}
          getKey={(it) => Number(it.id)}
          getLabel={(it) => it.nombre}
          initialSelected={modalProveedores.selected}
          onSave={(ids) => api.saveDescuentoProveedoresAdmin(token, modalProveedores.item.id, ids)}
        />

        <BulkAssignModal
          title={`Tipos de cliente — Descuento #${modalTClientes.item?.id ?? ""}`}
          open={modalTClientes.open}
          onClose={() => setModalTClientes({ open: false, item: null, selected: [] })}
          items={tclientesCatalogo}
          getKey={(it) => Number(it.id)}
          getLabel={(it) => it.nombre}
          initialSelected={modalTClientes.selected}
          onSave={(ids) => api.saveDescuentoTClientesAdmin(token, modalTClientes.item.id, ids)}
        />
      </div>
    </div>
  );
}
