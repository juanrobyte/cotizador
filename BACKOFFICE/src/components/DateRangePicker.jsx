import React, { useEffect, useMemo, useRef, useState } from "react";

function pad2(n) {
  return String(n).padStart(2, "0");
}
function toISO(d) {
  if (!d) return "";
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}
function fromISO(s) {
  if (!s || typeof s !== "string") return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const [y, m, d] = s.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    return Number.isNaN(dt.getTime()) ? null : dt;
  }
  const dt = new Date(s);
  return Number.isNaN(dt.getTime()) ? null : dt;
}
function startOfDay(d) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}
function isSameDay(a, b) {
  if (!a || !b) return false;
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}
function isBetween(d, a, b) {
  if (!d || !a || !b) return false;
  const x = startOfDay(d).getTime();
  const aa = startOfDay(a).getTime();
  const bb = startOfDay(b).getTime();
  const lo = Math.min(aa, bb);
  const hi = Math.max(aa, bb);
  return x > lo && x < hi;
}
function inMinMax(d, minDate, maxDate) {
  const x = startOfDay(d).getTime();
  if (minDate && x < startOfDay(minDate).getTime()) return false;
  if (maxDate && x > startOfDay(maxDate).getTime()) return false;
  return true;
}
function buildCalendar(monthDate) {
  const y = monthDate.getFullYear();
  const m = monthDate.getMonth();
  const first = new Date(y, m, 1);
  const last = new Date(y, m + 1, 0);
  const start = first.getDay();
  const cells = [];
  for (let i = 0; i < start; i++) cells.push(null);
  for (let d = 1; d <= last.getDate(); d++) cells.push(new Date(y, m, d));
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

export default function DateRangePicker({
  value, // { from: 'YYYY-MM-DD', to: 'YYYY-MM-DD' }
  onChange, // ({from,to}) => void
  placeholder = "Date Picker Range",
  locale = "en-US",
  minDate,
  maxDate,
  disabled = false,
  className = "",
  inputClassName = "",
  popoverAlign = "left",
}) {
  const anchorRef = useRef(null);
  const popRef = useRef(null);

  const from = useMemo(() => fromISO(value?.from), [value?.from]);
  const to = useMemo(() => fromISO(value?.to), [value?.to]);

  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState(() => {
    const base = from || new Date();
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });
  const [draftFrom, setDraftFrom] = useState(from);
  const [draftTo, setDraftTo] = useState(to);

  useEffect(() => {
    setDraftFrom(from);
    setDraftTo(to);
    if (from) setCursor(new Date(from.getFullYear(), from.getMonth(), 1));
  }, [value?.from, value?.to]); // eslint-disable-line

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

  const nextMonth = useMemo(() => new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1), [cursor]);
  const leftCells = useMemo(() => buildCalendar(cursor), [cursor]);
  const rightCells = useMemo(() => buildCalendar(nextMonth), [nextMonth]);

  const displayValue = useMemo(() => {
    if (!from || !to) return "";
    const f = from.toLocaleDateString(locale, { month: "short", day: "2-digit", year: "numeric" });
    const t2 = to.toLocaleDateString(locale, { month: "short", day: "2-digit", year: "numeric" });
    return `${f} - ${t2}`;
  }, [from, to, locale]);

  const commit = (a, b) => {
    if (!a || !b) return;
    const aa = startOfDay(a);
    const bb = startOfDay(b);
    const lo = aa.getTime() <= bb.getTime() ? aa : bb;
    const hi = aa.getTime() <= bb.getTime() ? bb : aa;
    onChange?.({ from: toISO(lo), to: toISO(hi) });
    setOpen(false);
  };

  const pick = (d) => {
    if (!d) return;
    if (!inMinMax(d, minDate, maxDate)) return;

    // seleccion tipo: primer click set from, segundo click set to
    if (!draftFrom || (draftFrom && draftTo)) {
      setDraftFrom(d);
      setDraftTo(null);
      return;
    }
    if (draftFrom && !draftTo) {
      setDraftTo(d);
      commit(draftFrom, d);
    }
  };

  const goPrev = () => setCursor((c) => new Date(c.getFullYear(), c.getMonth() - 1, 1));
  const goNext = () => setCursor((c) => new Date(c.getFullYear(), c.getMonth() + 1, 1));

  const DayButton = ({ d, idx }) => {
    if (!d) return <div key={idx} className="h-9" />;
    const disabledDay = !inMinMax(d, minDate, maxDate);

    const start = draftFrom;
    const end = draftTo;

    const isStart = start && isSameDay(d, start);
    const isEnd = end && isSameDay(d, end);
    const inRange = start && end && isBetween(d, start, end);

    const selectedPill = isStart || isEnd;
    const inBetween = inRange;

    return (
      <button
        key={idx}
        type="button"
        disabled={disabledDay}
        onClick={() => pick(d)}
        className={[
          "h-9 rounded-xl text-sm border transition",
          disabledDay ? "opacity-40 cursor-not-allowed" : "hover:border-[color:var(--accent)]",
          selectedPill
            ? "border-[color:var(--accent)] bg-[color:var(--accent)] text-white shadow-[0_12px_30px_-20px_var(--accent)]"
            : "border-transparent text-gray-900 dark:text-gray-100",
          inBetween && !selectedPill ? "bg-[color:var(--accent)]/10 border-transparent" : "",
          !selectedPill ? "hover:bg-black/5 dark:hover:bg-white/5" : "",
        ].join(" ")}
      >
        {d.getDate()}
      </button>
    );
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
          "focus:border-[color:var(--accent)] focus:ring-[color:var(--accent)]/30",
          "flex items-center justify-between gap-3",
          disabled ? "opacity-60 cursor-not-allowed" : "cursor-pointer",
          inputClassName,
        ].join(" ")}
      >
        <span className={displayValue ? "" : "text-gray-400 dark:text-gray-500"}>
          {displayValue || placeholder}
        </span>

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
            "w-[680px] max-w-[92vw]",
            "rounded-2xl",
            "bg-white dark:bg-gray-800",
            "border border-gray-200 dark:border-gray-700",
            "shadow-xl",
            "p-3",
          ].join(" ")}
        >
          <div className="flex items-center justify-between gap-2 pb-2">
            <button
              type="button"
              onClick={goPrev}
              className={[
                "h-9 w-9 grid place-items-center rounded-xl",
                "border border-gray-200 dark:border-gray-700",
                "bg-white dark:bg-gray-900/30",
                "text-gray-700 dark:text-gray-200",
                "hover:border-[color:var(--accent)] hover:text-[color:var(--accent)]",
                "transition",
              ].join(" ")}
            >
              ‹
            </button>

            <div className="text-sm font-semibold text-gray-700 dark:text-gray-200">
              {displayValue || "Select range"}
            </div>

            <button
              type="button"
              onClick={goNext}
              className={[
                "h-9 w-9 grid place-items-center rounded-xl",
                "border border-gray-200 dark:border-gray-700",
                "bg-white dark:bg-gray-900/30",
                "text-gray-700 dark:text-gray-200",
                "hover:border-[color:var(--accent)] hover:text-[color:var(--accent)]",
                "transition",
              ].join(" ")}
            >
              ›
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* Left month */}
            <div className="rounded-2xl p-2">
              <div className="text-center text-sm font-semibold text-gray-800 dark:text-gray-100 pb-2">
                {cursor.toLocaleDateString(locale, { month: "long", year: "numeric" })}
              </div>

              <div className="grid grid-cols-7 text-center text-xs text-gray-500 dark:text-gray-400 pb-1">
                {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => (
                  <div key={d} className="py-1">
                    {d}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1">
                {leftCells.map((d, idx) => (
                  <DayButton d={d} idx={idx} key={idx} />
                ))}
              </div>
            </div>

            {/* Right month */}
            <div className="rounded-2xl p-2">
              <div className="text-center text-sm font-semibold text-gray-800 dark:text-gray-100 pb-2">
                {nextMonth.toLocaleDateString(locale, { month: "long", year: "numeric" })}
              </div>

              <div className="grid grid-cols-7 text-center text-xs text-gray-500 dark:text-gray-400 pb-1">
                {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => (
                  <div key={d} className="py-1">
                    {d}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1">
                {rightCells.map((d, idx) => (
                  <DayButton d={d} idx={idx} key={idx} />
                ))}
              </div>
            </div>
          </div>

          <div className="pt-3 flex justify-end gap-2">
            <button
              type="button"
              className="btn border-gray-200 dark:border-gray-700"
              onClick={() => {
                setDraftFrom(from);
                setDraftTo(to);
                setOpen(false);
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}