import React, { useEffect, useMemo, useRef, useState } from "react";

export default function DocumentTypeSelect({
  value = "",
  onChange,
  placeholder = "Tipo de documento",
  title = "TIPO DE DOCUMENTO",
  error = false,
  disabled = false,
  className = "",
}) {
  const wrapRef = useRef(null);
  const [open, setOpen] = useState(false);

  const options = useMemo(
    () => [
      { value: "documentoIdentidad", label: "Documento de identidad" },
      { value: "pasaporte", label: "Pasaporte" },
      { value: "juridico", label: "Jurídico" },
    ],
    [],
  );

  const selectedLabel = useMemo(() => {
    const found = options.find((o) => o.value === value);
    return found ? found.label : "";
  }, [value, options]);

  // Cerrar al click fuera + ESC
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

  // 🔥 CLAVE: cuando abre, sube el card padre y quita el recorte
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;

    const card = wrap.closest(".vx-card"); // tu card principal de Viajeros
    if (!card) return;

    if (open) card.classList.add("vx-card--selectOpen");
    else card.classList.remove("vx-card--selectOpen");

    return () => card.classList.remove("vx-card--selectOpen");
  }, [open]);

  const displayText = selectedLabel || placeholder;

  return (
    <div
      ref={wrapRef}
      className={`asi-wrap ${className} ${open ? "is-open" : ""} ${
        disabled ? "asi-disabled" : ""
      }`}
    >
      <button
        type="button"
        className={`asi-inputBtn ${selectedLabel ? "has-value" : ""} ${
          error ? "asi-error" : ""
        }`}
        onClick={() => !disabled && setOpen((v) => !v)}
        disabled={disabled}
        aria-expanded={open ? "true" : "false"}
        title={displayText}
      >
        <span className="asi-text">{displayText}</span>
      </button>

      {open && (
        <div className="asi-popover">
          <div className="asi-panel" role="listbox">
            <div className="asi-head">
              <div className="asi-title">{title}</div>
            </div>

            {/* SINGLE SELECT real: click = selecciona y cierra */}
            <div className="asi-list">
              {options.map((opt) => {
                const active = value === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    className={`asi-item ${active ? "is-active" : ""}`}
                    onClick={() => {
                      onChange?.(opt.value);
                      setOpen(false);
                    }}
                    role="option"
                    aria-selected={active ? "true" : "false"}
                  >
                    <span className="asi-itemLabel">{opt.label}</span>
                    <span className={`asi-check ${active ? "on" : ""}`}>
                      {active ? "●" : ""}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="asi-footer">
              <button
                type="button"
                className="asi-ghost"
                onClick={() => {
                  onChange?.("");
                  setOpen(false);
                }}
              >
                Limpiar
              </button>

              <div className="asi-actions">
                <button
                  type="button"
                  className="asi-ghost"
                  onClick={() => setOpen(false)}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  className="asi-ok"
                  onClick={() => setOpen(false)}
                >
                  OK
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
