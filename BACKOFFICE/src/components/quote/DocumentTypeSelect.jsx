import React, { useEffect, useMemo, useRef, useState } from "react";

export default function DocumentTypeSelect({ value = "", onChange, placeholder = "Tipo de documento", title = "TIPO DE DOCUMENTO" }) {
  const wrapRef = useRef(null);
  const [open, setOpen] = useState(false);
  const options = useMemo(() => [
    { value: "documentoIdentidad", label: "Documento de identidad" },
    { value: "pasaporte", label: "Pasaporte" },
    { value: "juridico", label: "Jurídico" },
  ], []);
  const selectedLabel = options.find((o) => o.value === value)?.label || "";
  useEffect(() => { if (!open) return; const onDown = (e) => { if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false); }; document.addEventListener("mousedown", onDown); return () => document.removeEventListener("mousedown", onDown); }, [open]);
  return <div ref={wrapRef} className="asi-wrap"><button type="button" className={`asi-inputBtn ${selectedLabel ? "has-value" : ""}`} onClick={() => setOpen((v) => !v)}><span className="asi-text">{selectedLabel || placeholder}</span></button>{open ? <div className="asi-popover"><div className="asi-panel"><div className="asi-head"><div className="asi-title">{title}</div></div><div className="asi-list">{options.map((opt) => <button key={opt.value} type="button" className={`asi-item ${value === opt.value ? "is-active" : ""}`} onClick={() => { onChange?.(opt.value); setOpen(false); }}><span className="asi-itemLabel">{opt.label}</span><span className={`asi-check ${value === opt.value ? "on" : ""}`}>{value === opt.value ? "●" : ""}</span></button>)}</div></div></div> : null}</div>;
}
