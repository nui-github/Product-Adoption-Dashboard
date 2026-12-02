"use client";

import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";

/**
 * Twelve months of one year to pick from, with the year changed by arrows or a list. The data is monthly, so a month
 * is the smallest thing worth choosing. Months of the range are tinted, the one being picked is solid, and months
 * before `min` or after `max` can't be chosen. Periods are "YYYY-MM"; the Thai UI shows the Buddhist year, like the rest of the app.
 */
export function MonthGrid({
  year,
  onYear,
  years,
  value,
  rangeFrom,
  rangeTo,
  min,
  max,
  onPick,
}: {
  year: number;
  onYear(year: number): void;
  /** Years offered in the list, ascending. */
  years: number[];
  /** The month being picked. */
  value: string;
  rangeFrom: string;
  rangeTo: string;
  /** Earliest month that can be picked. */
  min?: string;
  /** Latest month that can be picked. */
  max?: string;
  onPick(period: string): void;
}) {
  const { t, locale } = useI18n();
  const tag = locale === "th" ? "th-TH" : "en-US";
  const monthName = (m: number) => new Intl.DateTimeFormat(tag, { month: "short" }).format(new Date(2000, m, 1));
  const yearName = (y: number) => new Intl.DateTimeFormat(tag, { year: "numeric" }).format(new Date(y, 5, 1));
  const first = years[0];
  const last = years[years.length - 1];

  return (
    <div className="grid gap-2">
      <div className="flex items-center justify-between gap-2">
        <Button variant="ghost" size="icon-sm" aria-label={t("date.prevYear")} disabled={year <= first} onClick={() => onYear(year - 1)}>
          <ChevronLeft />
        </Button>
        <select
          aria-label={t("date.year")}
          value={year}
          onChange={(e) => onYear(Number(e.target.value))}
          className="tabular h-8 rounded-lg border bg-background px-2 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {years.map((y) => (
            <option key={y} value={y}>
              {yearName(y)}
            </option>
          ))}
        </select>
        <Button variant="ghost" size="icon-sm" aria-label={t("date.nextYear")} disabled={year >= last} onClick={() => onYear(year + 1)}>
          <ChevronRight />
        </Button>
      </div>
      <div className="grid grid-cols-3 gap-1.5">
        {Array.from({ length: 12 }, (_, m) => {
          const period = `${year}-${String(m + 1).padStart(2, "0")}`;
          const selected = period === value;
          const inRange = period >= rangeFrom && period <= rangeTo;
          const disabled = (min !== undefined && period < min) || (max !== undefined && period > max);
          return (
            <button
              key={period}
              type="button"
              disabled={disabled}
              aria-pressed={selected}
              onClick={() => onPick(period)}
              className={cn(
                "h-10 rounded-lg text-sm outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-35",
                selected ? "bg-primary font-semibold text-primary-foreground" : inRange ? "bg-primary/10 hover:bg-primary/20" : "hover:bg-muted",
              )}
            >
              {monthName(m)}
            </button>
          );
        })}
      </div>
    </div>
  );
}

const WEEKDAYS = {
  en: ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"],
  th: ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"],
};

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * The days of one month, to pick one from. Days of the range are tinted, the one being picked is solid, and days
 * before `min` or after `max` can't be chosen. The month name is a button that goes back to the grid of months. Dates are "YYYY-MM-DD".
 */
export function DayGrid({
  month,
  value,
  rangeFrom,
  rangeTo,
  min,
  max,
  onPick,
  onMonth,
  onChooseMonth,
}: {
  /** "YYYY-MM" */
  month: string;
  value: string;
  rangeFrom: string;
  rangeTo: string;
  min?: string;
  /** Latest day that can be picked. */
  max?: string;
  onPick(day: string): void;
  /** Previous (-1) or next (+1) month. */
  onMonth(step: -1 | 1): void;
  /** Go back to the grid of months. */
  onChooseMonth(): void;
}) {
  const { t, locale } = useI18n();
  const [y, m] = month.split("-").map(Number);
  const title = new Intl.DateTimeFormat(locale === "th" ? "th-TH" : "en-US", { month: "long", year: "numeric" }).format(new Date(y, m - 1, 1));
  const blanks = new Date(y, m - 1, 1).getDay();
  const days = new Date(y, m, 0).getDate();

  return (
    <div className="grid gap-2">
      <div className="flex items-center justify-between gap-2">
        <Button variant="ghost" size="icon-sm" aria-label={t("date.prevMonth")} onClick={() => onMonth(-1)}>
          <ChevronLeft />
        </Button>
        <Button variant="outline" size="sm" aria-label={t("date.pickMonth")} onClick={onChooseMonth}>
          {title}
          <ChevronDown className="text-muted-foreground" aria-hidden />
        </Button>
        <Button variant="ghost" size="icon-sm" aria-label={t("date.nextMonth")} disabled={max !== undefined && month >= max.slice(0, 7)} onClick={() => onMonth(1)}>
          <ChevronRight />
        </Button>
      </div>
      <div className="grid grid-cols-7 gap-y-1 text-center">
        {WEEKDAYS[locale].map((w) => (
          <span key={w} className="py-1 text-xs text-muted-foreground">
            {w}
          </span>
        ))}
        {Array.from({ length: blanks }, (_, i) => (
          <span key={`b${i}`} aria-hidden />
        ))}
        {Array.from({ length: days }, (_, i) => {
          const day = `${month}-${pad(i + 1)}`;
          const selected = day === value;
          const inRange = day >= rangeFrom && day <= rangeTo;
          const disabled = (min !== undefined && day < min) || (max !== undefined && day > max);
          return (
            <button
              key={day}
              type="button"
              disabled={disabled}
              aria-pressed={selected}
              onClick={() => onPick(day)}
              className={cn(
                "tabular mx-auto size-9 rounded-lg text-sm outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-35",
                selected ? "bg-primary font-semibold text-primary-foreground" : inRange ? "bg-primary/10 hover:bg-primary/20" : "hover:bg-muted",
              )}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
}
