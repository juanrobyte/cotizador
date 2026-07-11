import * as React from "react";
import { DayPicker, useNavigation } from "react-day-picker";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { es } from "date-fns/locale";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";

// ✅ Caption DOB (mes abreviado + año) usando useNavigation()
// (evita el error de goToMonth undefined)
function DobCaption({ fromYear = 1900, toYear = new Date().getFullYear() }) {
  const { goToMonth, currentMonth } = useNavigation();

  const currentM = currentMonth.getMonth();
  const currentY = currentMonth.getFullYear();

  const monthOptions = React.useMemo(() => {
    const baseYear = 2020;
    return Array.from({ length: 12 }, (_, i) => {
      let label = format(new Date(baseYear, i, 1), "MMM", { locale: es });
      label = label.replace(".", "").toLowerCase(); // "feb." -> "feb"
      return { value: i, label };
    });
  }, []);

  const yearOptions = React.useMemo(() => {
    const start = Number(fromYear) || 1900;
    const end = Number(toYear) || new Date().getFullYear();
    const years = [];
    for (let y = end; y >= start; y--) years.push(y);
    return years;
  }, [fromYear, toYear]);

  const selectBase =
    "h-8 rounded-md border border-input bg-background px-2 text-xs shadow-sm " +
    "focus:outline-none focus:ring-1 focus:ring-ring " +
    "dark:bg-gray-900 dark:border-gray-700";

  return (
    <div className="flex items-center justify-center gap-2">
      <select
        className={cn(selectBase, "w-[72px]")}
        value={currentM}
        onChange={(e) => {
          const nextMonth = Number(e.target.value);
          goToMonth(new Date(currentY, nextMonth, 1));
        }}
        aria-label="Mes"
      >
        {monthOptions.map((m) => (
          <option key={m.value} value={m.value}>
            {m.label}
          </option>
        ))}
      </select>

      <select
        className={cn(selectBase, "w-[86px]")}
        value={currentY}
        onChange={(e) => {
          const nextYear = Number(e.target.value);
          goToMonth(new Date(nextYear, currentM, 1));
        }}
        aria-label="Año"
      >
        {yearOptions.map((y) => (
          <option key={y} value={y}>
            {y}
          </option>
        ))}
      </select>
    </div>
  );
}

function CalendarDOB({
  className,
  classNames,
  showOutsideDays = true,
  fromYear = 1900,
  toYear = new Date().getFullYear(),
  ...props
}) {
  return (
    <DayPicker
      locale={es}
      showOutsideDays={showOutsideDays}
      className={cn("p-2", className)} // ✅ más pequeño
      classNames={{
        months: "flex flex-col gap-3",
        month: "space-y-2",

        caption: "relative flex items-center justify-center",
        caption_label: "sr-only",

        nav: "space-x-1 flex items-center",
        nav_button: cn(
          buttonVariants({ variant: "outline" }),
          "h-7 w-7 bg-transparent p-0 opacity-70 hover:opacity-100"
        ),
        nav_button_previous: "absolute left-1",
        nav_button_next: "absolute right-1",

        table: "w-full border-collapse",
        head_row: "flex",
        head_cell:
          "text-muted-foreground rounded-md w-8 font-normal text-[0.75rem] text-center",
        row: "flex w-full mt-1.5",
        cell: "relative h-8 w-8 p-0 text-center text-sm focus-within:relative focus-within:z-20",

        day: cn(
          buttonVariants({ variant: "ghost" }),
          "h-8 w-8 p-0 font-normal aria-selected:opacity-100"
        ),

        day_selected:
          "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground focus:bg-primary focus:text-primary-foreground",
        day_today: "bg-accent text-accent-foreground",
        day_outside:
          "text-muted-foreground opacity-50 aria-selected:bg-accent/50 aria-selected:text-muted-foreground aria-selected:opacity-30",
        day_disabled: "text-muted-foreground opacity-50",
        day_hidden: "invisible",

        ...classNames,
      }}
      components={{
        IconLeft: ({ className: c, ...p }) => (
          <ChevronLeft className={cn("h-4 w-4", c)} {...p} />
        ),
        IconRight: ({ className: c, ...p }) => (
          <ChevronRight className={cn("h-4 w-4", c)} {...p} />
        ),

        // ✅ Caption custom DOB (sin Month:/Year:)
        Caption: () => <DobCaption fromYear={fromYear} toYear={toYear} />,
      }}
      {...props}
    />
  );
}

CalendarDOB.displayName = "CalendarDOB";
export { CalendarDOB };