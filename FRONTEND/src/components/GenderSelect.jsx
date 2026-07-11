import React, { useEffect, useMemo, useRef, useState } from "react";

export default function GenderSelect({
  value = "",
  onChange,
  placeholder = "Género",
  title = "GÉNERO",
  error = false,
  disabled = false,
  className = "",
}) {
  const wrapRef = useRef(null);
  const [open, setOpen] = useState(false);

  const options = useMemo(
    () => [
      { value: "M", label: "Masculino" },
      { value: "F", label: "Femenino" },
      { value: "X", label: "Otro / Prefiero no decir" },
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

  // cuando abre, sube el card padre y quita el recorte
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;

    const card = wrap.closest(".vx-card");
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

            {/* NO "Limpiar" porque género NO es opcional */}
            <div className="asi-footer">
              <div className="asi-actions" style={{ marginLeft: "auto" }}>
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
