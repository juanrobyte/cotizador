import React from "react";

export default function MonthSelect({ value, onChange, className = "" }) {
  const months = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, "0"));

  return (
    <select
      className={[
        "form-select w-full rounded-lg",
        "bg-white dark:bg-gray-800",
        "border-gray-200 dark:border-gray-700",
        "text-gray-900 dark:text-gray-100",
        "focus:border-[color:var(--accent)] focus:ring-[color:var(--accent)]/30",
        className,
      ].join(" ")}
      value={value}
      onChange={(e) => onChange?.(e.target.value)}
    >
      {months.map((m) => (
        <option key={m} value={m}>
          {m}
        </option>
      ))}
    </select>
  );
}