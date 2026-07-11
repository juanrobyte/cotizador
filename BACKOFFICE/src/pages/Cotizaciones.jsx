import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Sidebar from "../partials/Sidebar";
import Header from "../partials/Header";
import { useAuth } from "../utils/AuthContext";
import * as api from "../services/api";
import { FiEye, FiEdit2, FiTrash2 } from "react-icons/fi";
import { formatCotizacionStatus, getStepPath, statusBadgeClass } from "../utils/statusLabels";
import { ChevronsUpDown, Check } from "lucide-react";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";

// shadcn
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { CalendarDOB } from "@/components/ui/calendarDOB";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

// deps usadas por shadcn date picker
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { Calendar as CalendarIcon } from "lucide-react";

// =========================
// Helpers
// =========================

function toISO(date) {
  if (!date) return "";
  // Asegura fecha local (sin timezone shift)
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function fromISO(value) {
  if (!value) return undefined;
  // ⚠️ NO usar new Date("YYYY-MM-DD") -> eso es UTC y da "día anterior"
  const [y, m, d] = String(value).slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return undefined;
  return new Date(y, m - 1, d); // ✅ local midnight
}

function num(v, def = 0) {
  const n = Number(String(v ?? "").replace(",", "."));
  return Number.isFinite(n) ? n : def;
}

/** dd/mm/aaaa */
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

// =========================
// UI Components
// =========================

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

function SearchableSelect({
  value,
  onValueChange,
  placeholder = "Seleccione...",
  searchPlaceholder = "Buscar...",
  items,
  className = "",
}) {
  const [open, setOpen] = useState(false);
  const selected = items.find((i) => String(i.value) === String(value));

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className={[
            "w-full justify-between rounded-lg",
            "bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700",
            "text-gray-900 dark:text-gray-100",
            className,
          ].join(" ")}
        >
          <span className="truncate">
            {selected ? selected.label : placeholder}
          </span>
          <ChevronsUpDown className="h-4 w-4 opacity-60" />
        </Button>
      </PopoverTrigger>

      <PopoverContent
        className="z-[9999] w-[--radix-popover-trigger-width] p-0"
        align="start"
      >
        <Command>
          <CommandInput placeholder={searchPlaceholder} />
          <CommandList className="max-h-72 overflow-auto">
            <CommandEmpty>No hay resultados.</CommandEmpty>
            <CommandGroup>
              {items.map((it) => (
                <CommandItem
                  key={it.value}
                  value={it.label}
                  onSelect={() => {
                    onValueChange?.(String(it.value));
                    setOpen(false);
                  }}
                >
                  <Check
                    className={[
                      "mr-2 h-4 w-4",
                      String(value) === String(it.value)
                        ? "opacity-100"
                        : "opacity-0",
                    ].join(" ")}
                  />
                  {it.label}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

function ShadcnDOBPicker({
  value, // "YYYY-MM-DD"
  onChange, // (iso) => void
  placeholder = "Select date",
  className = "",
  fromYear = 1900,
  toYear = new Date().getFullYear(),
}) {
  const [open, setOpen] = useState(false);
  const selected = useMemo(() => fromISO(value), [value]);

  const label = selected
    ? format(selected, "PPP", { locale: es })
    : placeholder;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className={[
            "w-full justify-between text-left font-normal rounded-lg",
            "bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700",
            "hover:bg-black/5 dark:hover:bg-white/5",
            !selected ? "text-muted-foreground" : "",
            className,
          ].join(" ")}
        >
          <span className="truncate">{label}</span>
          <CalendarIcon className="h-4 w-4 opacity-70" />
        </Button>
      </PopoverTrigger>

      <PopoverContent
        side="bottom"
        align="start"
        sideOffset={8}
        avoidCollisions={false} // ✅ siempre abajo aunque se salga (como pediste)
        className="z-[9999] w-auto p-0 pointer-events-auto bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-lg"
      >
        <div className="p-2">
          <CalendarDOB
            mode="single"
            selected={selected}
            defaultMonth={selected ?? new Date()} // ✅ abre en el mes correcto
            onSelect={(d) => {
              onChange?.(d ? toISO(d) : "");
              setOpen(false);
            }}
            disabled={(date) => date > new Date()}
            initialFocus
          />
        </div>

        <div className="border-t border-gray-200 dark:border-gray-700 p-3 flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              onChange?.("");
              setOpen(false);
            }}
          >
            Limpiar
          </Button>
          <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
            Cancelar
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function ShadcnDateRangePicker({
  value,
  onChange,
  placeholder = "Date Picker Range",
  className = "",
}) {
  const [open, setOpen] = useState(false);

  const confirmed = useMemo(
    () => ({
      from: fromISO(value?.from),
      to: fromISO(value?.to),
    }),
    [value?.from, value?.to],
  );

  const [draft, setDraft] = useState(confirmed);

  useEffect(() => {
    if (open) setDraft(confirmed);
  }, [open, confirmed]);

  const label =
    confirmed?.from && confirmed?.to
      ? `${format(confirmed.from, "PPP", { locale: es })} - ${format(confirmed.to, "PPP", { locale: es })}`
      : placeholder;

  const canApply = Boolean(draft?.from && draft?.to);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className={[
            "w-full justify-between text-left font-normal rounded-lg",
            "bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700",
            "hover:bg-black/5 dark:hover:bg-white/5",
            !(confirmed?.from && confirmed?.to) ? "text-muted-foreground" : "",
            className,
          ].join(" ")}
        >
          <span className="truncate">{label}</span>
          <CalendarIcon className="h-4 w-4 opacity-70" />
        </Button>
      </PopoverTrigger>

      <PopoverContent
        className="z-[9999] w-auto p-0 pointer-events-auto"
        align="start"
      >
        <div className="p-3">
          <Calendar
            mode="range"
            numberOfMonths={2}
            selected={draft}
            onSelect={(r) => setDraft(r || { from: undefined, to: undefined })}
            initialFocus
          />
        </div>

        <div className="border-t border-gray-200 dark:border-gray-700 p-3 flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setDraft({ from: undefined, to: undefined });
              onChange?.({ from: "", to: "" });
              setOpen(false);
            }}
          >
            Limpiar
          </Button>
          <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
            Cancelar
          </Button>
          <Button
            type="button"
            disabled={!canApply}
            onClick={() => {
              onChange?.({ from: toISO(draft.from), to: toISO(draft.to) });
              setOpen(false);
            }}
          >
            OK
          </Button>
        </div>
      </PopoverContent>
    </Popover>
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

function HumanStatusBadge({ item }) {
  const label = formatCotizacionStatus(item);
  return (
    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-semibold ${statusBadgeClass(label)}`}>
      {label}
    </span>
  );
}

function DetailsModal({ open, onClose, item }) {
  if (!open || !item) return null;

  const fields = [
    ["id", item.id],
    ["plane_id", item.plane_id],
    ["salida", fmtDate(item.salida)],
    ["retorno", fmtDate(item.retorno)],
    ["paise_id", item.paise_id],
    ["pais_origen_nombre", item.pais_origen_nombre],
    ["destino_id", item.destino_id],
    ["pais_destino_nombre", item.pais_destino_nombre],
    ["dias", item.dias],
    ["viajeros", item.viajeros],
    ["moneda_id", item.moneda_id],
    ["moneda_nombre", item.moneda_nombre],
    ["abrev", item.abrev],
    ["tarifa", item.tarifa],
    ["totalplan", item.totalplan],
    ["totaldescuento", item.totaldescuento],
    ["totalincremento", item.totalincremento],
    ["totalupgrades", item.totalupgrades],
    ["impuesto", item.impuesto],
    ["total", item.total],
    ["tipocambio", item.tipocambio],
    ["totalcambio", item.totalcambio],
    ["metodopago", item.metodopago],
    ["status", item.status],
    ["status2", item.status2],
    ["contactoemergencia", item.contactoemergencia],
    ["telefonoemergencia", item.telefonoemergencia],
    ["emailemergencia", item.emailemergencia],
    ["emailcp", item.emailcp],
    ["telefonocp", item.telefonocp],
    ["nombrecp", item.nombrecp],
    ["apellidocp", item.apellidocp],
    ["nacimientocp", fmtDate(item.nacimientocp)],
    ["tipodoccp", item.tipodoccp],
    ["documentocp", item.documentocp],
    ["generocp", item.generocp],
    ["direccioncp", item.direccioncp],
    ["created", item.created],
    ["creator", item.creator],
    ["proveedore_id", item.proveedore_id],
    ["recibo_id", item.recibo_id],
    ["pago_id", item.pago_id],
    ["voucher_id", item.voucher_id],
    ["plan_nombre", item.plan_nombre],
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-gray-900/50" onClick={onClose} />
      <div className="relative w-full max-w-4xl rounded-2xl bg-white dark:bg-gray-800 shadow-lg border border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            Cotización #{item.id}
          </h2>
          <button
            className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            onClick={onClose}
          >
            ✕
          </button>
        </div>

        <div className="p-5 max-h-[75vh] overflow-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {fields.map(([k, v]) => (
              <div
                key={k}
                className="rounded-xl border border-gray-200 dark:border-gray-700 p-3"
              >
                <div className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                  {k}
                </div>
                <div className="text-sm text-gray-900 dark:text-gray-100 break-words">
                  {v === null || v === undefined || v === "" ? "-" : String(v)}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="px-5 py-4 border-t border-gray-200 dark:border-gray-700 flex justify-end">
          <button
            className="btn border-gray-200 dark:border-gray-700"
            onClick={onClose}
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}

function FormModal({
  token,
  open,
  onClose,
  onSubmit,
  paises,
  monedas,
  proveedores,
  planes,
  initial,
  isSaving,
}) {
  const isEdit = Boolean(initial?.id);

  const [form, setForm] = useState({
    plane_id: "",
    salida: "",
    retorno: "",
    paise_id: "",
    destino_id: "",
    dias: "",
    viajeros: 1,
    moneda_id: "",
    abrev: "",
    tarifa: "",
    totalplan: "",
    totaldescuento: "",
    totalincremento: "",
    totalupgrades: "",
    impuesto: "",
    total: "",
    tipocambio: 1,
    totalcambio: "",
    metodopago: "",
    status: 1,
    status2: 1,
    contactoemergencia: "",
    telefonoemergencia: "",
    emailemergencia: "",
    emailcp: "",
    telefonocp: "",
    nombrecp: "",
    apellidocp: "",
    nacimientocp: "",
    tipodoccp: "",
    documentocp: "",
    generocp: "",
    direccioncp: "",
    proveedor: "",
    recibo_id: 0,
    pago_id: 0,
    voucher_id: 0,
  });

  useEffect(() => {
    if (!open) return;

    if (initial) {
      setForm({
        plane_id: String(initial.plane_id ?? ""),
        salida: (initial.salida || "").slice(0, 10),
        retorno: (initial.retorno || "").slice(0, 10),
        paise_id: String(initial.paise_id ?? ""),
        destino_id: String(initial.destino_id ?? ""),
        dias: initial.dias ?? "",
        viajeros: initial.viajeros ?? 1,
        moneda_id: String(initial.moneda_id ?? ""),
        abrev: initial.abrev ?? "",
        tarifa: initial.tarifa ?? "",
        totalplan: initial.totalplan ?? "",
        totaldescuento: initial.totaldescuento ?? "",
        totalincremento: initial.totalincremento ?? "",
        totalupgrades: initial.totalupgrades ?? "",
        impuesto: initial.impuesto ?? "",
        total: initial.total ?? "",
        tipocambio: initial.tipocambio ?? 1,
        totalcambio: initial.totalcambio ?? "",
        metodopago: initial.metodopago ?? "",
        status: initial.status ?? 1,
        status2: initial.status2 ?? 1,
        contactoemergencia: initial.contactoemergencia ?? "",
        telefonoemergencia: initial.telefonoemergencia ?? "",
        emailemergencia: initial.emailemergencia ?? "",
        emailcp: initial.emailcp ?? "",
        telefonocp: initial.telefonocp ?? "",
        nombrecp: initial.nombrecp ?? "",
        apellidocp: initial.apellidocp ?? "",
        nacimientocp: (initial.nacimientocp || "").slice(0, 10),
        tipodoccp: initial.tipodoccp ?? "",
        documentocp: initial.documentocp ?? "",
        generocp: initial.generocp ?? "",
        direccioncp: initial.direccioncp ?? "",
        proveedor: String(initial.proveedore_id ?? ""),
        recibo_id: initial.recibo_id ?? 0,
        pago_id: initial.pago_id ?? 0,
        voucher_id: initial.voucher_id ?? 0,
      });
    } else {
      setForm((prev) => ({
        ...prev,
        plane_id: "",
        salida: "",
        retorno: "",
        paise_id: "",
        destino_id: "",
        dias: "",
        viajeros: 1,
        moneda_id: "",
        abrev: "",
        tarifa: "",
        totalplan: "",
        totaldescuento: "",
        totalincremento: "",
        totalupgrades: "",
        impuesto: "",
        total: "",
        tipocambio: 1,
        totalcambio: "",
        metodopago: "",
        status: 1,
        status2: 1,
        contactoemergencia: "",
        telefonoemergencia: "",
        emailemergencia: "",
        emailcp: "",
        telefonocp: "",
        nombrecp: "",
        apellidocp: "",
        nacimientocp: "",
        tipodoccp: "",
        documentocp: "",
        generocp: "",
        direccioncp: "",
        proveedor: "",
        recibo_id: 0,
        pago_id: 0,
        voucher_id: 0,
      }));
    }
  }, [open, initial]);

  // ✅ Recalcular automático cuando cambian plan/días/viajeros/moneda
  useEffect(() => {
    const run = async () => {
      if (!form.plane_id) return;
      const dias = Number(form.dias || 0);
      if (!dias || dias <= 0) return;

      try {
        const r = await api.calcPlanAdmin(token, {
          plane_id: form.plane_id,
          dias,
          viajeros: Number(form.viajeros || 1),
          moneda_id: Number(form.moneda_id || 0),
        });

        const pl = r?.plan;
        const calc = r?.calc;

        setForm((s) => ({
          ...s,
          proveedor: pl?.proveedore_id ? String(pl.proveedore_id) : s.proveedor,
          abrev: calc?.abrev ?? s.abrev,
          tipocambio: calc?.tasa ?? s.tipocambio,

          // ✅ Auto-fill (EDITABLE)
          tarifa: calc?.tarifaventa ?? s.tarifa, // guardamos tarifaventa como "tarifa" a nivel cotización
          totalplan: calc?.totalplan ?? s.totalplan,
          totaldescuento: calc?.totaldescuento ?? s.totaldescuento,
          totalincremento: calc?.totalincremento ?? s.totalincremento,
          totalupgrades: calc?.totalupgrades ?? s.totalupgrades,
          impuesto: calc?.impuesto ?? s.impuesto,
          total: calc?.total ?? s.total,
          totalcambio: calc?.totalcambio ?? s.totalcambio,
        }));
      } catch (e) {
        console.error(e);
      }
    };

    const t = setTimeout(run, 250);
    return () => clearTimeout(t);
  }, [form.plane_id, form.dias, form.viajeros, form.moneda_id]);

  if (!open) return null;

  const set = (k) => (e) => setForm((s) => ({ ...s, [k]: e.target.value }));

  const paisItems = (paises || []).map((p) => ({
    value: String(p.id),
    label: p.nombre,
  }));

  const monedaItems = (monedas || [])
    .filter((m) => Number(m.status) === 1)
    .map((m) => ({
      value: String(m.id),
      label: `${m.nombre} (${m.abrev})`,
    }));

  const proveedorItems = (proveedores || []).map((p) => ({
    value: String(p.id),
    label: p.nombrecomercial,
  }));

  const planItems = (planes || []).map((pl) => ({
    value: String(pl.id),
    label: pl.proveedor_nombre
      ? `${pl.nombre} — ${pl.proveedor_nombre}`
      : pl.nombre,
  }));

  const statusItems = [
    { value: "1", label: "Activo" },
    { value: "0", label: "Inactivo" },
  ];

  const status2Items = [
    { value: "1", label: "1" },
    { value: "0", label: "0" },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div className="absolute inset-0 z-40 bg-gray-900/50" onClick={onClose} />
      <div className="relative z-50 w-full max-w-5xl rounded-2xl bg-white dark:bg-gray-800 shadow-lg border border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            {isEdit ? `Editar cotización #${initial.id}` : "Crear cotización"}
          </h2>
          <button
            className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            onClick={onClose}
          >
            ✕
          </button>
        </div>

        <div className="p-5 grid grid-cols-1 md:grid-cols-3 gap-4 max-h-[70vh] overflow-auto">
          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
              País origen (requerido)
            </label>
            <SearchableSelect
              value={form.paise_id}
              onValueChange={(v) => setForm((s) => ({ ...s, paise_id: v }))}
              placeholder="Seleccione..."
              searchPlaceholder="Buscar país..."
              items={paisItems}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
              País destino (requerido)
            </label>
            <SearchableSelect
              value={form.destino_id}
              onValueChange={(v) => setForm((s) => ({ ...s, destino_id: v }))}
              placeholder="Seleccione..."
              searchPlaceholder="Buscar país..."
              items={paisItems}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
              Plan (requerido)
            </label>
            <ShadcnSelect
              value={form.plane_id}
              onValueChange={(v) => {
                // set plan y proveedor básico inmediato
                const pl = (planes || []).find(
                  (x) => String(x.id) === String(v),
                );
                setForm((s) => ({
                  ...s,
                  plane_id: v,
                  proveedor: pl?.proveedore_id
                    ? String(pl.proveedore_id)
                    : s.proveedor,
                }));
              }}
              placeholder="Seleccione..."
              items={planItems}
              className="h-[42px]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
              Fechas de viaje (requerido)
            </label>
            <ShadcnDateRangePicker
              value={{ from: form.salida, to: form.retorno }}
              onChange={({ from, to }) =>
                setForm((s) => ({ ...s, salida: from, retorno: to }))
              }
              placeholder="Seleccionar rango"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
              Días (requerido)
            </label>
            <input
              className="form-input w-full rounded-lg"
              value={form.dias}
              onChange={set("dias")}
              placeholder="Ej: 10"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
              Viajeros
            </label>
            <input
              className="form-input w-full rounded-lg"
              type="number"
              min="1"
              value={form.viajeros}
              onChange={set("viajeros")}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
              Moneda (requerido)
            </label>
            <ShadcnSelect
              value={form.moneda_id}
              onValueChange={(v) => {
                const m = (monedas || []).find(
                  (x) => String(x.id) === String(v),
                );
                setForm((s) => ({
                  ...s,
                  moneda_id: v,
                  abrev: m?.abrev ?? "",
                  tipocambio: m?.tasa ?? s.tipocambio,
                }));
              }}
              placeholder="Seleccione..."
              items={monedaItems}
              className="h-[42px]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
              Abrev (auto)
            </label>
            <input
              className="form-input w-full rounded-lg opacity-80"
              value={form.abrev}
              disabled
              placeholder="Se llena al seleccionar la moneda"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
              Tipo cambio
            </label>
            <input
              className="form-input w-full rounded-lg"
              value={form.tipocambio}
              onChange={set("tipocambio")}
              placeholder="Ej: 1.00"
            />
          </div>

          {/* TITULAR */}
          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
              Email Titular (requerido)
            </label>
            <input
              className="form-input w-full rounded-lg"
              value={form.emailcp}
              onChange={set("emailcp")}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
              Teléfono Titular (requerido)
            </label>
            <input
              className="form-input w-full rounded-lg"
              value={form.telefonocp}
              onChange={set("telefonocp")}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
              Nacimiento Titular (requerido)
            </label>
            <ShadcnDOBPicker
              value={form.nacimientocp}
              onChange={(iso) => setForm((s) => ({ ...s, nacimientocp: iso }))}
              placeholder="Select date"
              fromYear={1900}
              toYear={new Date().getFullYear()}
              captionLayout="dropdown"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
              Nombre Titular (requerido)
            </label>
            <input
              className="form-input w-full rounded-lg"
              value={form.nombrecp}
              onChange={set("nombrecp")}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
              Apellido Titular (requerido)
            </label>
            <input
              className="form-input w-full rounded-lg"
              value={form.apellidocp}
              onChange={set("apellidocp")}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
              Género Titular (opcional)
            </label>
            <input
              className="form-input w-full rounded-lg"
              value={form.generocp}
              onChange={set("generocp")}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
              Tipo documento Titular (requerido)
            </label>
            <input
              className="form-input w-full rounded-lg"
              value={form.tipodoccp}
              onChange={set("tipodoccp")}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
              Documento Titular (requerido)
            </label>
            <input
              className="form-input w-full rounded-lg"
              value={form.documentocp}
              onChange={set("documentocp")}
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
              Dirección Titular <span className="text-red-500">*</span>
            </label>
            <input
              className="form-input w-full rounded-lg"
              value={form.direccioncp}
              onChange={set("direccioncp")}
            />
          </div>

          {/* CONTACTO EMERGENCIA */}
          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
              Contacto emergencia
            </label>
            <input
              className="form-input w-full rounded-lg"
              value={form.contactoemergencia}
              onChange={set("contactoemergencia")}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
              Teléfono emergencia
            </label>
            <input
              className="form-input w-full rounded-lg"
              value={form.telefonoemergencia}
              onChange={set("telefonoemergencia")}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
              Email emergencia
            </label>
            <input
              className="form-input w-full rounded-lg"
              value={form.emailemergencia}
              onChange={set("emailemergencia")}
            />
          </div>

          {/* TOTALES (EDITABLES) */}
          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
              Tarifa (auto/editable)
            </label>
            <input
              className="form-input w-full rounded-lg"
              value={form.tarifa}
              onChange={set("tarifa")}
              placeholder="0.00"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
              Total plan (auto/editable)
            </label>
            <input
              className="form-input w-full rounded-lg"
              value={form.totalplan}
              onChange={set("totalplan")}
              placeholder="0.00"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
              Impuesto (auto/editable)
            </label>
            <input
              className="form-input w-full rounded-lg"
              value={form.impuesto}
              onChange={set("impuesto")}
              placeholder="0.00"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
              Total descuento (auto/editable)
            </label>
            <input
              className="form-input w-full rounded-lg"
              value={form.totaldescuento}
              onChange={set("totaldescuento")}
              placeholder="0.00"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
              Total incremento (auto/editable)
            </label>
            <input
              className="form-input w-full rounded-lg"
              value={form.totalincremento}
              onChange={set("totalincremento")}
              placeholder="0.00"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
              Total upgrades (auto/editable)
            </label>
            <input
              className="form-input w-full rounded-lg"
              value={form.totalupgrades}
              onChange={set("totalupgrades")}
              placeholder="0.00"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
              Total (auto/editable)
            </label>
            <input
              className="form-input w-full rounded-lg"
              value={form.total}
              onChange={set("total")}
              placeholder="0.00"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
              Total cambio (auto/editable)
            </label>
            <input
              className="form-input w-full rounded-lg"
              value={form.totalcambio}
              onChange={set("totalcambio")}
              placeholder="0.00"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
              Método pago (opcional)
            </label>
            <input
              className="form-input w-full rounded-lg"
              value={form.metodopago}
              onChange={set("metodopago")}
            />
          </div>

          {/* IDS OPCIONALES */}
          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
              Proveedor
            </label>
            <ShadcnSelect
              value={form.proveedor}
              onValueChange={(v) => setForm((s) => ({ ...s, proveedor: v }))}
              placeholder="Seleccione..."
              items={proveedorItems}
              className="h-[42px]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
              Recibo ID (opcional)
            </label>
            <input
              className="form-input w-full rounded-lg"
              value={form.recibo_id}
              onChange={set("recibo_id")}
              placeholder="0"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
              Pago ID (opcional)
            </label>
            <input
              className="form-input w-full rounded-lg"
              value={form.pago_id}
              onChange={set("pago_id")}
              placeholder="0"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
              Voucher ID (opcional)
            </label>
            <input
              className="form-input w-full rounded-lg"
              value={form.voucher_id}
              onChange={set("voucher_id")}
              placeholder="0"
            />
          </div>

          {/* STATUS */}
          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
              Status
            </label>
            <ShadcnSelect
              value={String(form.status)}
              onValueChange={(v) =>
                setForm((s) => ({ ...s, status: Number(v) }))
              }
              placeholder="Seleccione..."
              items={statusItems}
              className="h-[42px]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
              Status2
            </label>
            <ShadcnSelect
              value={String(form.status2)}
              onValueChange={(v) =>
                setForm((s) => ({ ...s, status2: Number(v) }))
              }
              placeholder="Seleccione..."
              items={status2Items}
              className="h-[42px]"
            />
          </div>
        </div>

        <div className="px-5 py-4 border-t border-gray-200 dark:border-gray-700 flex items-center justify-end gap-2">
          <button
            className="btn border-gray-200 dark:border-gray-700"
            onClick={onClose}
            disabled={isSaving}
          >
            Cancelar
          </button>
          <button
            className="btn bg-violet-600 hover:bg-violet-700 text-white"
            disabled={isSaving}
            onClick={() => onSubmit(form)}
          >
            {isEdit ? "Guardar cambios" : "Crear cotización"}
          </button>
        </div>
      </div>
    </div>
  );
}

// =========================
// Page
// =========================

export default function Cotizaciones() {
  const { token } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const per_page = 15;

  const [items, setItems] = useState([]);
  const [paises, setPaises] = useState([]);

  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [order, setOrder] = useState("desc");

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const [detailsOpen, setDetailsOpen] = useState(false);
  const [detailsItem, setDetailsItem] = useState(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  const [monedas, setMonedas] = useState([]);
  const [proveedores, setProveedores] = useState([]);
  const [planes, setPlanes] = useState([]);

  const pages = useMemo(() => {
    const n = Math.max(1, totalPages);
    return Array.from({ length: n }, (_, i) => i + 1);
  }, [totalPages]);

  async function loadMonedas() {
    try {
      const r = await api.listMonedasAdmin(token);
      setMonedas(r.monedas || r.data?.monedas || r || []);
    } catch {
      setMonedas([]);
    }
  }

  async function loadProveedores() {
    try {
      const r = await api.listProveedoresAdmin(token);
      setProveedores(r.proveedores || r.data?.proveedores || r || []);
    } catch {
      setProveedores([]);
    }
  }

  async function loadPlanes() {
    try {
      const r = await api.listPlanesAdmin(token);
      setPlanes(r.planes || r.data?.planes || r || []);
    } catch {
      setPlanes([]);
    }
  }

  async function loadPaises() {
    try {
      const r = await api.listPaises(token);
      setPaises(r.paises || r.data?.paises || r || []);
    } catch {
      setPaises([]);
    }
  }

  async function load(nextPage = page, opts = {}) {
    setErr("");
    setLoading(true);
    try {
      const r = await api.listCotizacionesAdmin(token, {
        q: opts.q ?? q,
        status: opts.status ?? status,
        order: opts.order ?? order,
        page: nextPage,
        per_page,
      });
      setItems(r.cotizaciones || []);
      setPage(r.page || nextPage);
      setTotalPages(r.total_pages || 1);
      setTotal(r.total || 0);
    } catch (e) {
      setErr(e.message || "Error cargando cotizaciones");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPaises();
    loadProveedores();
    loadPlanes();
    loadMonedas();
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
      if (!form.paise_id) throw new Error("Selecciona país origen");
      if (!form.destino_id) throw new Error("Selecciona país destino");
      if (!form.salida || !form.retorno)
        throw new Error("Selecciona salida y retorno");
      if (!form.plane_id) throw new Error("Selecciona el plan");
      if (!form.moneda_id) throw new Error("Selecciona la moneda");

      if (!form.emailcp) throw new Error("Email Titular requerido");
      if (!form.telefonocp) throw new Error("Teléfono Titular requerido");
      if (!form.nombrecp) throw new Error("Nombre Titular requerido");
      if (!form.apellidocp) throw new Error("Apellido Titular requerido");
      if (!form.nacimientocp)
        throw new Error("Fecha de nacimiento (Titular) requerida");
      if (!String(form.tipodoccp || "").trim())
        throw new Error("Tipo de documento (Titular) requerido");
      if (!String(form.documentocp || "").trim())
        throw new Error("Documento (Titular) requerido");
      if (!String(form.direccioncp || "").trim())
        throw new Error("Dirección (Titular) requerida");

      const payload = {
        ...form,
        paise_id: Number(form.paise_id),
        destino_id: Number(form.destino_id),
        dias: Number(form.dias),
        viajeros: Number(form.viajeros || 1),
        plane_id: Number(form.plane_id || 0),
        moneda_id: Number(form.moneda_id),
        proveedor: Number(form.proveedor || 0),
        tipocambio: num(form.tipocambio, 1),
        tarifa: num(form.tarifa, 0),
        totalplan: num(form.totalplan, 0),
        totaldescuento: num(form.totaldescuento, 0),
        totalincremento: num(form.totalincremento, 0),
        totalupgrades: num(form.totalupgrades, 0),
        impuesto: num(form.impuesto, 0),
        total: num(form.total, 0),
        totalcambio: num(form.totalcambio, 0),
        recibo_id: Number(form.recibo_id || 0),
        pago_id: Number(form.pago_id || 0),
        voucher_id: Number(form.voucher_id || 0),
        status: Number(form.status) ? 1 : 0,
        status2: Number(form.status2) ? 1 : 0,
      };

      if (editing?.id) {
        await api.updateCotizacionAdmin(token, editing.id, payload);
      } else {
        await api.createCotizacionAdmin(token, payload);
      }

      setFormOpen(false);
      await load(1);
    } catch (e) {
      setErr(e.message || "Error guardando cotización");
    } finally {
      setSaving(false);
    }
  }

  async function onDelete(item) {
    setErr("");
    try {
      if (
        !window.confirm(
          `¿Eliminar la cotización #${item.id}? Esto no se puede deshacer.`,
        )
      )
        return;
      await api.deleteCotizacionAdmin(token, item.id);
      const next = items.length <= 1 && page > 1 ? page - 1 : page;
      await load(next);
    } catch (e) {
      setErr(e.message || "Error eliminando cotización");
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
                  Cotizaciones
                </h1>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Mostrando {items.length} de {total}
                </p>
              </div>

              <div className="flex gap-2">
                <Link
                  className="btn bg-accent-cos hover:bg-accent-2 text-white"
                  to="/cotizaciones/nueva"
                >
                  Cotizar
                </Link>
              </div>
            </div>

            {err ? (
              <div className="mb-4 p-3 rounded-lg bg-red-50 text-red-700 border border-red-200 dark:bg-red-900/20 dark:text-red-200 dark:border-red-800/50">
                {err}
              </div>
            ) : null}

            <div className="mb-4 grid grid-cols-1 md:grid-cols-4 gap-3">
              <input
                className="form-input rounded-lg"
                placeholder="Buscar (id, emailTitular, nombre, tel)..."
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />

              <ShadcnSelect
                value={status}
                onValueChange={(v) => setStatus(v)}
                placeholder="Todos (status)"
                items={statusFilterItems}
                className="h-[42px]"
              />

              <ShadcnSelect
                value={order}
                onValueChange={(v) => setOrder(v)}
                placeholder="Orden"
                items={orderItems}
                className="h-[42px]"
              />

              <div className="flex gap-2">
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
                      <th className="px-4 py-3 text-left">Origen</th>
                      <th className="px-4 py-3 text-left">Destino</th>
                      <th className="px-4 py-3 text-left">Viaje</th>
                      <th className="px-4 py-3 text-left">Plan</th>
                      <th className="px-4 py-3 text-left">Contacto</th>
                      <th className="px-4 py-3 text-left">Status</th>
                      <th className="px-4 py-3 text-right">Acciones</th>
                    </tr>
                  </thead>

                  <tbody className="text-sm divide-y divide-gray-200 dark:divide-gray-700">
                    {items.map((c) => (
                      <tr key={c.id}>
                        <td className="px-4 py-3 text-gray-700 dark:text-gray-200">
                          {c.pais_origen_nombre || c.paise_id || "-"}
                        </td>
                        <td className="px-4 py-3 text-gray-700 dark:text-gray-200">
                          {c.pais_destino_nombre || c.destino_id || "-"}
                        </td>
                        <td className="px-4 py-3 text-gray-700 dark:text-gray-200">
                          {fmtDate(c.salida)} → {fmtDate(c.retorno)}
                        </td>
                        <td className="px-4 py-3 text-gray-700 dark:text-gray-200">
                          {c.plan_nombre ||
                            (c.plane_id ? `Plan #${c.plane_id}` : "-")}
                        </td>
                        <td className="px-4 py-3">
                          <div className="text-gray-900 dark:text-gray-100 text-xs">
                            {c.emailcp}
                          </div>
                          <div className="text-gray-500 dark:text-gray-400 text-xs">
                            {c.telefonocp}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <HumanStatusBadge item={c} />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              className="relative group inline-flex items-center justify-center h-9 w-9 rounded-lg border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700/30 transition"
                              onClick={() => openDetails(c)}
                            >
                              <FiEye size={18} />
                            </button>

                            <button
                              className="relative group inline-flex items-center justify-center h-9 w-9 rounded-lg border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700/30 transition"
                              onClick={() => openEdit(c)}
                            >
                              <FiEdit2 size={18} />
                            </button>

                            <Link
                              className="inline-flex items-center justify-center h-9 px-3 rounded-lg border border-amber-200 dark:border-amber-900/40 text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-900/20 transition text-xs font-bold"
                              to={getStepPath(c)}
                            >
                              Continuar
                            </Link>

                            <button
                              className="relative group inline-flex items-center justify-center h-9 w-9 rounded-lg border border-red-200 dark:border-red-900/40 text-red-600 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-900/20 transition"
                              onClick={() => onDelete(c)}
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
                      onValueChange={(v) => load(Number(v))}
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

            <FormModal
              token={token}
              open={formOpen}
              onClose={() => setFormOpen(false)}
              onSubmit={onSubmit}
              paises={paises}
              monedas={monedas}
              proveedores={proveedores}
              planes={planes}
              initial={editing}
              isSaving={saving}
            />
          </div>
        </main>
      </div>
    </div>
  );
}
