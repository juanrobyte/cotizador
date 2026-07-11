import React, { useEffect, useMemo, useRef, useState } from "react";

function guessLabel(obj) {
  if (!obj) return "";
  return (
    obj.nombre ||
    obj.name ||
    obj.pais ||
    obj.title ||
    obj.descripcion ||
    obj.descripcion_es ||
    obj.label ||
    ""
  );
}

export default function ApiSelectInput({
  options = [], // [{ value, label, raw }]
  value = null, // single: value | null, multi: array of values
  onChange,
  placeholder = "SELECCIONAR",
  multiple = false,
  disabled = false,
}) {
  const wrapRef = useRef(null);

  const [open, setOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [q, setQ] = useState("");

  // Detect mobile
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(max-width: 680px)");
    const onMq = () => setIsMobile(!!mq.matches);
    onMq();
    if (mq.addEventListener) mq.addEventListener("change", onMq);
    else mq.addListener(onMq);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener("change", onMq);
      else mq.removeListener(onMq);
    };
  }, []);

  // Close outside + ESC
  useEffect(() => {
    if (!open) return;

    const onDown = (e) => {
      const w = wrapRef.current;
      if (!w) return;
      if (!w.contains(e.target)) setOpen(false);
    };

    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const selectedSet = useMemo(() => {
    if (!multiple) return new Set(value ? [value] : []);
    return new Set(Array.isArray(value) ? value : []);
  }, [value, multiple]);

  const selectedLabels = useMemo(() => {
    if (!selectedSet.size) return [];
    const map = new Map(options.map((o) => [o.value, o.label]));
    return Array.from(selectedSet).map((v) => map.get(v) || String(v));
  }, [options, selectedSet]);

  const displayText = useMemo(() => {
    if (!selectedLabels.length) return placeholder;
    if (!multiple) return selectedLabels[0];
    if (selectedLabels.length === 1) return selectedLabels[0];
    return `${selectedLabels.length} destinos seleccionados`;
  }, [selectedLabels, multiple, placeholder]);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) return options;
    return options.filter((o) => o.label.toLowerCase().includes(query));
  }, [q, options]);

  const toggleValue = (v) => {
    if (disabled) return;

    if (!multiple) {
      onChange?.(v);
      setOpen(false);
      return;
    }

    const next = new Set(selectedSet);
    if (next.has(v)) next.delete(v);
    else next.add(v);

    onChange?.(Array.from(next));
  };

  const removeValue = (v) => {
    if (!multiple) {
      onChange?.(null);
      return;
    }
    const next = new Set(selectedSet);
    next.delete(v);
    onChange?.(Array.from(next));
  };

  const clearAll = () => {
    onChange?.(multiple ? [] : null);
  };

  const ok = () => setOpen(false);
  const cancel = () => setOpen(false);

  const Panel = (
    <div className={`asi-panel ${isMobile ? "is-mobile" : ""}`}>
      <div className="asi-head">
        <div className="asi-title">{placeholder}</div>

        <input
          className="asi-search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar..."
        />
      </div>

      {/* Chips seleccionados (solo multi) */}
      {multiple && selectedSet.size > 0 && (
        <div className="asi-chips">
          {options
            .filter((o) => selectedSet.has(o.value))
            .slice(0, 8)
            .map((o) => (
              <button
                type="button"
                key={o.value}
                className="asi-chip"
                onClick={() => removeValue(o.value)}
                title="Quitar"
              >
                {o.label} <span className="asi-chipX">✕</span>
              </button>
            ))}
          {selectedSet.size > 8 && (
            <span className="asi-chipMore">+{selectedSet.size - 8} más</span>
          )}
        </div>
      )}

      <div className="asi-list">
        {filtered.map((o) => {
          const active = selectedSet.has(o.value);
          return (
            <button
              key={o.value}
              type="button"
              className={`asi-item ${active ? "is-active" : ""}`}
              onClick={() => toggleValue(o.value)}
            >
              <span className="asi-itemLabel">
                {o.label}
                {o.code && <span className="asi-badge">{o.code}</span>}
              </span>
              {multiple ? (
                <span className={`asi-check ${active ? "on" : ""}`}>
                  {active ? "✓" : ""}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      <div className="asi-footer">
        <button type="button" className="asi-ghost" onClick={clearAll}>
          Limpiar
        </button>

        <div className="asi-actions">
          <button type="button" className="asi-ghost" onClick={cancel}>
            Cancelar
          </button>
          <button type="button" className="asi-ok" onClick={ok}>
            OK
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="asi-wrap" ref={wrapRef}>
      {/* “Input” integrado al pill */}
      <button
        type="button"
        className={`asi-inputBtn ${!selectedLabels.length ? "" : "has-value"}`}
        onClick={() => !disabled && setOpen((v) => !v)}
        disabled={disabled}
        title={displayText}
      >
        <span className="asi-text">{displayText}</span>
      </button>

      {open && !isMobile && <div className="asi-popover">{Panel}</div>}

      {open && isMobile && (
        <div className="asi-overlay" role="dialog" aria-modal="true">
          <div className="asi-sheet">{Panel}</div>
        </div>
      )}
    </div>
  );
}

/**
 * Helper opcional: si tu API no viene ya mapeada, usa esto en Home.jsx
 * para convertir rows -> options.
 */
export function mapPaisesToOptions(rows = []) {
  return (rows || [])
    .filter((r) => Number(r.status) === 1 && Number(r.cotizador ?? 1) === 1)
    .map((r) => ({
      value: r.id,
      label: r.nombre, // Español
      code: r.codigo, // ISO3 (VEN, USA...)
      raw: r,
    }));
}
