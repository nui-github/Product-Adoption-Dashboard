"use client";

import { useState } from "react";
import { CalendarRange, Check, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { dataAsOf } from "@/lib/data";
import { shiftPeriod } from "@/lib/data/kpi";
import { formatRange } from "@/lib/format";
import { useI18n } from "@/lib/i18n/provider";
import type { DateRange } from "@/lib/schema/dashboard";
import { cn } from "@/lib/utils";
import { DayGrid, MonthGrid } from "./month-grid";

const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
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

const sameRange = (a: DateRange, b: DateRange) => a.from === b.from && a.to === b.to;

/**
 * One date range for the whole dashboard. Every widget re-queries when it changes.
 * Quick ranges apply at once. "Custom" opens a start and an end date. For each, the days of its month are shown; the month
 * and year above the days open a grid of months (the year has its own list), and choosing a month returns to the days.
 */
export function DateRangeFilter({ value, onChange }: { value: DateRange; onChange(range: DateRange): void }) {
  const { t, locale } = useI18n();
  const today = dataAsOf(); // nothing after today can be picked
  const asOfYear = Number(today.slice(0, 4));
  const years = Array.from({ length: 11 }, (_, i) => asOfYear - 10 + i); // ten years back, up to this year

  const [open, setOpen] = useState(false);
  const [custom, setCustom] = useState(false);
  const [from, setFrom] = useState(value.from);
  const [to, setTo] = useState(value.to);
  const [picking, setPicking] = useState<"from" | "to">("from");
  /** Which part of the date is on screen: the days of a month (the default), or the months of a year. */
  const [view, setView] = useState<"month" | "day">("day");
  const [month, setMonth] = useState(value.from.slice(0, 7));

  const quick = presets(dataAsOf());
  const matchesQuick = quick.some((p) => sameRange(p.range, value));
  /** Two quick ranges can be the same days (in December, "last 12 months" is "year to date"). The one pressed is lit; by default the first. */
  const [chosen, setChosen] = useState<string | null>(null);
  const active = quick.find((p) => p.key === chosen && sameRange(p.range, value)) ?? quick.find((p) => sameRange(p.range, value));
  const tag = locale === "th" ? "th-TH" : "en-US";
  const label = (day: string) => new Intl.DateTimeFormat(tag, { day: "numeric", month: "short", year: "numeric" }).format(new Date(`${day}T00:00:00`));

  const apply = (range: DateRange) => {
    onChange(range);
    setOpen(false);
  };

  /** Start picking one of the two dates: the days of its month are shown first. */
  const choose = (which: "from" | "to", day: string) => {
    setPicking(which);
    setMonth(day.slice(0, 7));
    setView("day");
  };

  const pickDay = (day: string) => {
    if (picking === "from") {
      setFrom(day);
      const end = day > to ? day : to; // the end can't be before the start
      setTo(end);
      choose("to", end); // the next date is the end
    } else {
      setTo(day);
    }
  };

  const shiftMonth = (step: -1 | 1) => setMonth(shiftPeriod(month, step));

  const fields: Array<{ key: "from" | "to"; label: string; day: string }> = [
    { key: "from", label: t("date.start"), day: from },
    { key: "to", label: t("date.end"), day: to },
  ];
  const current = picking === "from" ? from : to;

  return (
    <Popover
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) {
          setFrom(value.from);
          setTo(value.to);
          setPicking("from");
          setMonth(value.from.slice(0, 7));
          setView("day");
          // A range that isn't one of the quick ones opens on its dates.
          setCustom(!matchesQuick);
        }
      }}
    >
      <PopoverTrigger render={<Button variant="outline" size="sm" className="tabular" aria-label={t("date.label")} />}>
        <CalendarRange />
        {formatRange(value.from, value.to, locale)}
        <ChevronDown className="text-muted-foreground" aria-hidden />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-0">
        <div className="flex flex-col sm:flex-row">
          <div className="flex flex-row flex-wrap gap-1 border-b p-2 sm:w-44 sm:flex-col sm:border-r sm:border-b-0">
            <p className="hidden px-2 py-1 text-xs text-muted-foreground sm:block">{t("date.presets")}</p>
            {quick.map((p) => (
              <Button
                key={p.key}
                variant="ghost"
                size="sm"
                className={cn("justify-start", !custom && active?.key === p.key && "bg-muted")}
                onClick={() => {
                  setChosen(p.key);
                  apply(p.range);
                }}
              >
                {t(p.key)}
              </Button>
            ))}
            <Button variant="ghost" size="sm" aria-expanded={custom} className={cn("justify-start", custom && "bg-muted")} onClick={() => setCustom(true)}>
              {t("date.custom")}
            </Button>
          </div>

          {custom && (
            <div className="grid content-start gap-3 p-3 sm:w-80">
              <div role="group" aria-label={t("date.custom")} className="grid grid-cols-2 gap-2">
                {fields.map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    aria-pressed={picking === f.key}
                    onClick={() => choose(f.key, f.day)}
                    className={cn(
                      "grid min-w-0 gap-0.5 rounded-lg border px-2.5 py-1.5 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                      picking === f.key ? "border-primary bg-primary/5 ring-1 ring-primary" : "hover:bg-muted",
                    )}
                  >
                    <span className="text-xs text-muted-foreground">{f.label}</span>
                    <span className="tabular truncate text-sm font-medium">{label(f.day)}</span>
                  </button>
                ))}
              </div>

              {view === "month" ? (
                <MonthGrid
                  year={Number(month.slice(0, 4))}
                  onYear={(y) => setMonth(`${y}-${month.slice(5, 7)}`)}
                  years={years}
                  value={current.slice(0, 7)}
                  rangeFrom={from.slice(0, 7)}
                  rangeTo={to.slice(0, 7)}
                  min={picking === "to" ? from.slice(0, 7) : undefined}
                  max={today.slice(0, 7)}
                  onPick={(period) => {
                    setMonth(period);
                    setView("day"); // then the day
                  }}
                />
              ) : (
                <DayGrid
                  month={month}
                  value={current}
                  rangeFrom={from}
                  rangeTo={to}
                  min={picking === "to" ? from : undefined}
                  max={today}
                  onPick={pickDay}
                  onMonth={shiftMonth}
                  onChooseMonth={() => setView("month")}
                />
              )}

              <Button size="sm" className="justify-self-end" onClick={() => apply({ from, to })}>
                <Check /> {t("date.apply")}
              </Button>
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
