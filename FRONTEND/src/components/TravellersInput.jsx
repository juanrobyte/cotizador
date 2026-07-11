import React, { useEffect, useMemo, useRef, useState } from "react";

function clamp(n, a, b) {
  return Math.max(a, Math.min(b, n));
}
function typeLabel(age) {
  const a = Number(age);
  if (!Number.isFinite(a)) return "";
  if (a < 18) return "Menor";
  if (a >= 60) return "Adulto mayor";
  return "Adulto";
}
function makePassengers(count) {
  return Array.from({ length: count }, (_, i) => ({
    id: `${Date.now()}_${i}_${Math.random().toString(16).slice(2)}`,
    age: "",
  }));
}

export default function TravellersInput({
  value,
  onChange,
  placeholder = "¿CUÁNTOS VIAJAN?",
  min = 1,
  max = 10,
}) {
  const wrapRef = useRef(null);

  const [open, setOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  // valor controlado: { passengers: [{id, age}] }
  const passengers = value?.passengers || [];

  // estado "temporal" para Cancelar/OK
  const [draft, setDraft] = useState(() => ({
    passengers: passengers.length ? passengers : makePassengers(min),
  }));

  // detectar mobile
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

  // cerrar al click afuera + ESC (desktop / general)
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

  // al abrir: sincroniza draft con value actual
  useEffect(() => {
    if (!open) return;
    const base = passengers.length ? passengers : makePassengers(min);
    setDraft({ passengers: base.map((p) => ({ ...p })) });
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const count = draft.passengers.length;

  const summary = useMemo(() => {
    const n = passengers.length;
    if (!n) return "";
    const adults = passengers.filter((p) => Number(p.age) >= 18 && Number(p.age) < 60).length;
    const seniors = passengers.filter((p) => Number(p.age) >= 60).length;
    const minors = passengers.filter((p) => Number(p.age) < 18).length;

    const parts = [];
    parts.push(`${n} viajero${n === 1 ? "" : "s"}`);
    if (adults) parts.push(`${adults} adulto${adults === 1 ? "" : "s"}`);
    if (seniors) parts.push(`${seniors} adulto${seniors === 1 ? " mayor" : "s mayores"}`);
    if (minors) parts.push(`${minors} menor${minors === 1 ? "" : "es"}`);
    return parts.join(" · ");
  }, [passengers]);

  const setPassengerCount = (nextCount) => {
    const c = clamp(nextCount, min, max);
    setDraft((d) => {
      const arr = [...d.passengers];
      if (c > arr.length) {
        const add = makePassengers(c - arr.length);
        return { passengers: [...arr, ...add] };
      }
      if (c < arr.length) {
        return { passengers: arr.slice(0, c) };
      }
      return d;
    });
  };

  const removePassenger = (id) => {
    setDraft((d) => {
      const next = d.passengers.filter((p) => p.id !== id);
      return { passengers: next.length ? next : makePassengers(min) };
    });
  };

  const updateAge = (id, age) => {
    const cleaned = age === "" ? "" : String(clamp(Number(age), 0, 120));
    setDraft((d) => ({
      passengers: d.passengers.map((p) => (p.id === id ? { ...p, age: cleaned } : p)),
    }));
  };

  const clear = () => setDraft({ passengers: makePassengers(min) });

  const cancel = () => setOpen(false);

  const ok = () => {
    // opcional: validar que todos tengan edad
    // si quieres permitir vacío, quita esto
    const allHaveAge = draft.passengers.every((p) => p.age !== "" && Number(p.age) >= 0);
    if (!allHaveAge) return;

    onChange?.({ passengers: draft.passengers.map((p) => ({ ...p })) });
    setOpen(false);
  };

  const allHaveAge = draft.passengers.every((p) => p.age !== "" && Number(p.age) >= 0);

  const Panel = (
    <div className={`trv-panel ${isMobile ? "is-mobile" : ""}`}>
      <div className="trv-head">
        <div className="trv-title">Viajeros</div>
        <div className="trv-sub">Selecciona cuántos viajan y la edad de cada uno.</div>
      </div>

      <div className="trv-count">
        <div className="trv-countLabel">Cantidad</div>
        <div className="trv-stepper" role="group" aria-label="Cantidad de viajeros">
          <button type="button" className="trv-step" onClick={() => setPassengerCount(count - 1)}>
            −
          </button>
          <div className="trv-num">{count}</div>
          <button type="button" className="trv-step" onClick={() => setPassengerCount(count + 1)}>
            +
          </button>
        </div>
        <div className="trv-hint">
          Min {min} · Max {max}
        </div>
      </div>

      <div className="trv-list">
        {draft.passengers.map((p, idx) => {
          const label = typeLabel(p.age);
          return (
            <div className="trv-row" key={p.id}>
              <div className="trv-left">
                <div className="trv-pax">Pasajero {idx + 1}</div>
                <div className={`trv-badge ${label ? "has" : ""}`}>{label || "—"}</div>
              </div>

              <div className="trv-right">
                <div className="trv-ageWrap">
                  <span className="trv-ageLbl">Edad</span>
                  <input
                    className="trv-age"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    placeholder="0"
                    value={p.age}
                    onChange={(e) => updateAge(p.id, e.target.value)}
                  />
                </div>

                <button
                  type="button"
                  className="trv-trash"
                  onClick={() => removePassenger(p.id)}
                  aria-label="Eliminar pasajero"
                  title="Eliminar"
                >
                  🗑️
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="trv-footer">
        <button type="button" className="trv-ghost" onClick={clear}>
          Limpiar
        </button>

        <div className="trv-actions">
          <button type="button" className="trv-ghost" onClick={cancel}>
            Cancelar
          </button>
          <button
            type="button"
            className={`trv-ok ${allHaveAge ? "" : "is-disabled"}`}
            onClick={ok}
            disabled={!allHaveAge}
            title={!allHaveAge ? "Completa la edad de todos los pasajeros" : "Confirmar"}
          >
            OK
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="trv-wrap" ref={wrapRef}>
      <button
        type="button"
        className={`trv-inputBtn ${open ? "is-open" : ""}`}
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <span className={`trv-text ${summary ? "has-value" : ""}`}>{summary || placeholder}</span>
      </button>

      {open && !isMobile && <div className="trv-popover">{Panel}</div>}

      {open && isMobile && (
        <div className="trv-overlay" role="dialog" aria-modal="true">
          <div className="trv-sheet">{Panel}</div>
        </div>
      )}
    </div>
  );
}
