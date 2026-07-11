function hasValue(value) {
  return value !== undefined && value !== null && String(value).trim() !== "";
}

function hasPositive(value) {
  return Number(value || 0) > 0;
}

export function getCotizacionStep(c = {}) {
  if (!hasPositive(c.id)) return "draft";
  if (!hasPositive(c.plane_id)) return "plan";
  if (!hasValue(c.nombrecp) || !hasValue(c.apellidocp) || !hasValue(c.documentocp)) return "titular";
  if (!hasPositive(c.pago_id)) return "pago";
  if (!hasPositive(c.voucher_id)) return "voucher";
  return "completed";
}

export function formatCotizacionStatus(c = {}) {
  const step = getCotizacionStep(c);
  const labels = {
    draft: "Borrador",
    plan: "Pendiente de plan",
    titular: "Faltan datos del titular",
    pago: "Pendiente de pago",
    voucher: "Listo para emitir voucher",
    completed: "Venta completada",
  };
  return labels[step] || "En proceso";
}

export function formatPagoStatus(p = {}) {
  if (Number(p.status) === 0) return "Pago anulado";
  if (hasPositive(p.id)) return "Pago confirmado";
  return "Pendiente de pago";
}

export function formatVoucherStatus(v = {}) {
  if (Number(v.status) === 0 || Number(v.status2) === 0 || hasValue(v.anulacion)) return "Voucher anulado";
  if (hasPositive(v.id) && Number(v.enviado) === 1) return "Voucher enviado";
  if (hasPositive(v.id)) return "Voucher emitido";
  return "Sin voucher";
}

export function getStepPath(c = {}) {
  return `/cotizaciones/${c.id}/continuar`;
}

export function statusBadgeClass(status) {
  const s = String(status || "").toLowerCase();
  if (s.includes("complet") || s.includes("confirm") || s.includes("enviado")) {
    return "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-200";
  }
  if (s.includes("pendiente") || s.includes("faltan") || s.includes("listo")) {
    return "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-200";
  }
  if (s.includes("anulado")) {
    return "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-200";
  }
  return "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200";
}
