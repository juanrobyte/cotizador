import React, { useEffect, useMemo, useRef, useState } from "react";

function pad2(n) { return String(n).padStart(2, "0"); }
function startOfDay(d) { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; }
function sameDay(a, b) { return !!a && !!b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); }
function inRange(d, a, b) { if (!d || !a || !b) return false; const t = startOfDay(d).getTime(); const ta = startOfDay(a).getTime(); const tb = startOfDay(b).getTime(); return t >= Math.min(ta, tb) && t <= Math.max(ta, tb); }
function formatDDMMYYYY(d) { return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`; }
const DOW = ["Lu", "Ma", "Mi", "Ju", "Vi", "Sa", "Do"];
const MONTHS_ES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
function buildMonthGrid(viewDate) { const y = viewDate.getFullYear(); const m = viewDate.getMonth(); const first = new Date(y, m, 1); const last = new Date(y, m + 1, 0); const firstDow = (first.getDay() + 6) % 7; const cells = []; for (let i = 0; i < firstDow; i++) cells.push(null); for (let d = 1; d <= last.getDate(); d++) cells.push(new Date(y, m, d)); while (cells.length % 7 !== 0) cells.push(null); const rows = []; for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7)); return rows; }

export default function DateRangeInput({ value = [null, null], onChange, minDate = null, maxDate = null, mode = "range", placeholder = "¿CUÁNDO VIAJAS?", character = " - " }) {
  const wrapRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [viewDate, setViewDate] = useState(() => startOfDay(new Date()));
  const [hoverDate, setHoverDate] = useState(null);
  const [start, end] = value || [null, null];
  const isSingle = mode === "single";
  const min = useMemo(() => minDate ? startOfDay(minDate) : null, [minDate]);
  const max = useMemo(() => maxDate ? startOfDay(maxDate) : null, [maxDate]);
  const minY = isSingle ? (min ? min.getFullYear() : (max ? max.getFullYear() : new Date().getFullYear()) - 120) : (min ? min.getFullYear() : new Date().getFullYear());
  const maxY = isSingle ? (max ? max.getFullYear() : new Date().getFullYear()) : (max ? max.getFullYear() : new Date().getFullYear() + 6);
  const years = useMemo(() => { const arr = []; for (let y = maxY; y >= minY; y--) arr.push(y); return arr; }, [minY, maxY]);

  useEffect(() => { if (typeof window === "undefined") return; const mq = window.matchMedia("(max-width: 680px)"); const onMq = () => setIsMobile(!!mq.matches); onMq(); mq.addEventListener?.("change", onMq) || mq.addListener(onMq); return () => mq.removeEventListener?.("change", onMq) || mq.removeListener(onMq); }, []);
  useEffect(() => { if (!open) return; const onDown = (e) => { if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false); }; const onKey = (e) => { if (e.key === "Escape") setOpen(false); }; document.addEventListener("mousedown", onDown); document.addEventListener("keydown", onKey); return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); }; }, [open]);
  useEffect(() => { if (open) { const base = start ? startOfDay(start) : startOfDay(new Date()); setViewDate(new Date(base.getFullYear(), base.getMonth(), 1)); setHoverDate(null); } }, [open]);

  const displayText = isSingle ? (start ? formatDDMMYYYY(start) : "") : start && end ? `${formatDDMMYYYY(start)}${character}${formatDDMMYYYY(end)}` : start ? `${formatDDMMYYYY(start)}${character}...` : "";
  function canPick(d) { if (!d) return false; const t = startOfDay(d).getTime(); if (min && t < min.getTime()) return false; if (max && t > max.getTime()) return false; return true; }
  function onPickDay(d) { if (!d || !canPick(d)) return; if (isSingle) { onChange?.([startOfDay(d), null]); return; } if (!start || (start && end)) { onChange?.([startOfDay(d), null]); return; } const s = startOfDay(start); const x = startOfDay(d); onChange?.(x.getTime() < s.getTime() ? [x, s] : [s, x]); }
  const previewEnd = isSingle || !start || end || !hoverDate || !canPick(hoverDate) ? null : startOfDay(hoverDate);
  const rows = useMemo(() => buildMonthGrid(viewDate), [viewDate]);
  const okEnabled = isSingle ? !!start : !!(start && end);
  const Panel = <div className={`drp-panel ${isMobile ? "is-mobile" : ""}`}><div className="drp-head"><button type="button" className="drp-nav" onClick={() => setViewDate((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))}>‹</button><div className="drp-monthPick"><select className="drp-sel" value={viewDate.getMonth()} onChange={(e) => setViewDate((d) => new Date(d.getFullYear(), Number(e.target.value), 1))}>{MONTHS_ES.map((m, i) => <option key={m} value={i}>{m}</option>)}</select><select className="drp-sel" value={viewDate.getFullYear()} onChange={(e) => setViewDate((d) => new Date(Number(e.target.value), d.getMonth(), 1))}>{years.map((y) => <option key={y} value={y}>{y}</option>)}</select></div><button type="button" className="drp-nav" onClick={() => setViewDate((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))}>›</button></div><div className="drp-dow">{DOW.map((d) => <div key={d} className="drp-dowCell">{d}</div>)}</div><div className="drp-grid">{rows.map((row, ri) => <div className="drp-row" key={ri}>{row.map((d, ci) => { const disabled = !d || !canPick(d); const isStart = d && start && sameDay(d, start); const isEnd = d && end && sameDay(d, end); const isIn = d && (inRange(d, start, end) || inRange(d, start, previewEnd)); return <button key={ci} type="button" disabled={disabled} onMouseEnter={() => d && setHoverDate(d)} onClick={() => onPickDay(d)} className={`drp-cell ${disabled ? "is-disabled" : ""} ${d && sameDay(d, new Date()) ? "is-today" : ""} ${isIn ? "is-inrange" : ""} ${isStart ? "is-start" : ""} ${isEnd ? "is-end" : ""}`}>{d ? d.getDate() : ""}</button>; })}</div>)}</div><div className="drp-footer"><button type="button" className="drp-ghost" onClick={() => onChange?.([null, null])}>Limpiar</button><div className="drp-actions"><button type="button" className="drp-ghost" onClick={() => setOpen(false)}>Cancelar</button><button type="button" className={`drp-ok ${okEnabled ? "" : "is-disabled"}`} disabled={!okEnabled} onClick={() => setOpen(false)}>OK</button></div></div></div>;
  return <div className="drp-wrap" ref={wrapRef}><button type="button" className="drp-inputBtn" onClick={() => setOpen((v) => !v)}><span className={`drp-text ${displayText ? "has-value" : ""}`}>{displayText || placeholder}</span></button>{open && !isMobile ? <div className="drp-popover">{Panel}</div> : null}{open && isMobile ? <div className="drp-overlay" role="dialog" aria-modal="true"><div className="drp-sheet">{Panel}</div></div> : null}</div>;
}
