import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Sidebar from "../partials/Sidebar";
import Header from "../partials/Header";
import { useAuth } from "../utils/AuthContext";
import * as api from "../services/api";
import { notifyError, notifySuccess, notifyInfo } from "../utils/notify";
import { formatCotizacionStatus, getCotizacionStep, statusBadgeClass } from "../utils/statusLabels";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import ApiSelectInput, { mapPaisesToOptions } from "../components/quote/ApiSelectInput";
import TravellersInput from "../components/quote/TravellersInput";
import DateRangeInput from "../components/quote/DateRangeInput";
import PhoneInput from "../components/quote/PhoneInput";
import DocumentTypeSelect from "../components/quote/DocumentTypeSelect";
import GenderSelect from "../components/quote/GenderSelect";
import "../css/quote-widgets.css";

const steps = ["Viaje", "Planes", "Viajeros", "Pago", "Confirmación"];

const emptyForm = {
  paise_id: "", destino_id: "", destino_ids: [], varios_destinos: false, ya_viajando: false, salida: "", retorno: "", dias: 1, viajeros: 1, passenger_ages: [""],
  emailcp: "", telefonocp: "", plane_id: "", moneda_id: "", proveedor: "", abrev: "",
  tarifa: 0, totalplan: 0, totaldescuento: 0, totalincremento: 0, totalupgrades: 0,
  impuesto: 0, total: 0, tipocambio: 1, totalcambio: 0,
  nombrecp: "", apellidocp: "", nacimientocp: "", tipodoccp: "", documentocp: "", generocp: "", direccioncp: "",
  contactoemergencia: "", apellidoemergencia: "", telefonoemergencia: "", emailemergencia: "",
  metodopago: "", recibo_id: 0, pago_id: 0, voucher_id: 0, status: 1, status2: 1,
};

function toISO(value) {
  if (!value) return "";
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const y = value.getFullYear();
    const m = String(value.getMonth() + 1).padStart(2, "0");
    const d = String(value.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  return String(value).slice(0, 10);
}
function fromISO(value) { if (!value) return undefined; const [y, m, d] = String(value).slice(0, 10).split("-").map(Number); return y && m && d ? new Date(y, m - 1, d) : undefined; }
function todayStart() { const d = new Date(); d.setHours(0, 0, 0, 0); return d; }
function dateFromISO(value) { return fromISO(value) || null; }
function num(v, def = 0) { const n = Number(String(v ?? "").replace(",", ".")); return Number.isFinite(n) ? n : def; }
function daysBetween(start, end) {
  if (!start || !end) return 1;
  const a = new Date(`${start}T00:00:00`);
  const b = new Date(`${end}T00:00:00`);
  const diff = Math.round((b.getTime() - a.getTime()) / 86400000) + 1;
  return Number.isFinite(diff) && diff > 0 ? diff : 1;
}
function money(value, abrev = "") {
  const n = Number(value || 0);
  return Number.isFinite(n) ? `${n.toLocaleString("es-CO", { maximumFractionDigits: 2 })}${abrev ? ` ${abrev}` : ""}` : "-";
}
function convertedPrice(item, moneda) {
  const usd = Number(item?.tarifa?.tarifaventa || item?.tarifa?.tarifa || 0);
  const tasa = Number(moneda?.tasa || 1) || 1;
  return usd * tasa;
}
function totalPlan(item, moneda, form) {
  return convertedPrice(item, moneda) * Number(form.viajeros || 1) * Number(form.dias || 1);
}
function travelerTemplate(i) {
  return { nombre: "", apellido: "", nacimiento: "", tipodoc: "", documento: "", genero: "", direccion: "", email: "", telefono: "", age: "", titular: i === 0, index: i };
}

export default function CotizacionWizard() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [maxStep, setMaxStep] = useState(0);
  const [form, setForm] = useState(emptyForm);
  const [cotizacionId, setCotizacionId] = useState(id ? Number(id) : 0);
  const [paises, setPaises] = useState([]);
  const [monedas, setMonedas] = useState([]);
  const [planOptions, setPlanOptions] = useState([]);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [compare, setCompare] = useState([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [travelers, setTravelers] = useState([travelerTemplate(0)]);
  const [payment, setPayment] = useState({ metodo: "transferencia", referencia: "", link_pago: "", monto: "", comprobante: null, enviar_voucher: true });
  const [voucher, setVoucher] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const status = formatCotizacionStatus({ ...form, id: cotizacionId });
  const paisItems = useMemo(() => mapPaisesToOptions(paises), [paises]);
  const monedaItems = useMemo(() => monedas.map((m) => ({ value: String(m.id), label: `${m.nombre}${m.abrev ? ` (${m.abrev})` : ""}` })), [monedas]);
  const monedaActiva = useMemo(() => monedas.find((m) => String(m.id) === String(form.moneda_id)) || monedas.find((m) => String(m.abrev).toUpperCase() === "USD") || monedas[0] || null, [monedas, form.moneda_id]);

  function setField(key, value) {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (key === "salida" || key === "retorno") next.dias = daysBetween(next.salida, next.retorno);
      if (key === "viajeros") {
        const count = Math.max(1, Math.min(12, Number(value || 1)));
        next.viajeros = count;
        next.passenger_ages = Array.from({ length: count }, (_, i) => prev.passenger_ages?.[i] ?? "");
        syncTravelers(count, next.passenger_ages);
      }
      if (key === "passenger_ages") {
        const ages = Array.isArray(value) ? value : [];
        next.passenger_ages = ages;
        next.viajeros = Math.max(1, ages.length || Number(prev.viajeros || 1));
        syncTravelers(next.viajeros, ages);
      }
      return next;
    });
  }

  function syncTravelers(count, ages) {
    const total = Math.max(1, Math.min(12, Number(count || 1)));
    setTravelers((prev) => Array.from({ length: total }, (_, i) => ({ ...(prev[i] || travelerTemplate(i)), titular: prev[i]?.titular ?? i === 0, age: ages?.[i] ?? prev[i]?.age ?? "" })));
  }

  function setPassengerAge(index, value) {
    setForm((prev) => {
      const ages = Array.from({ length: Number(prev.viajeros || 1) }, (_, i) => prev.passenger_ages?.[i] ?? "");
      ages[index] = value;
      return { ...prev, passenger_ages: ages };
    });
    setTraveler(index, "age", value);
  }

  function setTraveler(index, key, value) {
    setTravelers((prev) => prev.map((t, i) => i === index ? { ...t, [key]: value } : t));
  }

  function payload(next = form) {
    return {
      ...emptyForm, ...next,
      paise_id: Number(next.paise_id || 0),
      destino_id: Number(next.destino_id || (Array.isArray(next.destino_ids) ? next.destino_ids[0] : 0) || 0),
      destino_ids: Array.isArray(next.destino_ids) ? next.destino_ids.map(Number).filter(Boolean) : [],
      salida: toISO(next.salida), retorno: toISO(next.retorno), dias: Number(next.dias || 1), viajeros: Number(next.viajeros || 1),
      passenger_ages: Array.isArray(next.passenger_ages) ? next.passenger_ages.map(Number).filter((n) => Number.isFinite(n) && n >= 0) : [],
      plane_id: Number(next.plane_id || 0), moneda_id: Number(next.moneda_id || 0), proveedor: Number(next.proveedor || 0),
      tarifa: num(next.tarifa), totalplan: num(next.totalplan), totaldescuento: num(next.totaldescuento), totalincremento: num(next.totalincremento),
      totalupgrades: num(next.totalupgrades), impuesto: num(next.impuesto), total: num(next.total), tipocambio: num(next.tipocambio, 1), totalcambio: num(next.totalcambio),
      pago_id: Number(next.pago_id || 0), voucher_id: Number(next.voucher_id || 0), status: 1, status2: 1,
    };
  }

  useEffect(() => {
    let cancelled = false;
    async function run() {
      setLoading(true);
      try {
        const [paisesRes, monedasRes] = await Promise.all([api.listPaises(token), api.listMonedasAdmin(token)]);
        if (cancelled) return;
        setPaises(paisesRes.paises || paisesRes.data?.paises || []);
        const monedasList = monedasRes.monedas || monedasRes.data?.monedas || [];
        setMonedas(monedasList);
        const defaultCurrency = monedasList.find((m) => String(m.abrev).toUpperCase() === "USD") || monedasList[0];
        if (defaultCurrency && !id) setField("moneda_id", String(defaultCurrency.id));
        if (id) await loadCotizacion(id);
      } catch (e) { notifyError(e, "No se pudo cargar la cotización"); }
      finally { if (!cancelled) setLoading(false); }
    }
    run();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function loadCotizacion(cotId) {
    const r = await api.getCotizacionAdmin(token, cotId);
    const c = r.cotizacion || {};
    const destinoIds = c.destino_ids || (c.destino_id ? [String(c.destino_id)] : []);
    const ages = Array.from({ length: Number(c.viajeros || 1) }, (_, i) => c.passenger_ages?.[i] ?? "");
    const next = { ...emptyForm, ...c, salida: toISO(c.salida), retorno: toISO(c.retorno), destino_id: c.destino_id || "", destino_ids: destinoIds, varios_destinos: destinoIds.length > 1, passenger_ages: ages };
    setForm(next);
    syncTravelers(Number(next.viajeros || 1), ages);
    const detected = getCotizacionStep(next);
    const idx = detected === "plan" ? 1 : detected === "titular" ? 2 : detected === "pago" ? 3 : detected === "voucher" || detected === "completed" ? 4 : 0;
    setStep(idx); setMaxStep(idx);
    setPayment((p) => ({ ...p, monto: next.totalcambio || next.total || next.totalplan || "" }));
  }

  function requireFields(fields, source = form) {
    for (const [key, label] of fields) {
      if (source[key] === undefined || source[key] === null || String(source[key]).trim() === "") throw new Error(`${label} es obligatorio`);
    }
  }

  async function saveQuote(next = form) {
    const p = payload(next);
    let savedId = cotizacionId;
    if (!savedId) {
      const created = await api.createCotizacionAdmin(token, p);
      savedId = created.id;
      setCotizacionId(savedId);
      navigate(`/cotizaciones/${savedId}/continuar`, { replace: true });
    }
    await api.updateCotizacionAdmin(token, savedId, p);
    return savedId;
  }

  async function nextFromTravel() {
    setSaving(true);
    try {
      requireFields([["paise_id", "Origen"], ["salida", "Salida"], ["retorno", "Retorno"], ["viajeros", "Viajeros"], ["emailcp", "Email"], ["telefonocp", "Teléfono"]]);
      if (form.varios_destinos ? !form.destino_ids.length : !form.destino_id) throw new Error("Destino es obligatorio");
      if (!Array.from({ length: Number(form.viajeros || 1) }, (_, i) => form.passenger_ages?.[i]).every((age) => String(age ?? "").trim() !== "" && Number(age) >= 0 && Number(age) <= 120)) throw new Error("Completa las edades de los pasajeros");
      const destinos = form.varios_destinos ? form.destino_ids : [form.destino_id].filter(Boolean);
      const quote = await api.cotizarPublico({
        origen: form.paise_id,
        destinos,
        fechaStart: form.salida,
        fechaEnd: form.retorno,
        viajeros: (form.passenger_ages || []).map((age, i) => ({ id: `p${i + 1}`, age })),
        correo: form.emailcp.trim(),
        telefono: form.telefonocp.trim(),
      });
      const data = quote?.data || quote;
      const newId = data.insertId || data.cotizacionId;
      if (newId) {
        setCotizacionId(newId);
        navigate(`/cotizaciones/${newId}/continuar`, { replace: true });
        await api.updateCotizacionAdmin(token, newId, payload(form));
      }
      setPlanOptions(data.securePlans || []);
      setMaxStep(Math.max(maxStep, 1)); setStep(1);
      notifySuccess(`${data.securePlans?.length || 0} planes sugeridos`);
    } catch (e) { notifyError(e, "Completa los datos del viaje"); }
    finally { setSaving(false); }
  }

  async function suggestPlans() {
    setSaving(true);
    try {
      requireFields([["paise_id", "Origen"], ["dias", "Días"], ["viajeros", "Viajeros"], ["moneda_id", "Moneda"]]);
      const destinos = form.varios_destinos ? form.destino_ids : [form.destino_id].filter(Boolean);
      if (!destinos.length) throw new Error("Destino es obligatorio");
      const r = await api.cotizarPublico({ origen: form.paise_id, destinos, fechaStart: form.salida, fechaEnd: form.retorno, viajeros: (form.passenger_ages || []).map((age, i) => ({ id: `p${i + 1}`, age })), correo: form.emailcp.trim(), telefono: form.telefonocp.trim() });
      const data = r?.data || r;
      const rows = data.securePlans || [];
      setPlanOptions(rows);
      if (!rows.length) notifyInfo("No hay planes disponibles para los datos seleccionados");
    } catch (e) { notifyError(e, "No se pudieron sugerir planes"); }
    finally { setSaving(false); }
  }

  async function choosePlan(item) {
    const next = {
      ...form,
      plane_id: item.plan.id,
      proveedor: item.plan.proveedore_id,
      tarifa: convertedPrice(item, monedaActiva),
      moneda_id: monedaActiva?.id || form.moneda_id,
      abrev: monedaActiva?.abrev || form.abrev,
      tipocambio: monedaActiva?.tasa || 1,
      totalplan: totalPlan(item, monedaActiva, form),
      total: totalPlan(item, monedaActiva, form),
      totalcambio: totalPlan(item, monedaActiva, form),
    };
    setSelectedPlan(item); setForm(next); setPayment((p) => ({ ...p, monto: totalPlan(item, monedaActiva, form) }));
    setSaving(true);
    try {
      await api.updateCotizacionPlan(token, cotizacionId, { plan_id: item.plan.id, tarifa: convertedPrice(item, monedaActiva), moneda_id: monedaActiva?.id, abrev: monedaActiva?.abrev, tipocambio: monedaActiva?.tasa || 1, totalplan: totalPlan(item, monedaActiva, form) });
      await saveQuote(next);
      setMaxStep(Math.max(maxStep, 2)); setStep(2); notifySuccess("Plan seleccionado");
    }
    catch (e) { notifyError(e, "No se pudo guardar el plan"); }
    finally { setSaving(false); }
  }

  function validateTravelers() {
    if (!travelers.some((t) => t.titular)) throw new Error("Selecciona el titular");
    travelers.forEach((t, i) => requireFields([["nombre", `Nombre viajero ${i + 1}`], ["apellido", `Apellido viajero ${i + 1}`], ["nacimiento", `Nacimiento viajero ${i + 1}`], ["tipodoc", `Tipo documento viajero ${i + 1}`], ["documento", `Documento viajero ${i + 1}`], ["genero", `Género viajero ${i + 1}`]], t));
    requireFields([["contactoemergencia", "Nombre de emergencia"], ["apellidoemergencia", "Apellido de emergencia"], ["telefonoemergencia", "Teléfono de emergencia"], ["emailemergencia", "Email de emergencia"]]);
  }

  async function nextFromTravelers() {
    setSaving(true);
    try {
      validateTravelers();
      const titular = travelers.find((t) => t.titular) || travelers[0];
      const next = {
        ...form,
        nombrecp: titular.nombre,
        apellidocp: titular.apellido,
        nacimientocp: titular.nacimiento,
        tipodoccp: titular.tipodoc,
        documentocp: titular.documento,
        generocp: titular.genero,
        direccioncp: titular.direccion,
        contactoemergencia: `${form.contactoemergencia} ${form.apellidoemergencia}`.trim(),
      };
      setForm(next);
      await saveQuote(next);
      setMaxStep(Math.max(maxStep, 3)); setStep(3); notifySuccess("Viajeros guardados");
    }
    catch (e) { notifyError(e, "Completa todos los datos de titular y viajeros"); }
    finally { setSaving(false); }
  }

  async function uploadProof(file) {
    if (!file) return;
    try {
      const r = await api.uploadPagoComprobante(token, file);
      setPayment((p) => ({ ...p, comprobante: r.file }));
      notifySuccess("Comprobante cargado");
    } catch (e) { notifyError(e, "No se pudo subir el comprobante"); }
  }

  async function finishSale() {
    setSaving(true);
    try {
      if (!cotizacionId) throw new Error("Primero guarda la cotización");
      validateTravelers();
      if (payment.metodo === "transferencia") {
        if (!payment.referencia) throw new Error("El número de referencia es obligatorio");
        if (!payment.comprobante?.url) throw new Error("Debes subir el comprobante de transferencia");
      } else {
        if (!payment.link_pago) throw new Error(`El link de pago de ${payment.metodo === "paypal" ? "PayPal" : "tarjeta"} es obligatorio`);
      }
      await saveQuote();
      const r = await api.finalizarCotizacionAdmin(token, cotizacionId, { metodo: payment.metodo, referencia: payment.referencia, link_pago: payment.link_pago, monto: payment.monto, comprobante: payment.comprobante });
      setVoucher(r.voucher || null);
      if (payment.enviar_voucher) await api.sendVoucherByCotizacion(token, cotizacionId, form.emailcp);
      await loadCotizacion(cotizacionId);
      setMaxStep(4); setStep(4);
      notifySuccess(payment.enviar_voucher ? "Venta finalizada y voucher enviado" : "Venta finalizada");
    } catch (e) { notifyError(e, "No se pudo finalizar la venta"); }
    finally { setSaving(false); }
  }

  function copyHolderToTraveler() {
    setTravelers((prev) => prev.map((t, i) => i === 0 ? { ...t, nombre: form.nombrecp, apellido: form.apellidocp, nacimiento: form.nacimientocp, tipodoc: form.tipodoccp, documento: form.documentocp, genero: form.generocp, direccion: form.direccioncp, email: form.emailcp, telefono: form.telefonocp, age: form.passenger_ages?.[0] || t.age } : t));
  }

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 dark:bg-gray-950">
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
      <div className="relative flex flex-col flex-1 overflow-y-auto overflow-x-hidden">
        <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
        <main className="grow"><div className="px-4 sm:px-6 lg:px-8 py-8 w-full max-w-7xl mx-auto">
          <div className="mb-6 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
            <div><h1 className="text-2xl md:text-3xl text-gray-800 dark:text-gray-100 font-bold">{cotizacionId ? `Continuar cotización #${cotizacionId}` : "Nueva cotización"}</h1><div className="mt-2"><span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${statusBadgeClass(status)}`}>{status}</span></div></div>
            <Link to="/cotizaciones" className="btn border-gray-200 dark:border-gray-700 justify-center">Volver</Link>
          </div>
          <div className="rounded-3xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm p-5 md:p-6">
            <StepNav step={step} maxStep={maxStep} setStep={setStep} />
            {loading ? <div className="p-8 text-center text-gray-500">Cargando...</div> : null}
            {!loading && step === 0 ? <TravelStep form={form} setField={setField} paisItems={paisItems} saving={saving} onNext={nextFromTravel} /> : null}
            {!loading && step === 1 ? <PlansStep form={form} setField={setField} monedaItems={monedaItems} monedaActiva={monedaActiva} plans={planOptions} selectedPlan={selectedPlan} suggestPlans={suggestPlans} choosePlan={choosePlan} compare={compare} setCompare={setCompare} setCompareOpen={setCompareOpen} saving={saving} /> : null}
            {!loading && step === 2 ? <TravelersStep form={form} setField={setField} travelers={travelers} setTraveler={setTraveler} copyHolderToTraveler={copyHolderToTraveler} saving={saving} onNext={nextFromTravelers} /> : null}
            {!loading && step === 3 ? <PaymentStep payment={payment} setPayment={setPayment} uploadProof={uploadProof} saving={saving} finishSale={finishSale} /> : null}
            {!loading && step === 4 ? <ConfirmStep cotizacionId={cotizacionId} form={form} voucher={voucher} token={token} /> : null}
          </div>
          {compareOpen ? <CompareModal items={compare} onClose={() => setCompareOpen(false)} /> : null}
        </div></main>
      </div>
    </div>
  );
}

function StepNav({ step, maxStep, setStep }) {
  return <div className="grid grid-cols-2 md:grid-cols-5 gap-2 mb-6">{steps.map((label, idx) => <button key={label} type="button" disabled={idx > maxStep} onClick={() => idx <= maxStep && setStep(idx)} className={`rounded-2xl px-3 py-3 text-sm font-bold border ${idx === step ? "border-teal-400 bg-teal-50 text-teal-800 dark:bg-teal-900/20 dark:text-teal-200" : "border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300"} ${idx > maxStep ? "opacity-40 cursor-not-allowed" : ""}`}>{idx + 1}. {label}</button>)}</div>;
}
function Field({ label, children }) { return <label className="block"><span className="block text-xs font-bold uppercase tracking-[0.12em] text-gray-500 dark:text-gray-400 mb-1">{label}</span>{children}</label>; }
function TextInput({ label, value, onChange, type = "text", disabled = false }) { return <Field label={label}><Input type={type} value={value ?? ""} disabled={disabled} onChange={(e) => onChange(e.target.value)} className="rounded-lg" /></Field>; }
function SelectField({ label, value, onChange, items }) { return <Field label={label}><Select value={value ? String(value) : undefined} onValueChange={onChange}><SelectTrigger className="rounded-lg bg-white dark:bg-gray-800"><SelectValue placeholder="Seleccione..." /></SelectTrigger><SelectContent>{items.map((it) => <SelectItem key={it.value} value={String(it.value)}>{it.label}</SelectItem>)}</SelectContent></Select></Field>; }

function TravelStep({ form, setField, paisItems, saving, onNext }) {
  const travelRange = [dateFromISO(form.salida), dateFromISO(form.retorno)];
  const minDate = form.ya_viajando ? null : todayStart();
  const travellersValue = { passengers: Array.from({ length: Number(form.viajeros || 1) }, (_, i) => ({ id: `p${i + 1}`, age: form.passenger_ages?.[i] ?? "" })) };
  function onTravellersChange(value) {
    const passengers = value?.passengers || [];
    setField("viajeros", passengers.length || 1);
    setField("passenger_ages", passengers.map((p) => p.age));
  }
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <QuoteField label="Origen"><ApiSelectInput options={paisItems} value={form.paise_id || null} onChange={(v) => setField("paise_id", v)} placeholder="ORIGEN" /></QuoteField>
        <div className="space-y-2">
          {form.varios_destinos ? (
            <QuoteField label="Destinos"><ApiSelectInput options={paisItems} value={form.destino_ids || []} onChange={(v) => setField("destino_ids", v)} placeholder="DESTINO(S)" multiple /></QuoteField>
          ) : (
            <QuoteField label="Destino"><ApiSelectInput options={paisItems} value={form.destino_id || null} onChange={(v) => setField("destino_id", v)} placeholder="DESTINO" /></QuoteField>
          )}
          <label className="flex items-center gap-2 text-sm font-bold text-gray-700 dark:text-gray-200">
            <Checkbox checked={form.varios_destinos} onCheckedChange={(v) => { setField("varios_destinos", Boolean(v)); if (v && form.destino_id) setField("destino_ids", [String(form.destino_id)]); }} />
            Varios destinos
          </label>
        </div>
        <div className="space-y-2"><QuoteField label="Rango de fechas"><DateRangeInput value={travelRange} minDate={minDate} onChange={([start, end]) => { setField("salida", toISO(start)); setField("retorno", toISO(end)); }} placeholder="¿CUÁNDO VIAJAS?" /></QuoteField><label className="flex items-center gap-2 text-sm font-bold text-gray-700 dark:text-gray-200"><Checkbox checked={form.ya_viajando} onCheckedChange={(v) => setField("ya_viajando", Boolean(v))} /> Ya está de viaje</label></div>
        <QuoteField label="Viajeros"><TravellersInput value={travellersValue} onChange={onTravellersChange} /></QuoteField>
        <TextInput label="Días calculados" type="number" value={form.dias} disabled onChange={() => {}} />
        <TextInput label="Email titular" type="email" value={form.emailcp} onChange={(v) => setField("emailcp", v)} />
        <QuoteField label="Teléfono titular"><PhoneInput value={form.telefonocp} onChange={(v) => setField("telefonocp", v)} defaultCountry="VE" /></QuoteField>
      </div>
      <div className="flex justify-end"><Button onClick={onNext} disabled={saving} className="bg-accent-cos hover:bg-accent-2 text-white">Guardar y sugerir planes</Button></div>
    </div>
  );
}


function QuoteField({ label, children }) {
  return <Field label={label}><div className="bo-quote-field">{children}</div></Field>;
}

function PlansStep({ form, setField, monedaItems, monedaActiva, plans, selectedPlan, suggestPlans, choosePlan, compare, setCompare, setCompareOpen, saving }) {
  function toggleCompare(item) { setCompare((prev) => prev.some((p) => p.plan.id === item.plan.id) ? prev.filter((p) => p.plan.id !== item.plan.id) : [...prev, item].slice(0, 3)); }
  return <div className="space-y-5"><div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-4 items-end"><QuoteField label="Moneda para tarifas"><ApiSelectInput options={monedaItems} value={form.moneda_id || null} onChange={(v) => setField("moneda_id", v)} placeholder="MONEDA" /></QuoteField><Button onClick={suggestPlans} disabled={saving} className="bg-gray-900 text-white dark:bg-white dark:text-gray-900">Recalcular planes</Button></div><div className="rounded-2xl border border-teal-100 bg-teal-50/50 p-4 text-sm font-bold text-teal-900 dark:border-teal-900/30 dark:bg-teal-900/10 dark:text-teal-100">{plans.length} planes encontrados con las condiciones del viaje, destinos, fechas y edades.</div><div className="grid grid-cols-1 xl:grid-cols-3 gap-4">{plans.map((item) => <PlanCard key={item.plan.id} item={item} moneda={monedaActiva} form={form} active={Number(selectedPlan?.plan?.id || form.plane_id) === Number(item.plan.id)} compared={compare.some((p) => p.plan.id === item.plan.id)} onCompare={() => toggleCompare(item)} onChoose={() => choosePlan(item)} />)}</div>{compare.length >= 2 ? <Button variant="outline" onClick={() => setCompareOpen(true)}>Comparar {compare.length} planes</Button> : null}</div>;
}
function PlanCard({ item, moneda, form, active, compared, onCompare, onChoose }) {
  const top = (item.coberturas || []).map((el) => ({ id: el.cobertura_id || el.id, nombre: el.nombre || el.coberturaDetailed?.[0]?.nombre, alcance: el.alcance })).filter((c) => c.nombre).slice(0, 6);
  const total = totalPlan(item, moneda, form);
  const perDay = convertedPrice(item, moneda);
  return <div className={`rounded-2xl border p-5 bg-white dark:bg-gray-950 ${active ? "border-teal-400 shadow-lg" : "border-gray-200 dark:border-gray-800"}`}><div className="flex items-start justify-between gap-3"><div><h3 className="text-lg font-black text-gray-900 dark:text-white">{item.plan.nombre}</h3><p className="text-xs text-gray-500">{item.proveedor?.nombrecomercial || item.plan.proveedor_nombre || "Proveedor"}</p></div>{item.plan.razonrecomendado || item.plan.recomendado === 1 ? <span className="rounded-full bg-teal-100 text-teal-800 px-2 py-1 text-[11px] font-bold">Sugerido</span> : null}</div><div className="mt-4 text-3xl font-black text-gray-900 dark:text-white">{money(total, moneda?.abrev)}</div><p className="mt-1 text-xs text-gray-500">{money(perDay, moneda?.abrev)} por día · {form.dias} días · {form.viajeros} viajero(s)</p><div className="mt-4 space-y-2">{top.map((c) => <div key={c.id} className="flex justify-between gap-3 text-sm"><span className="text-gray-700 dark:text-gray-200 truncate">{c.nombre}</span><span className="font-bold text-gray-900 dark:text-white text-right">{c.alcance || "Incluida"}</span></div>)}</div><div className="mt-5 flex gap-2"><Button className="flex-1 bg-accent-cos hover:bg-accent-2 text-white" onClick={onChoose}>{active ? "Seleccionado" : "Seleccionar"}</Button><Button variant="outline" onClick={onCompare}>{compared ? "Quitar" : "Comparar"}</Button></div></div>;
}

function TravelersStep({ form, setField, travelers, setTraveler, saving, onNext }) {
  function setTitular(index) {
    travelers.forEach((_, i) => setTraveler(i, "titular", i === index));
  }
  return <div className="space-y-6"><div className="flex justify-between items-center"><h2 className="font-black text-gray-900 dark:text-white">Viajeros ({travelers.length})</h2><p className="text-sm text-gray-500 dark:text-gray-400">{travelers.length === 1 ? "El único viajero será el titular." : "Selecciona cuál viajero será el titular."}</p></div>{travelers.map((t, i) => <div key={i} className="rounded-2xl border border-gray-200 dark:border-gray-800 p-4"><div className="mb-4 flex items-center justify-between gap-3"><div><h3 className="font-black text-gray-900 dark:text-white">Viajero {i + 1} {t.age ? <span className="ml-2 rounded-full bg-teal-50 px-2 py-1 text-xs text-teal-700">{t.age} años</span> : null}</h3><p className="text-xs text-gray-500">Completa identidad como en el flujo público.</p></div>{travelers.length === 1 ? <span className="rounded-full bg-teal-100 px-3 py-1 text-xs font-bold text-teal-700">Titular</span> : <Button type="button" variant={t.titular ? "default" : "outline"} onClick={() => setTitular(i)}>{t.titular ? "Titular" : "Marcar titular"}</Button>}</div><PersonFields data={t} set={(k, v) => setTraveler(i, k, v)} /></div>)}<div className="rounded-2xl border border-gray-200 dark:border-gray-800 p-4"><h3 className="font-black text-gray-900 dark:text-white mb-4">Contacto de emergencia</h3><div className="grid grid-cols-1 md:grid-cols-2 gap-4"><TextInput label="Nombre" value={form.contactoemergencia} onChange={(v) => setField("contactoemergencia", v)} /><TextInput label="Apellidos" value={form.apellidoemergencia} onChange={(v) => setField("apellidoemergencia", v)} /><TextInput label="Correo electrónico" type="email" value={form.emailemergencia} onChange={(v) => setField("emailemergencia", v)} /><QuoteField label="Teléfono"><PhoneInput value={form.telefonoemergencia} onChange={(v) => setField("telefonoemergencia", v)} defaultCountry="VE" geoLookup={false} /></QuoteField></div></div><div className="flex justify-end"><Button onClick={onNext} disabled={saving} className="bg-accent-cos hover:bg-accent-2 text-white">Guardar viajeros y continuar</Button></div></div>;
}
function PersonFields({ data, set }) { return <div className="grid grid-cols-1 md:grid-cols-3 gap-4"><TextInput label="Nombre" value={data.nombre} onChange={(v) => set("nombre", v)} /><TextInput label="Apellidos" value={data.apellido} onChange={(v) => set("apellido", v)} /><QuoteField label="Tipo documento"><DocumentTypeSelect value={data.tipodoc} onChange={(v) => set("tipodoc", v)} /></QuoteField><TextInput label="N° de documento" value={data.documento} onChange={(v) => set("documento", v)} /><QuoteField label="Género"><GenderSelect value={data.genero} onChange={(v) => set("genero", v)} /></QuoteField><QuoteField label="Fecha de nacimiento"><DateRangeInput mode="single" value={[data.nacimiento ? dateFromISO(data.nacimiento) : null, null]} onChange={(val) => set("nacimiento", toISO(val?.[0] || null))} placeholder="Fecha de nacimiento" maxDate={new Date()} minDate={null} /></QuoteField><TextInput label="Dirección" value={data.direccion} onChange={(v) => set("direccion", v)} /></div>; }

function PaymentStep({ payment, setPayment, uploadProof, saving, finishSale }) {
  return <div className="space-y-5"><SelectField label="Método de pago" value={payment.metodo} onChange={(v) => setPayment((p) => ({ ...p, metodo: v, referencia: "", link_pago: "", comprobante: null }))} items={[{ value: "transferencia", label: "Transferencia" }, { value: "tarjeta", label: "Link de tarjeta" }, { value: "paypal", label: "Link de PayPal" }]} /><div className="grid grid-cols-1 md:grid-cols-2 gap-4"><TextInput label="Monto" value={payment.monto} onChange={(v) => setPayment((p) => ({ ...p, monto: v }))} />{payment.metodo === "transferencia" ? <TextInput label="Número de referencia" value={payment.referencia} onChange={(v) => setPayment((p) => ({ ...p, referencia: v }))} /> : <TextInput label={`Link de pago ${payment.metodo === "paypal" ? "PayPal" : "tarjeta"}`} value={payment.link_pago} onChange={(v) => setPayment((p) => ({ ...p, link_pago: v }))} />}</div>{payment.metodo === "transferencia" ? <Field label="Comprobante PDF o imagen"><Input type="file" accept="image/*,application/pdf" onChange={(e) => uploadProof(e.target.files?.[0])} />{payment.comprobante?.url ? <p className="mt-2 text-sm font-bold text-teal-700">Comprobante cargado: {payment.comprobante.originalname}</p> : null}</Field> : <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">Envía el link al cliente por tu canal operativo. Al finalizar quedará registrado como referencia del pago.</div>}<label className="flex items-center gap-2 text-sm"><Checkbox checked={payment.enviar_voucher} onCheckedChange={(v) => setPayment((p) => ({ ...p, enviar_voucher: Boolean(v) }))} /> Enviar voucher PDF al titular al finalizar</label><div className="flex justify-end"><Button onClick={finishSale} disabled={saving} className="bg-accent-cos hover:bg-accent-2 text-white">Finalizar venta</Button></div></div>;
}

function ConfirmStep({ cotizacionId, form, voucher, token }) {
  return <div className="space-y-5"><div className="rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-900/40 p-5"><h2 className="text-xl font-black text-emerald-900 dark:text-emerald-100">Cotización procesada</h2><p className="mt-2 text-sm text-emerald-800 dark:text-emerald-200">Voucher {voucher?.codigo || form.voucher_id || "generado"}</p></div><div className="flex flex-col md:flex-row gap-3"><a className="btn bg-accent-cos hover:bg-accent-2 text-white justify-center" href={api.voucherPdfUrl(cotizacionId)} target="_blank" rel="noreferrer">Descargar PDF</a><Button variant="outline" onClick={() => api.sendVoucherByCotizacion(token, cotizacionId, form.emailcp).then(() => notifySuccess("Voucher reenviado")).catch((e) => notifyError(e, "No se pudo reenviar el voucher"))}>Reenviar voucher</Button><Link to="/cotizaciones/nueva" className="btn border-gray-200 dark:border-gray-700 justify-center">Nueva cotización</Link></div></div>;
}

function CompareModal({ items, onClose }) {
  const normalized = items.map((item) => ({
    item,
    coverages: (item.coberturas || []).map((c) => ({ id: c.cobertura_id || c.id, name: c.nombre || c.coberturaDetailed?.[0]?.nombre, alcance: c.alcance })).filter((c) => c.id && c.name),
  }));
  const coverages = Array.from(new Map(normalized.flatMap((p) => p.coverages.map((c) => [c.id, c.name]))).entries());
  return <div className="fixed inset-0 z-[9999] bg-black/50 p-4 flex items-center justify-center"><div className="w-full max-w-6xl max-h-[90vh] overflow-auto rounded-3xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-xl"><div className="p-5 border-b border-gray-200 dark:border-gray-800 flex justify-between items-center"><h2 className="text-xl font-black text-gray-900 dark:text-white">Comparación de planes</h2><Button variant="outline" onClick={onClose}>Cerrar</Button></div><div className="p-5 overflow-x-auto"><table className="w-full text-sm"><thead><tr><th className="text-left p-3">Cobertura</th>{items.map((i) => <th key={i.plan.id} className="text-left p-3 min-w-56"><div className="font-black">{i.plan.nombre}</div></th>)}</tr></thead><tbody>{coverages.map(([id, name]) => <tr key={id} className="border-t border-gray-100 dark:border-gray-800"><td className="p-3 font-bold">{name}</td>{normalized.map(({ item, coverages: covs }) => { const c = covs.find((x) => x.id === id); return <td key={`${item.plan.id}-${id}`} className="p-3">{c?.alcance || (c ? "Incluida" : "-")}</td>; })}</tr>)}</tbody></table></div></div></div>;
}
