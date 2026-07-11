import * as React from "react";
import { DayPicker } from "react-day-picker";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { es } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";

function Calendar({ className, classNames, showOutsideDays = true, ...props }) {
  return (
    <DayPicker
      locale={es}
      showOutsideDays={showOutsideDays}
      className={cn("p-3 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100", className)}
      classNames={{
        months: "relative flex flex-col gap-4 sm:flex-row",
        month: "space-y-4",
        month_caption: "flex h-10 items-center justify-center px-10",
        caption_label: "text-sm font-semibold",
        dropdowns: "flex items-center justify-center gap-2 [&>label]:sr-only",
        dropdown: cn(
          "h-9 rounded-md border border-gray-200 bg-white px-2 py-1 text-sm shadow-sm dark:border-gray-700 dark:bg-gray-800",
          "focus:outline-none focus:ring-2 focus:ring-amber-500/30"
        ),
        nav: "absolute inset-x-0 top-3 flex items-center justify-between px-3",
        button_previous: cn(buttonVariants({ variant: "outline" }), "h-7 w-7 bg-white p-0 opacity-80 hover:opacity-100 dark:bg-gray-800"),
        button_next: cn(buttonVariants({ variant: "outline" }), "h-7 w-7 bg-white p-0 opacity-80 hover:opacity-100 dark:bg-gray-800"),
        month_grid: "w-full border-collapse",
        weekdays: "flex",
        weekday: "w-9 rounded-md text-[0.8rem] font-medium text-gray-500 dark:text-gray-400",
        week: "mt-2 flex w-full",
        day: "relative h-9 w-9 p-0 text-center text-sm",
        day_button: cn(buttonVariants({ variant: "ghost" }), "h-9 w-9 rounded-md p-0 font-normal aria-selected:opacity-100"),
        selected: "[&>button]:bg-amber-600 [&>button]:text-white [&>button]:hover:bg-amber-600 [&>button]:hover:text-white",
        today: "[&>button]:border [&>button]:border-amber-400 [&>button]:text-amber-700 dark:[&>button]:text-amber-200",
        outside: "text-gray-400 opacity-50 dark:text-gray-600",
        disabled: "text-gray-300 opacity-40 dark:text-gray-700 [&>button]:cursor-not-allowed",
        hidden: "invisible",
        range_middle: "[&>button]:rounded-none [&>button]:bg-amber-50 [&>button]:text-amber-900 dark:[&>button]:bg-amber-900/20 dark:[&>button]:text-amber-100",
        range_start: "[&>button]:rounded-r-none [&>button]:bg-amber-600 [&>button]:text-white",
        range_end: "[&>button]:rounded-l-none [&>button]:bg-amber-600 [&>button]:text-white",

        ...classNames,
      }}
      components={{
        Chevron: ({ className: c, orientation, ...p }) => orientation === "left" ? (
          <ChevronLeft className={cn("h-4 w-4", c)} {...p} />
        ) : (
          <ChevronRight className={cn("h-4 w-4", c)} {...p} />
        ),
      }}
      {...props}
    />
  );
}

Calendar.displayName = "Calendar";
export { Calendar };
