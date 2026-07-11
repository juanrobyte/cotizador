import React, { useEffect, useMemo, useRef, useState } from "react";

function pad2(n) {
  return String(n).padStart(2, "0");
}
function toISODate(d) {
  if (!d) return "";
  const y = d.getFullYear();
  const m = pad2(d.getMonth() + 1);
  const day = pad2(d.getDate());
  return `${y}-${m}-${day}`;
}
function fromISODate(s) {
  if (!s || typeof s !== "string") return null;
  // YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const [y, m, d] = s.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    return Number.isNaN(dt.getTime()) ? null : dt;
  }
  const dt = new Date(s);
  return Number.isNaN(dt.getTime()) ? null : dt;
}
function clampYear(y, minY, maxY) {
  if (minY != null && y < minY) return minY;
  if (maxY != null && y > maxY) return maxY;
  return y;
}
function isSameDay(a, b) {
  if (!a || !b) return false;
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}
function startOfDay(d) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}
function inMinMax(d, minDate, maxDate) {
  const x = startOfDay(d).getTime();
  if (minDate && x < startOfDay(minDate).getTime()) return false;
  if (maxDate && x > startOfDay(maxDate).getTime()) return false;
  return true;
}

function buildCalendar(monthDate) {
  // monthDate: any date inside the month
  const year = monthDate.getFullYear();
  const month = monthDate.getMonth(); // 0-11
  const first = new Date(year, month, 1);
  const last = new Date(year, month + 1, 0);
  const daysInMonth = last.getDate();

  // Sunday = 0 ... Saturday = 6
  const startWeekday = first.getDay();

  const cells = [];
  // leading blanks
  for (let i = 0; i < startWeekday; i++) cells.push(null);
  // days
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));
  // trailing blanks to complete rows (optional, keeps grid consistent)
  while (cells.length % 7 !== 0) cells.push(null);

  return cells;
}

function monthLabel(d, locale) {
  return d.toLocaleDateString(locale, { month: "long", year: "numeric" });
}

export default function DatePicker({
  value, // ISO: YYYY-MM-DD (recomendado)
  onChange, // (isoString) => void
  placeholder = "Select date",
  locale = "en-US",
  minDate,
  maxDate,
  yearsRange = { from: 1950, to: 2035 }, // dropdown año
  disabled = false,
  className = "",
  inputClassName = "",
  popoverAlign = "left", // left | right
}) {
  const anchorRef = useRef(null);
  const popRef = useRef(null);

  const selected = useMemo(() => fromISODate(value), [value]);

  const initialMonth = useMemo(() => {
    const base = selected || new Date();
    return new Date(base.getFullYear(), base.getMonth(), 1);
  }, [selected]);

  const [open, setOpen] = useState(false);
  const [monthCursor, setMonthCursor] = useState(initialMonth);

  useEffect(() => {
    // si cambia value desde afuera, mueve el cursor al mes del value
    if (selected) setMonthCursor(new Date(selected.getFullYear(), selected.getMonth(), 1));
  }, [value]); // eslint-disable-line

  useEffect(() => {
    const onDoc = (e) => {
      if (!open) return;
      const t = e.target;
      if (anchorRef.current?.contains(t)) return;
      if (popRef.current?.contains(t)) return;
      setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  const years = useMemo(() => {
    const from = yearsRange?.from ?? 1950;
    const to = yearsRange?.to ?? 2035;
    const out = [];
    for (let y = from; y <= to; y++) out.push(y);
    return out;
  }, [yearsRange]);

  const months = useMemo(() => {
    // 0..11 -> label
    return Array.from({ length: 12 }, (_, m) => ({
      value: m,
      label: new Date(2025, m, 1).toLocaleDateString(locale, { month: "short" }),
    }));
  }, [locale]);

  const cells = useMemo(() => buildCalendar(monthCursor), [monthCursor]);

  const today = useMemo(() => startOfDay(new Date()), []);

  const displayValue = useMemo(() => {
    if (!selected) return "";
    return selected.toLocaleDateString(locale, { year: "numeric", month: "short", day: "numeric" });
  }, [selected, locale]);

  const goPrevMonth = () => {
    const y = monthCursor.getFullYear();
    const m = monthCursor.getMonth();
    setMonthCursor(new Date(y, m - 1, 1));
  };
  const goNextMonth = () => {
    const y = monthCursor.getFullYear();
    const m = monthCursor.getMonth();
    setMonthCursor(new Date(y, m + 1, 1));
  };

  const setMonth = (m) => {
    const y = monthCursor.getFullYear();
    setMonthCursor(new Date(y, m, 1));
  };
  const setYear = (y) => {
    const m = monthCursor.getMonth();
    const yy = clampYear(y, yearsRange?.from, yearsRange?.to);
    setMonthCursor(new Date(yy, m, 1));
  };

  const pick = (d) => {
    if (!d) return;
    if (!inMinMax(d, minDate, maxDate)) return;
    onChange?.(toISODate(d));
    setOpen(false);
  };

  return (
    <div className={["relative", className].join(" ")} ref={anchorRef}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((s) => !s)}
        className={[
          "w-full text-left",
          "form-input rounded-lg",
          "bg-white dark:bg-gray-800",
          "border-gray-200 dark:border-gray-700",
          "text-gray-900 dark:text-gray-100",
          "placeholder:text-gray-400 dark:placeholder:text-gray-500",
          "focus:border-[color:var(--accent)] focus:ring-[color:var(--accent)]/30",
          "flex items-center justify-between gap-3",
          disabled ? "opacity-60 cursor-not-allowed" : "cursor-pointer",
          inputClassName,
        ].join(" ")}
      >
        <span className={displayValue ? "" : "text-gray-400 dark:text-gray-500"}>
          {displayValue || placeholder}
        </span>

        {/* icon */}
        <svg
          className="h-4 w-4 text-gray-500 dark:text-gray-400"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
      </button>

      {open && (
        <div
          ref={popRef}
          className={[
            "absolute z-50 mt-2",
            popoverAlign === "right" ? "right-0" : "left-0",
            "w-[320px] rounded-2xl",
            "bg-white dark:bg-gray-800",
            "border border-gray-200 dark:border-gray-700",
            "shadow-xl",
            "p-3",
          ].join(" ")}
        >
          {/* Header: arrows + month/year dropdown */}
          <div className="flex items-center justify-between gap-2 pb-2">
            <button
              type="button"
              onClick={goPrevMonth}
              className={[
                "h-9 w-9 grid place-items-center rounded-xl",
                "border border-gray-200 dark:border-gray-700",
                "bg-white dark:bg-gray-900/30",
                "text-gray-700 dark:text-gray-200",
                "hover:border-[color:var(--accent)] hover:text-[color:var(--accent)]",
                "transition",
              ].join(" ")}
              aria-label="Previous month"
            >
              ‹
            </button>

            <div className="flex items-center gap-2">
              <select
                className={[
                  "h-9 rounded-xl px-2 text-sm",
                  "bg-white dark:bg-gray-900/30",
                  "border border-gray-200 dark:border-gray-700",
                  "text-gray-900 dark:text-gray-100",
                  "focus:border-[color:var(--accent)] focus:ring-[color:var(--accent)]/30",
                ].join(" ")}
                value={monthCursor.getMonth()}
                onChange={(e) => setMonth(Number(e.target.value))}
              >
                {months.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>

              <select
                className={[
                  "h-9 rounded-xl px-2 text-sm",
                  "bg-white dark:bg-gray-900/30",
                  "border border-gray-200 dark:border-gray-700",
                  "text-gray-900 dark:text-gray-100",
                  "focus:border-[color:var(--accent)] focus:ring-[color:var(--accent)]/30",
                ].join(" ")}
                value={monthCursor.getFullYear()}
                onChange={(e) => setYear(Number(e.target.value))}
              >
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={goNextMonth}
              className={[
                "h-9 w-9 grid place-items-center rounded-xl",
                "border border-gray-200 dark:border-gray-700",
                "bg-white dark:bg-gray-900/30",
                "text-gray-700 dark:text-gray-200",
                "hover:border-[color:var(--accent)] hover:text-[color:var(--accent)]",
                "transition",
              ].join(" ")}
              aria-label="Next month"
            >
              ›
            </button>
          </div>

          {/* Week header */}
          <div className="grid grid-cols-7 text-center text-xs text-gray-500 dark:text-gray-400 pb-1">
            {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          {/* Days */}
          <div className="grid grid-cols-7 gap-1">
            {cells.map((d, idx) => {
              if (!d) return <div key={idx} className="h-9" />;

              const disabledDay = !inMinMax(d, minDate, maxDate);
              const isToday = isSameDay(d, today);
              const isSelected = selected ? isSameDay(d, selected) : false;

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={disabledDay}
                  onClick={() => pick(d)}
                  className={[
                    "h-9 rounded-xl text-sm",
                    "transition",
                    disabledDay
                      ? "opacity-40 cursor-not-allowed"
                      : "hover:border-[color:var(--accent)] hover:text-[color:var(--accent)]",
                    "border",
                    isSelected
                      ? "border-[color:var(--accent)] bg-[color:var(--accent)] text-white shadow-[0_12px_30px_-20px_var(--accent)]"
                      : "border-transparent text-gray-900 dark:text-gray-100",
                    !isSelected
                      ? "hover:bg-black/5 dark:hover:bg-white/5"
                      : "",
                    isToday && !isSelected
                      ? "ring-1 ring-gray-300 dark:ring-gray-600"
                      : "",
                  ].join(" ")}
                >
                  {d.getDate()}
                </button>
              );
            })}
          </div>

          {/* Footer quick label */}
          <div className="pt-3">
            <div
              className={[
                "w-full rounded-xl px-3 py-2 text-sm",
                "bg-black/5 dark:bg-white/5",
                "text-gray-700 dark:text-gray-200",
              ].join(" ")}
            >
              {selected ? selected.toLocaleDateString(locale, { year: "numeric", month: "long", day: "numeric" }) : "Select date"}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}