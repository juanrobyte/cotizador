import React, { useEffect, useMemo, useRef, useState } from "react";

function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
function typeLabel(age) { const a = Number(age); if (!Number.isFinite(a)) return ""; if (a < 18) return "Menor"; if (a >= 60) return "Adulto mayor"; return "Adulto"; }
function makePassengers(count) { return Array.from({ length: count }, (_, i) => ({ id: `${Date.now()}_${i}_${Math.random().toString(16).slice(2)}`, age: "" })); }

export default function TravellersInput({ value, onChange, placeholder = "¿CUÁNTOS VIAJAN?", min = 1, max = 12 }) {
  const wrapRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const passengers = value?.passengers || [];
  const [draft, setDraft] = useState(() => ({ passengers: passengers.length ? passengers : makePassengers(min) }));

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(max-width: 680px)");
    const onMq = () => setIsMobile(!!mq.matches);
    onMq(); mq.addEventListener?.("change", onMq) || mq.addListener(onMq);
    return () => mq.removeEventListener?.("change", onMq) || mq.removeListener(onMq);
  }, []);
  useEffect(() => {
    if (!open) return;
    const onDown = (e) => { if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown); document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);
  useEffect(() => { if (open) setDraft({ passengers: (passengers.length ? passengers : makePassengers(min)).map((p) => ({ ...p })) }); }, [open]);

  const count = draft.passengers.length;
  const summary = useMemo(() => {
    const n = passengers.length;
    if (!n) return "";
    const adults = passengers.filter((p) => Number(p.age) >= 18 && Number(p.age) < 60).length;
    const seniors = passengers.filter((p) => Number(p.age) >= 60).length;
    const minors = passengers.filter((p) => Number(p.age) < 18).length;
    return [`${n} viajero${n === 1 ? "" : "s"}`, adults ? `${adults} adulto${adults === 1 ? "" : "s"}` : "", seniors ? `${seniors} adulto${seniors === 1 ? " mayor" : "s mayores"}` : "", minors ? `${minors} menor${minors === 1 ? "" : "es"}` : ""].filter(Boolean).join(" · ");
  }, [passengers]);

  function setPassengerCount(nextCount) {
    const c = clamp(nextCount, min, max);
    setDraft((d) => {
      const arr = [...d.passengers];
      if (c > arr.length) return { passengers: [...arr, ...makePassengers(c - arr.length)] };
      if (c < arr.length) return { passengers: arr.slice(0, c) };
      return d;
    });
  }
  function updateAge(id, age) { const cleaned = age === "" ? "" : String(clamp(Number(age), 0, 120)); setDraft((d) => ({ passengers: d.passengers.map((p) => p.id === id ? { ...p, age: cleaned } : p) })); }
  function removePassenger(id) { setDraft((d) => ({ passengers: d.passengers.filter((p) => p.id !== id).length ? d.passengers.filter((p) => p.id !== id) : makePassengers(min) })); }
  const allHaveAge = draft.passengers.every((p) => p.age !== "" && Number(p.age) >= 0);
  function ok() { if (!allHaveAge) return; onChange?.({ passengers: draft.passengers.map((p) => ({ ...p })) }); setOpen(false); }

  const Panel = <div className={`trv-panel ${isMobile ? "is-mobile" : ""}`}><div className="trv-head"><div className="trv-title">Viajeros</div><div className="trv-sub">Selecciona cuántos viajan y la edad de cada uno.</div></div><div className="trv-count"><div className="trv-countLabel">Cantidad</div><div className="trv-stepper"><button type="button" className="trv-step" onClick={() => setPassengerCount(count - 1)}>−</button><div className="trv-num">{count}</div><button type="button" className="trv-step" onClick={() => setPassengerCount(count + 1)}>+</button></div><div className="trv-hint">Min {min} · Max {max}</div></div><div className="trv-list">{draft.passengers.map((p, idx) => { const label = typeLabel(p.age); return <div className="trv-row" key={p.id}><div className="trv-left"><div className="trv-pax">Pasajero {idx + 1}</div><div className={`trv-badge ${label ? "has" : ""}`}>{label || "—"}</div></div><div className="trv-right"><div className="trv-ageWrap"><span className="trv-ageLbl">Edad</span><input className="trv-age" inputMode="numeric" pattern="[0-9]*" placeholder="0" value={p.age} onChange={(e) => updateAge(p.id, e.target.value)} /></div><button type="button" className="trv-trash" onClick={() => removePassenger(p.id)} title="Eliminar">×</button></div></div>; })}</div><div className="trv-footer"><button type="button" className="trv-ghost" onClick={() => setDraft({ passengers: makePassengers(min) })}>Limpiar</button><div className="trv-actions"><button type="button" className="trv-ghost" onClick={() => setOpen(false)}>Cancelar</button><button type="button" className={`trv-ok ${allHaveAge ? "" : "is-disabled"}`} disabled={!allHaveAge} onClick={ok}>OK</button></div></div></div>;
  return <div className="trv-wrap" ref={wrapRef}><button type="button" className={`trv-inputBtn ${open ? "is-open" : ""}`} onClick={() => setOpen((v) => !v)}><span className={`trv-text ${summary ? "has-value" : ""}`}>{summary || placeholder}</span></button>{open && !isMobile ? <div className="trv-popover">{Panel}</div> : null}{open && isMobile ? <div className="trv-overlay" role="dialog" aria-modal="true"><div className="trv-sheet">{Panel}</div></div> : null}</div>;
}
