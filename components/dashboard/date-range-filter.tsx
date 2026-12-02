"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { CalendarRange, ChevronDown } from "lucide-react";
import type { DateRange as DayPickerRange } from "react-day-picker";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { dataAsOf } from "@/lib/data";
import { shiftPeriod } from "@/lib/data/kpi";
import { formatRange } from "@/lib/format";
import { useI18n } from "@/lib/i18n/provider";
import type { DateRange } from "@/lib/schema/dashboard";

// The calendar (react-day-picker + date-fns) only loads when the picker opens.
const loadCalendar = () => import("@/components/ui/calendar");
const Calendar = dynamic(() => loadCalendar().then((m) => m.Calendar), {
  ssr: false,
  loading: () => <div className="h-[300px] w-[500px] max-w-full animate-pulse bg-muted/40" aria-busy />,
});

const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const toDate = (s: string) => new Date(`${s}T00:00:00`);
const endOfMonth = (period: string) => {
  const [y, m] = period.split("-").map(Number);
  return iso(new Date(y, m, 0));
};

function presets(asOf: string): Array<{ key: "date.ytd" | "date.last3" | "date.last12" | "date.lastYear"; range: DateRange }> {
  const year = asOf.slice(0, 4);
  const month = asOf.slice(0, 7);
  return [
    { key: "date.ytd", range: { from: `${year}-01-01`, to: asOf } },
    { key: "date.last3", range: { from: `${shiftPeriod(month, -2)}-01`, to: asOf } },
    { key: "date.last12", range: { from: `${shiftPeriod(month, -11)}-01`, to: asOf } },
    { key: "date.lastYear", range: { from: `${Number(year) - 1}-01-01`, to: endOfMonth(`${Number(year) - 1}-12`) } },
  ];
}

/** One date range for the whole dashboard. Every widget re-queries when it changes. */
export function DateRangeFilter({ value, onChange }: { value: DateRange; onChange(range: DateRange): void }) {
  const { t, locale } = useI18n();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<DayPickerRange | undefined>();

  const apply = (range: DateRange) => {
    onChange(range);
    setOpen(false);
  };

  return (
    <Popover
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) setDraft({ from: toDate(value.from), to: toDate(value.to) });
      }}
    >
      <PopoverTrigger
        render={
          <Button
            variant="outline"
            size="sm"
            className="tabular"
            aria-label={t("date.label")}
            onPointerEnter={() => void loadCalendar()}
            onFocus={() => void loadCalendar()}
          />
        }
      >
        <CalendarRange />
        {formatRange(value.from, value.to, locale)}
        <ChevronDown className="text-muted-foreground" aria-hidden />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-0">
        <div className="flex flex-col sm:flex-row">
          <div className="flex flex-row flex-wrap gap-1 border-b p-2 sm:w-40 sm:flex-col sm:border-r sm:border-b-0">
            <p className="hidden px-2 py-1 text-xs text-muted-foreground sm:block">{t("date.presets")}</p>
            {presets(dataAsOf()).map((p) => (
              <Button key={p.key} variant="ghost" size="sm" className="justify-start" onClick={() => apply(p.range)}>
                {t(p.key)}
              </Button>
            ))}
          </div>
          <Calendar
            mode="range"
            numberOfMonths={2}
            defaultMonth={draft?.from}
            selected={draft}
            onSelect={(r) => {
              setDraft(r);
              if (r?.from && r?.to && r.from.getTime() !== r.to.getTime()) apply({ from: iso(r.from), to: iso(r.to) });
            }}
          />
        </div>
      </PopoverContent>
    </Popover>
  );
}
