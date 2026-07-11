import React, { useEffect, useMemo, useRef, useState } from "react";
import * as XLSX from "xlsx";
import Sidebar from "../partials/Sidebar";
import Header from "../partials/Header";
import { useAuth } from "../utils/AuthContext";
import * as api from "../services/api";

import { FiEye, FiEdit2, FiTrash2 } from "react-icons/fi";
import { MoreVertical, DollarSign, Globe, MapPin, Shield } from "lucide-react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

// =========================
// UI classes (alineadas a Cotizaciones)
// =========================

const BTN_SEARCH =
  "btn bg-gray-900 text-gray-100 hover:bg-gray-800 dark:bg-gray-100 dark:text-gray-900";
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

function ShadcnSelect({ value, onValueChange, placeholder, items, className = "" }) {
  // Radix Select NO acepta value=""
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
  const n = num(v, 0);
  return n.toFixed(2);
}

function chipClass(active) {
  return [
    "inline-flex items-center justify-center rounded-full px-3 py-1 text-xs font-semibold border",
    active
      ? "bg-emerald-200/70 text-emerald-900 border-emerald-300 dark:bg-emerald-900/30 dark:text-emerald-200 dark:border-emerald-700/60"
      : "bg-slate-200/70 text-slate-900 border-slate-300 dark:bg-gray-700/40 dark:text-gray-200 dark:border-gray-600/60",
  ].join(" ");
}

// =========================
// Modals (base)
// =========================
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
      title={`Plan #${item?.id ?? ""} — Detalles`}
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

function PlanFormModal({ open, onClose, onSaved, initial, proveedores }) {
  const { token } = useAuth();
  const isEdit = Boolean(initial?.id);

  const [form, setForm] = useState({
    nombre: "",
    nombre_eng: "",
    proveedore_id: "",
    status: 1,
    mindias: 0,
    maxdias: 0,
    minedad: 0,
    maxedad: 0,
    incremento: 0,
    minincremento: "",
    maxincremento: 0,
    porcentajeincremento: 0,
    orden: 0,
    recomendado: 0,
    razonrecomendado: "",
    masinfo: "",
    nacional: "", // "" => null
  });

  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!open) return;
    setErr("");
    setBusy(false);

    const s = initial || {};
    setForm({
      nombre: s.nombre ?? "",
      nombre_eng: s.nombre_eng ?? "",
      proveedore_id: s.proveedore_id ?? "",
      status: s.status ?? 1,
      mindias: s.mindias ?? 0,
      maxdias: s.maxdias ?? 0,
      minedad: s.minedad ?? 0,
      maxedad: s.maxedad ?? 0,
      incremento: s.incremento ?? 0,
      minincremento: s.minincremento ?? "",
      maxincremento: s.maxincremento ?? 0,
      porcentajeincremento: s.porcentajeincremento ?? 0,
      orden: s.orden ?? 0,
      recomendado: s.recomendado ?? 0,
      razonrecomendado: s.razonrecomendado ?? "",
      masinfo: s.masinfo ?? "",
      nacional:
        s.nacional === null || s.nacional === undefined ? "" : s.nacional,
    });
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
        ...form,
        status: boolish(form.status),
        incremento: boolish(form.incremento),
        recomendado: boolish(form.recomendado),
        mindias: num(form.mindias, 0),
        maxdias: num(form.maxdias, 0),
        minedad: num(form.minedad, 0),
        maxedad: num(form.maxedad, 0),
        maxincremento: num(form.maxincremento, 0),
        porcentajeincremento: num(form.porcentajeincremento, 0),
        orden: num(form.orden, 0),
        proveedore_id:
          form.proveedore_id === "" ? null : num(form.proveedore_id, null),
        minincremento:
          form.minincremento === "" ? null : num(form.minincremento, null),
        nacional: form.nacional === "" ? null : num(form.nacional, null),
      };

      if (isEdit) {
        await api.updatePlanCrudAdmin(token, initial.id, payload);
      } else {
        await api.createPlanCrudAdmin(token, payload);
      }

      onSaved?.();
      onClose();
    } catch (e2) {
      setErr(e2?.message || "Error guardando plan");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ModalShell
      title={isEdit ? `Editar Plan #${initial?.id}` : "Registrar plan"}
      open={open}
      onClose={onClose}
      footer={
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            className={BTN_SECONDARY}
            onClick={onClose}
            disabled={busy}
          >
            Cancelar
          </button>
          <button
            type="submit"
            form="plan-form"
            className={BTN_PRIMARY}
            disabled={busy}
          >
            {busy ? "Guardando..." : "Guardar"}
          </button>
        </div>
      }
    >
      <form id="plan-form" onSubmit={submit} className="space-y-4">
        {err ? (
          <div className="rounded-xl border border-red-300/50 bg-red-500/10 text-red-200 px-4 py-2 text-sm">
            {err}
          </div>
        ) : null}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <div className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-2">
              Nombre
            </div>
            <Input className={INPUT_CLASS}
              value={form.nombre}
              onChange={(e) => setField("nombre", e.target.value)}
            />
          </div>

          <div>
            <div className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-2">
              Nombre (ENG)
            </div>
            <Input className={INPUT_CLASS}
              value={form.nombre_eng}
              onChange={(e) => setField("nombre_eng", e.target.value)}
            />
          </div>

          <div>
            <div className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-2">
              Proveedor
            </div>
            <Select
              value={String(form.proveedore_id ?? "")}
              onValueChange={(v) => setField("proveedore_id", v)}
            >
              <SelectTrigger className={MODAL_SELECT_TRIGGER}>
                <SelectValue placeholder="Selecciona proveedor" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__">Sin proveedor</SelectItem>
                {proveedores.map((p) => (
                  <SelectItem key={p.id} value={String(p.id)}>
                    {p.nombrecomercial}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-4 pt-6">
            <label className="flex items-center gap-2 text-sm text-gray-800 dark:text-gray-200">
              <Checkbox
                checked={Boolean(form.status)}
                onCheckedChange={(v) => setField("status", v ? 1 : 0)}
              />
              Activo
            </label>

            <label className="flex items-center gap-2 text-sm text-gray-800 dark:text-gray-200">
              <Checkbox
                checked={Boolean(form.recomendado)}
                onCheckedChange={(v) => setField("recomendado", v ? 1 : 0)}
              />
              Recomendado
            </label>

            <label className="flex items-center gap-2 text-sm text-gray-800 dark:text-gray-200">
              <Checkbox
                checked={Boolean(form.incremento)}
                onCheckedChange={(v) => setField("incremento", v ? 1 : 0)}
              />
              Incremento
            </label>
          </div>

          <div>
            <div className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-2">
              Nacional
            </div>
            <Select
              value={String(form.nacional)}
              onValueChange={(v) => setField("nacional", v)}
            >
              <SelectTrigger className={MODAL_SELECT_TRIGGER}>
                <SelectValue placeholder="Selecciona" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1">Nacional</SelectItem>
                <SelectItem value="0">Internacional</SelectItem>
              </SelectContent>
            </Select>
            <div className="text-xs text-gray-500 dark:text-gray-400 mt-2">
              Si queda vacío, se guarda como NULL (internacional).
            </div>
          </div>

          <div>
            <div className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-2">
              Rango de días
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Input className={INPUT_CLASS}
                type="number"
                value={form.mindias}
                onChange={(e) => setField("mindias", e.target.value)}
                placeholder="Min"
              />
              <Input className={INPUT_CLASS}
                type="number"
                value={form.maxdias}
                onChange={(e) => setField("maxdias", e.target.value)}
                placeholder="Max"
              />
            </div>
          </div>

          <div>
            <div className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-2">
              Rango de edad
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Input className={INPUT_CLASS}
                type="number"
                value={form.minedad}
                onChange={(e) => setField("minedad", e.target.value)}
                placeholder="Min"
              />
              <Input className={INPUT_CLASS}
                type="number"
                value={form.maxedad}
                onChange={(e) => setField("maxedad", e.target.value)}
                placeholder="Max"
              />
            </div>
          </div>

          <div>
            <div className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-2">
              Incremento (min / max / %)
            </div>
            <div className="grid grid-cols-3 gap-2">
              <Input className={INPUT_CLASS}
                type="number"
                value={form.minincremento}
                onChange={(e) => setField("minincremento", e.target.value)}
                placeholder="Min"
              />
              <Input className={INPUT_CLASS}
                type="number"
                value={form.maxincremento}
                onChange={(e) => setField("maxincremento", e.target.value)}
                placeholder="Max"
              />
              <Input className={INPUT_CLASS}
                type="number"
                value={form.porcentajeincremento}
                onChange={(e) =>
                  setField("porcentajeincremento", e.target.value)
                }
                placeholder="%"
              />
            </div>
          </div>

          <div>
            <div className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-2">
              Orden
            </div>
            <Input className={INPUT_CLASS}
              type="number"
              value={form.orden}
              onChange={(e) => setField("orden", e.target.value)}
            />
          </div>

          <div className="md:col-span-2">
            <div className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-2">
              Razón recomendado
            </div>
            <Input className={INPUT_CLASS}
              value={form.razonrecomendado}
              onChange={(e) => setField("razonrecomendado", e.target.value)}
            />
          </div>

          <div className="md:col-span-2">
            <div className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-2">
              Más info
            </div>
            <Input className={INPUT_CLASS}
              value={form.masinfo}
              onChange={(e) => setField("masinfo", e.target.value)}
            />
          </div>
        </div>
      </form>
    </ModalShell>
  );
}

function TarifasModal({ open, onClose, plan }) {
  const { token } = useAuth();
  const fileInputRef = useRef(null);

  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [rows, setRows] = useState([]); // {dia, tarifa, tarifaventa}
  const [importSummary, setImportSummary] = useState("");

  useEffect(() => {
    if (!open || !plan?.id) return;
    setErr("");
    setImportSummary("");
    setBusy(true);

    (async () => {
      try {
        const r = await api.getPlanTarifasAdmin(token, plan.id);
        const mind = Number(r.plan?.mindias ?? plan.mindias ?? 0);
        const maxd = Number(r.plan?.maxdias ?? plan.maxdias ?? 0);
        const from = Math.min(mind, maxd);
        const to = Math.max(mind, maxd);

        const byDia = new Map();
        (r.tarifas || []).forEach((t) => {
          byDia.set(Number(t.dia), {
            dia: Number(t.dia),
            tarifa: fmtMoney(t.tarifa),
            tarifaventa: fmtMoney(t.tarifaventa),
          });
        });

        const list = [];
        for (let d = from; d <= to; d++) {
          const it = byDia.get(d) || { dia: d, tarifa: "", tarifaventa: "" };
          list.push(it);
        }
        setRows(list);
      } catch (e2) {
        setErr(e2?.message || "Error cargando tarifas");
        setRows([]);
      } finally {
        setBusy(false);
      }
    })();
  }, [open, plan?.id, token, plan?.mindias, plan?.maxdias]);

  function setCell(idx, key, value) {
    setRows((prev) => {
      const next = [...prev];
      next[idx] = { ...next[idx], [key]: value };
      return next;
    });
  }

  function normalizeHeader(value) {
    return String(value ?? "")
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/\s+/g, "")
      .replace(/[^a-z0-9_]/g, "");
  }

  function parseMoneyLike(value) {
    if (value === null || value === undefined || value === "") return "";
    const raw = String(value).trim();

    if (!raw) return "";

    // limpia símbolos y espacios
    let cleaned = raw.replace(/[^\d,.-]/g, "");

    // si trae coma y punto, asumimos punto como miles y coma decimal: 1.234,56
    if (cleaned.includes(",") && cleaned.includes(".")) {
      cleaned = cleaned.replace(/\./g, "").replace(",", ".");
    } else if (cleaned.includes(",")) {
      cleaned = cleaned.replace(",", ".");
    }

    const n = Number(cleaned);
    return Number.isFinite(n) ? n.toFixed(2) : "";
  }

  function buildTemplate() {
    const data = rows.map((r) => ({
      dia: r.dia,
      tarifa: r.tarifa || "",
      tarifaventa: r.tarifaventa || "",
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Tarifas");
    XLSX.writeFile(wb, `plantilla_tarifas_plan_${plan?.id || "plan"}.xlsx`);
  }

  async function handleExcelImport(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    setErr("");
    setImportSummary("");

    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: "array" });
      const sheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[sheetName];

      const json = XLSX.utils.sheet_to_json(sheet, {
        defval: "",
        raw: false,
      });

      if (!json.length) {
        throw new Error("El Excel está vacío.");
      }

      const normalizedRows = json.map((item) => {
        const obj = {};
        Object.keys(item).forEach((key) => {
          obj[normalizeHeader(key)] = item[key];
        });
        return obj;
      });

      const importedMap = new Map();

      for (const item of normalizedRows) {
        const diaRaw = item.dia ?? item.days ?? item.day;
        const tarifaRaw =
          item.tarifa ??
          item.tarifaproveedor ??
          item.proveedor ??
          item.costoproveedor;
        const tarifaVentaRaw =
          item.tarifaventa ??
          item.venta ??
          item.pvp ??
          item.precioventa;

        const dia = Number(String(diaRaw).trim());

        if (!Number.isFinite(dia) || dia <= 0) continue;

        importedMap.set(dia, {
          dia,
          tarifa: parseMoneyLike(tarifaRaw),
          tarifaventa: parseMoneyLike(tarifaVentaRaw),
        });
      }

      if (!importedMap.size) {
        throw new Error(
          "No se encontraron filas válidas. El Excel debe tener columnas como: dia, tarifa y tarifaventa."
        );
      }

      setRows((prev) =>
        prev.map((row) => {
          const imported = importedMap.get(Number(row.dia));
          return imported
            ? {
                ...row,
                tarifa: imported.tarifa,
                tarifaventa: imported.tarifaventa,
              }
            : row;
        })
      );

      setImportSummary(
        `Excel cargado correctamente. Se actualizaron ${importedMap.size} día(s).`
      );
    } catch (error) {
      setErr(error?.message || "Error leyendo el Excel.");
    } finally {
      e.target.value = "";
    }
  }

  async function save() {
    setErr("");
    setImportSummary("");
    setBusy(true);
    try {
      const payload = rows.map((r) => ({
        dia: Number(r.dia),
        tarifa: num(r.tarifa, 0),
        tarifaventa: num(r.tarifaventa, 0),
      }));

      await api.savePlanTarifasAdmin(token, plan.id, payload);
      onClose();
    } catch (e2) {
      setErr(e2?.message || "Error guardando tarifas");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ModalShell
      title={`Tarifas — Plan #${plan?.id}`}
      open={open}
      onClose={onClose}
      footer={
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            className={BTN_SECONDARY}
            onClick={onClose}
            disabled={busy}
          >
            Cerrar
          </button>
          <button
            type="button"
            className={BTN_PRIMARY}
            onClick={save}
            disabled={busy}
          >
            {busy ? "Guardando..." : "Guardar tarifas"}
          </button>
        </div>
      }
    >
      {err ? (
        <div className="rounded-xl border border-red-300/50 bg-red-500/10 text-red-200 px-4 py-2 text-sm mb-4">
          {err}
        </div>
      ) : null}

      {importSummary ? (
        <div className="rounded-xl border border-emerald-300/50 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 px-4 py-2 text-sm mb-4">
          {importSummary}
        </div>
      ) : null}

      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-4">
        <div className="text-sm text-gray-600 dark:text-gray-300">
          Puedes seguir cargando manualmente o importar un Excel.
        </div>

        <div className="flex flex-wrap gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            className="hidden"
            onChange={handleExcelImport}
          />

          <button
            type="button"
            className={BTN_PRIMARY}
            onClick={() => fileInputRef.current?.click()}
            disabled={busy}
          >
            Importar Excel
          </button>

          <button
            type="button"
            className={BTN_PRIMARY}
            onClick={buildTemplate}
            disabled={busy || !rows.length}
          >
            Descargar plantilla
          </button>
        </div>
      </div>



      {busy ? (
        <div className="text-gray-600 dark:text-gray-300">Cargando...</div>
      ) : (
        <div className="rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
          <div className="grid grid-cols-12 bg-gray-50 dark:bg-gray-900/30 text-xs font-semibold text-gray-700 dark:text-gray-200">
            <div className="col-span-2 px-3 py-2">Día</div>
            <div className="col-span-5 px-3 py-2">Tarifa (Proveedor)</div>
            <div className="col-span-5 px-3 py-2">Tarifa Venta</div>
          </div>

          <div className="max-h-[55vh] overflow-auto divide-y divide-gray-200 dark:divide-gray-700">
            {rows.map((r, idx) => (
              <div key={r.dia} className="grid grid-cols-12 items-center">
                <div className="col-span-2 px-3 py-2 text-sm text-gray-800 dark:text-gray-100">
                  {r.dia}
                </div>
                <div className="col-span-5 px-3 py-2">
                  <Input
                    className={INPUT_CLASS}
                    inputMode="decimal"
                    value={r.tarifa}
                    onChange={(e) => setCell(idx, "tarifa", e.target.value)}
                    placeholder="0.00"
                  />
                </div>
                <div className="col-span-5 px-3 py-2">
                  <Input
                    className={INPUT_CLASS}
                    inputMode="decimal"
                    value={r.tarifaventa}
                    onChange={(e) => setCell(idx, "tarifaventa", e.target.value)}
                    placeholder="0.00"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </ModalShell>
  );
}

function BulkAssignModal({
  title,
  open,
  onClose,
  items,
  getKey,
  getLabel,
  initialSelected,
  onSave,
  extraRenderRow,
  enableSelectAll = true,
}) {
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState(new Set());
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!open) return;
    setQ("");
    setErr("");
    setBusy(false);
    setSelected(new Set(initialSelected || []));
  }, [open, initialSelected]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return items;
    return items.filter((it) => getLabel(it).toLowerCase().includes(term));
  }, [items, q, getLabel]);

  const allFilteredSelected = useMemo(() => {
    if (!filtered.length) return false;
    return filtered.every((it) => selected.has(getKey(it)));
  }, [filtered, selected, getKey]);

  function toggle(id, v) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (v) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  function toggleAllFiltered(v) {
    setSelected((prev) => {
      const next = new Set(prev);
      for (const it of filtered) {
        const id = getKey(it);
        if (v) next.add(id);
        else next.delete(id);
      }
      return next;
    });
  }

  async function save() {
    setErr("");
    setBusy(true);
    try {
      await onSave(Array.from(selected));
      onClose();
    } catch (e2) {
      setErr(e2?.message || "Error guardando");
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
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            className={BTN_SECONDARY}
            onClick={onClose}
            disabled={busy}
          >
            Cerrar
          </button>
          <button
            type="button"
            className={BTN_PRIMARY}
            onClick={save}
            disabled={busy}
          >
            {busy ? "Guardando..." : "Guardar cambios"}
          </button>
        </div>
      }
    >
      {err ? (
        <div className="rounded-xl border border-red-300/50 bg-red-500/10 text-red-200 px-4 py-2 text-sm mb-4">
          {err}
        </div>
      ) : null}

      <div className="flex flex-col md:flex-row gap-3 md:items-center md:justify-between mb-4">
        <div className="w-full md:max-w-md">
          <Input className={INPUT_CLASS}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar..."
          />
        </div>

        {enableSelectAll ? (
          <label className="flex items-center gap-2 text-sm text-gray-800 dark:text-gray-200">
            <Checkbox
              checked={allFilteredSelected}
              onCheckedChange={(v) => toggleAllFiltered(Boolean(v))}
            />
            Seleccionar todos (filtrados)
          </label>
        ) : null}
      </div>

      <div className="rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
        <div className="grid grid-cols-12 bg-gray-50 dark:bg-gray-900/30 text-xs font-semibold text-gray-700 dark:text-gray-200">
          <div className="col-span-2 px-3 py-2">ID</div>
          <div className="col-span-8 px-3 py-2">Nombre</div>
          <div className="col-span-2 px-3 py-2 text-right">Asignar</div>
        </div>

        <div className="max-h-[60vh] overflow-auto divide-y divide-gray-200 dark:divide-gray-700">
          {filtered.map((it) => {
            const id = getKey(it);
            const checked = selected.has(id);
            return (
              <div key={id} className="grid grid-cols-12 items-center">
                <div className="col-span-2 px-3 py-2 text-sm text-gray-800 dark:text-gray-100">
                  {id}
                </div>
                <div className="col-span-8 px-3 py-2">
                  <div className="text-sm text-gray-900 dark:text-gray-100">
                    {getLabel(it)}
                  </div>
                  {extraRenderRow
                    ? extraRenderRow(it, checked, (val) => toggle(id, val))
                    : null}
                </div>
                <div className="col-span-2 px-3 py-2 flex justify-end">
                  <Checkbox
                    checked={checked}
                    onCheckedChange={(v) => toggle(id, Boolean(v))}
                  />
                </div>
              </div>
            );
          })}
          {!filtered.length ? (
            <div className="px-3 py-4 text-sm text-gray-600 dark:text-gray-300">
              Sin resultados.
            </div>
          ) : null}
        </div>
      </div>
    </ModalShell>
  );
}

function CoberturasModal({ open, onClose, plan, coberturasCatalogo }) {
  const { token } = useAuth();
  const [assigned, setAssigned] = useState([]); // [{cobertura_id, alcance}]
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!open || !plan?.id) return;
    setBusy(true);
    setErr("");
    (async () => {
      try {
        const r = await api.getPlanCoberturasAdmin(token, plan.id);
        const map = (r.coberturas || []).map((x) => ({
          cobertura_id: Number(x.cobertura_id),
          alcance: x.alcance || "",
        }));
        setAssigned(map);
      } catch (e2) {
        setErr(e2?.message || "Error cargando coberturas del plan");
        setAssigned([]);
      } finally {
        setBusy(false);
      }
    })();
  }, [open, plan?.id]);

  const assignedMap = useMemo(() => {
    const m = new Map();
    for (const a of assigned)
      m.set(Number(a.cobertura_id), String(a.alcance || ""));
    return m;
  }, [assigned]);

  function setChecked(id, v) {
    setAssigned((prev) => {
      const next = [...prev];
      const idx = next.findIndex((x) => Number(x.cobertura_id) === Number(id));
      if (v) {
        if (idx === -1) next.push({ cobertura_id: Number(id), alcance: "" });
      } else {
        if (idx !== -1) next.splice(idx, 1);
      }
      return next;
    });
  }

  function setAlcance(id, alcance) {
    setAssigned((prev) => {
      const next = [...prev];
      const idx = next.findIndex((x) => Number(x.cobertura_id) === Number(id));
      if (idx === -1) return next;
      next[idx] = { ...next[idx], alcance };
      return next;
    });
  }

  async function save() {
    setBusy(true);
    setErr("");
    try {
      const payload = assigned
        .map((x) => ({
          cobertura_id: Number(x.cobertura_id),
          alcance: String(x.alcance || "").trim(),
        }))
        .filter((x) => x.cobertura_id > 0 && x.alcance);
      await api.savePlanCoberturasAdmin(token, plan.id, payload);
      onClose();
    } catch (e2) {
      setErr(e2?.message || "Error guardando coberturas");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ModalShell
      title={`Coberturas — Plan #${plan?.id}`}
      open={open}
      onClose={onClose}
      footer={
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            className={BTN_SECONDARY}
            onClick={onClose}
            disabled={busy}
          >
            Cerrar
          </button>
          <button
            type="button"
            className={BTN_PRIMARY}
            onClick={save}
            disabled={busy}
          >
            {busy ? "Guardando..." : "Guardar coberturas"}
          </button>
        </div>
      }
    >
      {err ? (
        <div className="rounded-xl border border-red-300/50 bg-red-500/10 text-red-200 px-4 py-2 text-sm mb-4">
          {err}
        </div>
      ) : null}

      {busy ? (
        <div className="text-gray-600 dark:text-gray-300">Cargando...</div>
      ) : (
        <BulkAssignModal
          title="Seleccionar coberturas"
          open={true}
          onClose={() => {}}
          items={coberturasCatalogo}
          getKey={(c) => Number(c.id)}
          getLabel={(c) => `${c.nombre}`}
          initialSelected={assigned.map((x) => Number(x.cobertura_id))}
          onSave={async () => {}}
          enableSelectAll={true}
          extraRenderRow={(it, checked) => (
            <div className="mt-2">
              <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                Alcance (se guarda en alcance y alcance_eng)
              </div>
              <Input className={INPUT_CLASS}
                disabled={!checked}
                value={assignedMap.get(Number(it.id)) || ""}
                onChange={(e) => setAlcance(Number(it.id), e.target.value)}
                placeholder="Ej: USD 50,000 por evento"
              />
            </div>
          )}
        />
      )}

      {/* Override BulkAssign footer */}
      {open ? (
        <div className="-mt-4 pt-4 flex justify-end gap-2">
          <button
            type="button"
            className={BTN_SECONDARY}
            onClick={onClose}
            disabled={busy}
          >
            Cancelar
          </button>
          <button
            type="button"
            className={BTN_PRIMARY}
            onClick={save}
            disabled={busy}
          >
            {busy ? "Guardando..." : "Guardar"}
          </button>
        </div>
      ) : null}
    </ModalShell>
  );
}

// =========================
// Page
// =========================

const MODAL_SELECT_TRIGGER =
  "w-full h-10 rounded-lg bg-transparent border border-gray-300 dark:border-gray-700 " +
  "text-gray-900 dark:text-gray-100 " +
  "focus:outline-none focus:ring-2 focus:ring-[color:var(--color-accent-2)]";
const BTN_PRIMARY = "btn bg-accent-cos hover:bg-accent-2 text-white cursor-pointer";
const BTN_SECONDARY = "btn border border-gray-300 dark:border-gray-700 bg-transparent cursor-pointer";
const BTN_DANGER = "btn bg-red-600 hover:bg-red-700 text-white dark:bg-red-600 dark:hover:bg-red-700";

export default function Planes() {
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
  const [proveedorId, setProveedorId] = useState("__all__");
  const [recomendado, setRecomendado] = useState("__all__");
  const [incremento, setIncremento] = useState("__all__");
  const [nacional, setNacional] = useState("__all__");

  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const [proveedores, setProveedores] = useState([]);

  const [modalDetails, setModalDetails] = useState({ open: false, item: null });
  const [modalForm, setModalForm] = useState({ open: false, item: null });

  const [modalTarifas, setModalTarifas] = useState({ open: false, plan: null });

  const [paisesCatalogo, setPaisesCatalogo] = useState([]);
  const [destinosCatalogo, setDestinosCatalogo] = useState([]);
  const [coberturasCatalogo, setCoberturasCatalogo] = useState([]);

  const [modalPaises, setModalPaises] = useState({
    open: false,
    plan: null,
    selected: [],
  });
  const [modalDestinos, setModalDestinos] = useState({
    open: false,
    plan: null,
    selected: [],
  });
  const [modalCoberturas, setModalCoberturas] = useState({
    open: false,
    plan: null,
  });

  async function loadCatalogos() {
    try {
      const prov = await api.listProveedoresAdmin(token);
      setProveedores(prov.proveedores || []);

      const pd = await api.getPaisesDestinos(token);
      setPaisesCatalogo(pd.paises || []);
      setDestinosCatalogo(pd.destinos || []);

      const cob = await api.listCoberturasAdmin(token);
      setCoberturasCatalogo(cob.coberturas || []);
    } catch (e2) {
      // silencioso
      console.error(e2);
    }
  }

  async function loadPlanes(page = meta.page) {
    setLoading(true);
    setErr("");
    try {
      const r = await api.listPlanesCrudAdmin(token, {
        q,
        status: status === "__all__" ? "" : status,
        proveedor_id: proveedorId === "__all__" ? "" : proveedorId,
        recomendado: recomendado === "__all__" ? "" : recomendado,
        incremento: incremento === "__all__" ? "" : incremento,
        nacional: nacional === "__all__" ? "" : nacional,
        page,
        per_page: 15,
        order: meta.order || "desc",
      });
      setItems(r.planes || []);
      setMeta({
        page: r.page || page,
        per_page: r.per_page || 15,
        total: r.total || 0,
        total_pages: r.total_pages || 1,
        order: r.order || meta.order || "desc",
      });
    } catch (e2) {
      setErr(e2?.message || "Error cargando planes");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCatalogos();
    loadPlanes(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function applyFilters() {
    loadPlanes(1);
  }

  function clearFilters() {
    setQ("");
    setStatus("__all__");
    setProveedorId("__all__");
    setRecomendado("__all__");
    setIncremento("__all__");
    setNacional("__all__");
    setTimeout(() => loadPlanes(1), 0);
  }

  function openDetails(it) {
    setModalDetails({ open: true, item: it });
  }

  function openEdit(it) {
    setModalForm({ open: true, item: it });
  }

  function openCreate() {
    setModalForm({ open: true, item: null });
  }

  async function remove(it) {
    if (!it?.id) return;
    if (!confirm(`¿Eliminar plan #${it.id}?`)) return;
    try {
      await api.deletePlanCrudAdmin(token, it.id);
      loadPlanes(meta.page);
    } catch (e2) {
      alert(e2?.message || "Error eliminando plan");
    }
  }

  async function openPaises(it) {
    const r = await api.getPlanPaisesAdmin(token, it.id);
    setModalPaises({ open: true, plan: it, selected: r.paise_ids || [] });
  }

  async function openDestinos(it) {
    const r = await api.getPlanDestinosAdmin(token, it.id);
    setModalDestinos({ open: true, plan: it, selected: r.destino_ids || [] });
  }

  async function openCoberturas(it) {
    setModalCoberturas({ open: true, plan: it });
  }

  const statusFilterItems = [
    { value: "__all__", label: "Todos (status)" },
    { value: "1", label: "Activos" },
    { value: "0", label: "Inactivos" },
  ];

  const proveedorItems = [
    { value: "__all__", label: "Todos (proveedor)" },
    ...(proveedores || []).map((p) => ({
      value: String(p.id),
      label: p.nombrecomercial || p.razonsocial || `Proveedor #`,
    })),
  ];

  const recomendadoItems = [
    { value: "__all__", label: "Todos (recomendado)" },
    { value: "1", label: "Recomendados" },
    { value: "0", label: "No recomendados" },
  ];

  const incrementoItems = [
    { value: "__all__", label: "Todos (incremento)" },
    { value: "1", label: "Con incremento" },
    { value: "0", label: "Sin incremento" },
  ];

  const ambitoItems = [
    { value: "__all__", label: "Todos (ámbito)" },
    { value: "1", label: "Nacional" },
    { value: "0", label: "Internacional" },
  ];

  const actionBtn =
    "relative group inline-flex items-center justify-center h-9 w-9 rounded-lg border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700/30 transition";

  const primaryActionBtn =
    "relative group inline-flex items-center justify-center h-9 w-9 rounded-lg border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700/30 transition";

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
                  Planes
                </h1>
              </div>

              <button className={BTN_PRIMARY} onClick={openCreate}>Registrar plan</button>
            </div>

            {/* Filters */}
            <div className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4 mb-6">
              <div className="grid grid-cols-1 md:grid-cols-6 gap-3">
                <div className="md:col-span-2">
                  <Input
                    className={INPUT_CLASS}
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder="Buscar por nombre / proveedor / id"
                  />
                </div>

                <ShadcnSelect
                  value={status}
                  onValueChange={setStatus}
                  placeholder="Status"
                  items={statusFilterItems}
                  className="h-[42px]"
                />

                <ShadcnSelect
                  value={proveedorId}
                  onValueChange={setProveedorId}
                  placeholder="Proveedor"
                  items={proveedorItems}
                  className="h-[42px]"
                />

                <ShadcnSelect
                  value={recomendado}
                  onValueChange={setRecomendado}
                  placeholder="Recomendado"
                  items={recomendadoItems}
                  className="h-[42px]"
                />

                <ShadcnSelect
                  value={incremento}
                  onValueChange={setIncremento}
                  placeholder="Incremento"
                  items={incrementoItems}
                  className="h-[42px]"
                />

                <div className="md:col-span-2">
                  <ShadcnSelect
                    value={nacional}
                    onValueChange={setNacional}
                    placeholder="Ámbito"
                    items={ambitoItems}
                    className="h-[42px]"
                  />
                </div>

                <div className="md:col-span-4 flex gap-2 justify-end items-center">
                  <button className={BTN_SECONDARY} onClick={clearFilters}>
                    Limpiar
                  </button>
                  <button className={BTN_PRIMARY} onClick={applyFilters}>
                    Filtrar
                  </button>
                </div>
              </div>
            </div>

            {/* Table */}
            <div className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 overflow-hidden">
              <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
                <div className="text-sm text-gray-600 dark:text-gray-300">
                  {meta.total} registros
                </div>

                <div className="text-sm text-gray-600 dark:text-gray-300">
                  Página {meta.page} / {meta.total_pages}
                </div>
              </div>

              {err ? (
                <div className="px-4 py-3 text-sm text-red-200 bg-red-500/10 border-b border-red-300/30">
                  {err}
                </div>
              ) : null}

              <div className="overflow-x-auto">
                <table className="min-w-full">
                  <thead className="text-xs font-semibold uppercase text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-900/30">
                    <tr>
                      <th className="px-4 py-3 text-left">ID</th>
                      <th className="px-4 py-3 text-left">Nombre</th>
                      <th className="px-4 py-3 text-left">Proveedor</th>
                      <th className="px-4 py-3 text-left">Rango días</th>
                      <th className="px-4 py-3 text-left">Flags</th>
                      <th className="px-4 py-3 text-right">Acciones</th>
                    </tr>
                  </thead>

                  <tbody className="text-sm divide-y divide-gray-200 dark:divide-gray-700">
                    {loading ? (
                      <tr>
                        <td
                          colSpan="6"
                          className="px-4 py-6 text-center text-gray-600 dark:text-gray-300"
                        >
                          Cargando...
                        </td>
                      </tr>
                    ) : items.length ? (
                      items.map((it) => (
                        <tr key={it.id}>
                          <td className="px-4 py-3 text-gray-700 dark:text-gray-200">
                            {it.id}
                          </td>
                          <td className="px-4 py-3 text-gray-700 dark:text-gray-200">
                            <div className="font-semibold">{it.nombre}</div>
                            <div className="text-xs text-gray-500 dark:text-gray-400">
                              {it.nombre_eng}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-gray-700 dark:text-gray-200">
                            {it.proveedor_nombre || "-"}
                          </td>
                          <td className="px-4 py-3 text-gray-700 dark:text-gray-200">
                            {it.mindias} - {it.maxdias}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap gap-2">
                              <span
                                className={chipClass(Boolean(it.recomendado))}
                              >
                                {it.recomendado ? "Rec" : "No rec"}
                              </span>
                              <span
                                className={chipClass(Boolean(it.incremento))}
                              >
                                {it.incremento ? "Inc" : "No inc"}
                              </span>
                              <span
                                className={chipClass(
                                  !(Number(it.nacional) === 1),
                                )}
                              >
                                {Number(it.nacional) === 1 ? "Nac" : "Int"}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center justify-end gap-2">
                              {/* 4 acciones principales */}
                              <button
                                type="button"
                                title="Tarifas"
                                className={primaryActionBtn}
                                onClick={() =>
                                  setModalTarifas({ open: true, plan: it })
                                }
                              >
                                <DollarSign size={18} />
                              </button>

                              <button
                                type="button"
                                title="Países"
                                className={primaryActionBtn}
                                onClick={() => openPaises(it)}
                              >
                                <Globe size={18} />
                              </button>

                              <button
                                type="button"
                                title="Destinos"
                                className={primaryActionBtn}
                                onClick={() => openDestinos(it)}
                              >
                                <MapPin size={18} />
                              </button>

                              <button
                                type="button"
                                title="Coberturas"
                                className={primaryActionBtn}
                                onClick={() => openCoberturas(it)}
                              >
                                <Shield size={18} />
                              </button>

                              {/* 3 puntos: ver/editar/eliminar */}
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <button
                                    type="button"
                                    className={actionBtn}
                                    title="Más"
                                  >
                                    <MoreVertical size={18} />
                                  </button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent
                                  align="end"
                                  className="w-44"
                                >
                                  <DropdownMenuItem
                                    onClick={() => openDetails(it)}
                                  >
                                    <FiEye className="mr-2" /> Ver
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    onClick={() => openEdit(it)}
                                  >
                                    <FiEdit2 className="mr-2" /> Editar
                                  </DropdownMenuItem>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem
                                    onClick={() => remove(it)}
                                    className="text-red-500 focus:text-red-500"
                                  >
                                    <FiTrash2 className="mr-2" /> Eliminar
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td
                          colSpan="6"
                          className="px-4 py-6 text-center text-gray-600 dark:text-gray-300"
                        >
                          Sin registros
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <div className="px-4 py-4 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between">
                <div className="text-sm text-gray-600 dark:text-gray-300">
                  Mostrando {items.length} de {meta.total}
                </div>

                <div className="flex items-center gap-2">
                  <button className={BTN_SECONDARY} onClick={() => loadPlanes(Math.max(1, meta.page - 1))} disabled={meta.page <= 1 || loading}>Anterior</button>
                  <button className={BTN_SECONDARY} onClick={() => loadPlanes(Math.min(meta.total_pages, meta.page + 1))} disabled={meta.page >= meta.total_pages || loading}>Siguiente</button>
                </div>
              </div>
            </div>
          </div>
        </main>

        {/* Modals */}
        <DetailsModal
          open={modalDetails.open}
          onClose={() => setModalDetails({ open: false, item: null })}
          item={modalDetails.item}
        />

        <PlanFormModal
          open={modalForm.open}
          onClose={() => setModalForm({ open: false, item: null })}
          onSaved={() => loadPlanes(meta.page)}
          initial={modalForm.item}
          proveedores={proveedores}
        />

        <TarifasModal
          open={modalTarifas.open}
          onClose={() => setModalTarifas({ open: false, plan: null })}
          plan={modalTarifas.plan}
        />

        {/* Países */}
        <BulkAssignModal
          title={`Países — Plan #${modalPaises.plan?.id ?? ""}`}
          open={modalPaises.open}
          onClose={() =>
            setModalPaises({ open: false, plan: null, selected: [] })
          }
          items={paisesCatalogo}
          getKey={(p) => Number(p.id)}
          getLabel={(p) => p.nombre}
          initialSelected={modalPaises.selected}
          onSave={(ids) =>
            api.savePlanPaisesAdmin(token, modalPaises.plan.id, ids)
          }
        />

        {/* Destinos */}
        <BulkAssignModal
          title={`Destinos — Plan #${modalDestinos.plan?.id ?? ""}`}
          open={modalDestinos.open}
          onClose={() =>
            setModalDestinos({ open: false, plan: null, selected: [] })
          }
          items={destinosCatalogo}
          getKey={(d) => Number(d.id)}
          getLabel={(d) => d.nombre}
          initialSelected={modalDestinos.selected}
          onSave={(ids) =>
            api.savePlanDestinosAdmin(token, modalDestinos.plan.id, ids)
          }
        />

        {/* Coberturas */}
        {modalCoberturas.open ? (
          <ModalShell
            title={`Coberturas — Plan #${modalCoberturas.plan?.id ?? ""}`}
            open={modalCoberturas.open}
            onClose={() => setModalCoberturas({ open: false, plan: null })}
          >
            <CoberturasInner
              plan={modalCoberturas.plan}
              catalogo={coberturasCatalogo}
              onClose={() => setModalCoberturas({ open: false, plan: null })}
            />
          </ModalShell>
        ) : null}
      </div>
    </div>
  );
}

function CoberturasInner({ plan, catalogo, onClose }) {
  const { token } = useAuth();
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState(new Set());
  const [alcances, setAlcances] = useState({}); // id -> alcance
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!plan?.id) return;
    setBusy(true);
    setErr("");
    (async () => {
      try {
        const r = await api.getPlanCoberturasAdmin(token, plan.id);
        const set = new Set();
        const a = {};
        (r.coberturas || []).forEach((x) => {
          const id = Number(x.cobertura_id);
          set.add(id);
          a[id] = x.alcance || "";
        });
        setSelected(set);
        setAlcances(a);
      } catch (e2) {
        setErr(e2?.message || "Error cargando coberturas");
      } finally {
        setBusy(false);
      }
    })();
  }, [plan?.id]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return catalogo;
    return catalogo.filter((c) =>
      String(c.nombre || "")
        .toLowerCase()
        .includes(term),
    );
  }, [catalogo, q]);

  const allFilteredSelected = useMemo(() => {
    if (!filtered.length) return false;
    return filtered.every((c) => selected.has(Number(c.id)));
  }, [filtered, selected]);

  function toggle(id, v) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (v) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  function toggleAllFiltered(v) {
    setSelected((prev) => {
      const next = new Set(prev);
      for (const c of filtered) {
        const id = Number(c.id);
        if (v) next.add(id);
        else next.delete(id);
      }
      return next;
    });
  }

  async function save() {
    setBusy(true);
    setErr("");
    try {
      const payload = Array.from(selected)
        .map((id) => ({
          cobertura_id: id,
          alcance: String(alcances[id] || "").trim(),
        }))
        .filter((x) => x.alcance);
      await api.savePlanCoberturasAdmin(token, plan.id, payload);
      onClose();
    } catch (e2) {
      setErr(e2?.message || "Error guardando coberturas");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      {err ? (
        <div className="rounded-xl border border-red-300/50 bg-red-500/10 text-red-200 px-4 py-2 text-sm mb-4">
          {err}
        </div>
      ) : null}

      <div className="flex flex-col md:flex-row gap-3 md:items-center md:justify-between mb-4">
        <div className="w-full md:max-w-md">
          <Input className={INPUT_CLASS}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar coberturas..."
          />
        </div>

        <label className="flex items-center gap-2 text-sm text-gray-800 dark:text-gray-200">
          <Checkbox
            checked={allFilteredSelected}
            onCheckedChange={(v) => toggleAllFiltered(Boolean(v))}
          />
          Seleccionar todos (filtrados)
        </label>
      </div>

      {busy ? (
        <div className="text-gray-600 dark:text-gray-300">Cargando...</div>
      ) : (
        <div className="rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
          <div className="grid grid-cols-12 bg-gray-50 dark:bg-gray-900/30 text-xs font-semibold text-gray-700 dark:text-gray-200">
            <div className="col-span-2 px-3 py-2">ID</div>
            <div className="col-span-6 px-3 py-2">Nombre</div>
            <div className="col-span-3 px-3 py-2">Alcance</div>
            <div className="col-span-1 px-3 py-2 text-right">✓</div>
          </div>

          <div className="max-h-[60vh] overflow-auto divide-y divide-gray-200 dark:divide-gray-700">
            {filtered.map((c) => {
              const id = Number(c.id);
              const checked = selected.has(id);
              return (
                <div key={id} className="grid grid-cols-12 items-center">
                  <div className="col-span-2 px-3 py-2 text-sm text-gray-800 dark:text-gray-100">
                    {id}
                  </div>
                  <div className="col-span-6 px-3 py-2 text-sm text-gray-900 dark:text-gray-100">
                    {c.nombre}
                  </div>
                  <div className="col-span-3 px-3 py-2">
                    <Input className={INPUT_CLASS}
                      disabled={!checked}
                      value={alcances[id] || ""}
                      onChange={(e) =>
                        setAlcances((p) => ({ ...p, [id]: e.target.value }))
                      }
                      placeholder="Alcance"
                    />
                  </div>
                  <div className="col-span-1 px-3 py-2 flex justify-end">
                    <Checkbox
                      checked={checked}
                      onCheckedChange={(v) => toggle(id, Boolean(v))}
                    />
                  </div>
                </div>
              );
            })}
            {!filtered.length ? (
              <div className="px-3 py-4 text-sm text-gray-600 dark:text-gray-300">
                Sin resultados.
              </div>
            ) : null}
          </div>
        </div>
      )}

      <div className="mt-4 flex items-center justify-end gap-2">
        <button
          type="button"
          className={BTN_SECONDARY}
          onClick={onClose}
          disabled={busy}
        >
          Cancelar
        </button>
        <button
          type="button"
          className={BTN_PRIMARY}
          onClick={save}
          disabled={busy}
        >
          {busy ? "Guardando..." : "Guardar"}
        </button>
      </div>
    </div>
  );
}
