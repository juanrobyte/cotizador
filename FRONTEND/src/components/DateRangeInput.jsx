import React, { useEffect, useMemo, useRef, useState } from "react";

function pad2(n) {
  return String(n).padStart(2, "0");
}
function startOfDay(d) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}
function sameDay(a, b) {
  if (!a || !b) return false;
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}
function inRange(d, a, b) {
  if (!d || !a || !b) return false;
  const t = startOfDay(d).getTime();
  const ta = startOfDay(a).getTime();
  const tb = startOfDay(b).getTime();
  return t >= Math.min(ta, tb) && t <= Math.max(ta, tb);
}
function formatDDMMYYYY(d) {
  return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
}

const DOW = ["Lu", "Ma", "Mi", "Ju", "Vi", "Sa", "Do"];
const MONTHS_ES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

function clampYearRange({ minDate, maxDate, mode }) {
  const nowY = new Date().getFullYear();

  // DOB: por defecto 120 años hacia atrás hasta hoy
  if (mode === "single") {
    const maxY = maxDate ? maxDate.getFullYear() : nowY;
    const minY = minDate ? minDate.getFullYear() : maxY - 120;
    return { minY, maxY };
  }

  // Range: por defecto desde este año hasta +6 años (ajustable)
  const minY = minDate ? minDate.getFullYear() : nowY;
  const maxY = maxDate ? maxDate.getFullYear() : nowY + 6;
  return { minY, maxY };
}

function buildMonthGrid(viewDate) {
  const y = viewDate.getFullYear();
  const m = viewDate.getMonth();
  const first = new Date(y, m, 1);
  const last = new Date(y, m + 1, 0);
  const firstDow = (first.getDay() + 6) % 7; // lunes=0
  const daysInMonth = last.getDate();

  const cells = [];
  for (let i = 0; i < firstDow; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(y, m, d));
  while (cells.length % 7 !== 0) cells.push(null);

  const rows = [];
  for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));
  return rows;
}

export default function DateRangeInput({
  // ✅ sigue siendo array para mantener compatibilidad
  value = [null, null],
  onChange,

  // ✅ Home usa minDate; Viajeros podrá usar maxDate (DOB)
  minDate = null,
  maxDate = null,

  // ✅ "range" (Home) o "single" (Viajeros)
  mode = "range",

  placeholder = "¿CUÁNDO VIAJAS?",
  character = " - ",

  // ✅ Para evitar que el popover quede detrás de cards con overflow/stacking
  liftParentSelector,
  liftClassName,
}) {
  const wrapRef = useRef(null);
  const popRef = useRef(null);

  const [open, setOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  const [viewDate, setViewDate] = useState(() => startOfDay(new Date()));
  const [hoverDate, setHoverDate] = useState(null);

  const [start, end] = value || [null, null];
  const min = useMemo(() => (minDate ? startOfDay(minDate) : null), [minDate]);
  const max = useMemo(() => (maxDate ? startOfDay(maxDate) : null), [maxDate]);

  const isSingle = mode === "single";

  // ✅ Rango de años disponible
  const { minY, maxY } = useMemo(
    () => clampYearRange({ minDate: min, maxDate: max, mode }),
    [min, max, mode]
  );

  // ✅ Lista de años (DOB: conviene descendente)
  const years = useMemo(() => {
    const arr = [];
    for (let y = maxY; y >= minY; y--) arr.push(y);
    return arr;
  }, [minY, maxY]);

  const onChangeYear = (y) => {
    const yy = Number(y);
    setViewDate((d) => new Date(yy, d.getMonth(), 1));
  };

  const onChangeMonth = (m) => {
    const mm = Number(m);
    setViewDate((d) => new Date(d.getFullYear(), mm, 1));
  };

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

  // cerrar al click fuera + ESC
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

  // ✅ Lift parent (para Viajeros / cards con overflow)
  useEffect(() => {
    if (!liftParentSelector || !liftClassName) return;
    const el = wrapRef.current;
    if (!el) return;

    const parent = el.closest(liftParentSelector);
    if (!parent) return;

    if (open) parent.classList.add(liftClassName);
    else parent.classList.remove(liftClassName);

    return () => parent.classList.remove(liftClassName);
  }, [open, liftParentSelector, liftClassName]);

  useEffect(() => {
    if (!open) return;
    const base = start ? startOfDay(start) : startOfDay(new Date());
    setViewDate(new Date(base.getFullYear(), base.getMonth(), 1));
    setHoverDate(null);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const displayText = useMemo(() => {
    if (isSingle) {
      if (start) return `${formatDDMMYYYY(start)}`;
      return "";
    }
    if (start && end) return `${formatDDMMYYYY(start)}${character}${formatDDMMYYYY(end)}`;
    if (start && !end) return `${formatDDMMYYYY(start)}${character}...`;
    return "";
  }, [start, end, character, isSingle]);

  const canPick = (d) => {
    if (!d) return false;
    const t = startOfDay(d).getTime();
    if (min && t < min.getTime()) return false;
    if (max && t > max.getTime()) return false;
    return true;
  };

  const onPickDay = (d) => {
    if (!d || !canPick(d)) return;

    if (isSingle) {
      onChange?.([startOfDay(d), null]);
      return;
    }

    if (!start || (start && end)) {
      onChange?.([startOfDay(d), null]);
      return;
    }

    const s = startOfDay(start);
    const x = startOfDay(d);
    if (x.getTime() < s.getTime()) {
      onChange?.([x, s]);
      return;
    }
    onChange?.([s, x]);
  };

  const previewEnd = useMemo(() => {
    if (isSingle) return null;
    if (!start || end || !hoverDate) return null;
    const h = startOfDay(hoverDate);
    if (!canPick(h)) return null;
    return h;
  }, [start, end, hoverDate, isSingle]); // eslint-disable-line react-hooks/exhaustive-deps

  const rows = useMemo(() => buildMonthGrid(viewDate), [viewDate]);

  const goPrevMonth = () => setViewDate((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1));
  const goNextMonth = () => setViewDate((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1));

  const clear = () => onChange?.([null, null]);

  const ok = () => {
    if (isSingle) {
      if (start) setOpen(false);
      return;
    }
    if (start && end) setOpen(false);
  };

  const okEnabled = isSingle ? !!start : !!(start && end);

  const Panel = (
    <div className={`drp-panel ${isMobile ? "is-mobile" : ""}`} ref={popRef}>
      <div className="drp-head">
        <button type="button" className="drp-nav" onClick={goPrevMonth} aria-label="Mes anterior">
          ‹
        </button>

        {/* ✅ Selector de mes + año */}
        <div className="drp-monthPick" aria-live="polite">
          <select
            className="drp-sel"
            value={viewDate.getMonth()}
            onChange={(e) => onChangeMonth(e.target.value)}
            aria-label="Seleccionar mes"
          >
            {MONTHS_ES.map((m, idx) => (
              <option key={m} value={idx}>
                {m}
              </option>
            ))}
          </select>

          <select
            className="drp-sel"
            value={viewDate.getFullYear()}
            onChange={(e) => onChangeYear(e.target.value)}
            aria-label="Seleccionar año"
          >
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>

        <button type="button" className="drp-nav" onClick={goNextMonth} aria-label="Mes siguiente">
          ›
        </button>
      </div>

      <div className="drp-dow" role="row">
        {DOW.map((x) => (
          <div key={x} className="drp-dowCell" role="columnheader">
            {x}
          </div>
        ))}
      </div>

      <div className="drp-grid" role="grid" aria-label="Calendario">
        {rows.map((r, idx) => (
          <div className="drp-row" role="row" key={idx}>
            {r.map((d, i) => {
              const disabled = !d || !canPick(d);
              const isStart = d && sameDay(d, start);
              const isEnd = !isSingle && d && sameDay(d, end);
              const isToday = d && sameDay(d, new Date());

              const isIn =
                !isSingle &&
                d &&
                (inRange(d, start, end) ||
                  (start && !end && previewEnd && inRange(d, start, previewEnd)));

              const cls = [
                "drp-cell",
                disabled ? "is-disabled" : "",
                isToday ? "is-today" : "",
                isIn ? "is-inrange" : "",
                isStart ? "is-start" : "",
                isEnd ? "is-end" : "",
              ]
                .filter(Boolean)
                .join(" ");

              return (
                <button
                  key={i}
                  type="button"
                  className={cls}
                  disabled={disabled}
                  onClick={() => onPickDay(d)}
                  onMouseEnter={() => setHoverDate(d)}
                  onMouseLeave={() => setHoverDate(null)}
                  aria-label={d ? formatDDMMYYYY(d) : "vacío"}
                >
                  {d ? d.getDate() : ""}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      <div className="drp-footer">
        <button type="button" className="drp-ghost" onClick={clear}>
          Limpiar
        </button>

        <div className="drp-actions">
          <button type="button" className="drp-ghost" onClick={() => setOpen(false)}>
            Cancelar
          </button>
          <button
            type="button"
            className={`drp-ok ${okEnabled ? "" : "is-disabled"}`}
            onClick={ok}
            disabled={!okEnabled}
          >
            OK
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className={`drp-wrap ${open ? "is-open" : ""} ${isSingle ? "is-single" : ""}`} ref={wrapRef}>
      <button
        type="button"
        className={`drp-inputBtn ${open ? "is-open" : ""}`}
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <span className={`drp-text ${displayText ? "has-value" : ""}`}>
          {displayText || placeholder}
        </span>
      </button>

      {open && !isMobile && <div className="drp-popover">{Panel}</div>}

      {open && isMobile && (
        <div className="drp-overlay" role="dialog" aria-modal="true">
          <div className="drp-sheet">{Panel}</div>
        </div>
      )}
    </div>
  );
}
