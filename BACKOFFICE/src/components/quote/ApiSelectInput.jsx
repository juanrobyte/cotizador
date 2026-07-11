import React, { useEffect, useMemo, useRef, useState } from "react";

export default function ApiSelectInput({ options = [], value = null, onChange, placeholder = "SELECCIONAR", multiple = false, disabled = false }) {
  const wrapRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [q, setQ] = useState("");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(max-width: 680px)");
    const onMq = () => setIsMobile(!!mq.matches);
    onMq();
    mq.addEventListener?.("change", onMq) || mq.addListener(onMq);
    return () => mq.removeEventListener?.("change", onMq) || mq.removeListener(onMq);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => { if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);

  const selectedSet = useMemo(() => multiple ? new Set(Array.isArray(value) ? value.map(String) : []) : new Set(value ? [String(value)] : []), [value, multiple]);
  const selectedLabels = useMemo(() => {
    const map = new Map(options.map((o) => [String(o.value), o.label]));
    return Array.from(selectedSet).map((v) => map.get(String(v)) || String(v));
  }, [options, selectedSet]);
  const displayText = !selectedLabels.length ? placeholder : !multiple || selectedLabels.length === 1 ? selectedLabels[0] : `${selectedLabels.length} destinos seleccionados`;
  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return query ? options.filter((o) => String(o.label || "").toLowerCase().includes(query)) : options;
  }, [q, options]);

  function toggleValue(v) {
    if (disabled) return;
    const sv = String(v);
    if (!multiple) { onChange?.(sv); setOpen(false); return; }
    const next = new Set(selectedSet);
    if (next.has(sv)) next.delete(sv); else next.add(sv);
    onChange?.(Array.from(next));
  }

  function clearAll() { onChange?.(multiple ? [] : null); }

  const Panel = (
    <div className={`asi-panel ${isMobile ? "is-mobile" : ""}`}>
      <div className="asi-head"><div className="asi-title">{placeholder}</div><input className="asi-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar..." /></div>
      {multiple && selectedSet.size > 0 ? <div className="asi-chips">{options.filter((o) => selectedSet.has(String(o.value))).slice(0, 8).map((o) => <button type="button" key={o.value} className="asi-chip" onClick={() => toggleValue(o.value)}>{o.label} <span className="asi-chipX">x</span></button>)}</div> : null}
      <div className="asi-list">{filtered.map((o) => { const active = selectedSet.has(String(o.value)); return <button key={o.value} type="button" className={`asi-item ${active ? "is-active" : ""}`} onClick={() => toggleValue(o.value)}><span className="asi-itemLabel">{o.label}{o.code ? <span className="asi-badge">{o.code}</span> : null}</span>{multiple ? <span className={`asi-check ${active ? "on" : ""}`}>{active ? "✓" : ""}</span> : null}</button>; })}</div>
      <div className="asi-footer"><button type="button" className="asi-ghost" onClick={clearAll}>Limpiar</button><div className="asi-actions"><button type="button" className="asi-ghost" onClick={() => setOpen(false)}>Cancelar</button><button type="button" className="asi-ok" onClick={() => setOpen(false)}>OK</button></div></div>
    </div>
  );

  return <div className="asi-wrap" ref={wrapRef}><button type="button" className={`asi-inputBtn ${selectedLabels.length ? "has-value" : ""}`} onClick={() => !disabled && setOpen((v) => !v)} disabled={disabled} title={displayText}><span className="asi-text">{displayText}</span></button>{open && !isMobile ? <div className="asi-popover">{Panel}</div> : null}{open && isMobile ? <div className="asi-overlay" role="dialog" aria-modal="true"><div className="asi-sheet">{Panel}</div></div> : null}</div>;
}

export function mapPaisesToOptions(rows = []) {
  return (rows || []).filter((r) => Number(r.status) === 1 && Number(r.cotizador ?? 1) === 1).map((r) => ({ value: String(r.id), label: r.nombre, code: r.codigo, raw: r }));
}
