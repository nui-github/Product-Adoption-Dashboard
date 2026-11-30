/**
 * Pure helpers that turn monthly series into KPI numbers.
 * Used by the mock provider. A real backend may compute KPIs itself and the API
 * provider can then skip these, but keeping them makes the rules explicit:
 *
 *   value = aggregate(series in range)               sum | latest | avg
 *   YoY   = value / aggregate(same range last year) - 1
 *   MoM   = last month with data / the month before - 1
 */
import type { Aggregation, DateRange } from "@/lib/schema/dashboard";
import type { KpiResult, SeriesPoint } from "./types";

export function monthsInRange(range: DateRange): string[] {
  const out: string[] = [];
  const [fy, fm] = range.from.slice(0, 7).split("-").map(Number);
  const [ty, tm] = range.to.slice(0, 7).split("-").map(Number);
  let y = fy;
  let m = fm;
  while (y < ty || (y === ty && m <= tm)) {
    out.push(`${y}-${String(m).padStart(2, "0")}`);
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
  }
  return out;
}

export function shiftPeriod(period: string, months: number): string {
  const [y, m] = period.split("-").map(Number);
  const total = y * 12 + (m - 1) + months;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}`;
}

export function shiftRange(range: DateRange, months: number): DateRange {
  const shift = (iso: string) => {
    const p = shiftPeriod(iso.slice(0, 7), months);
    return `${p}${iso.slice(7)}`;
  };
  return { from: shift(range.from), to: shift(range.to) };
}

export function aggregate(points: SeriesPoint[], agg: Aggregation): number | null {
  const values = points.map((p) => p.value).filter((v): v is number => v !== null);
  if (values.length === 0) return null;
  switch (agg) {
    case "sum":
      return values.reduce((a, b) => a + b, 0);
    case "avg":
      return values.reduce((a, b) => a + b, 0) / values.length;
    case "latest":
      return values[values.length - 1];
  }
}

export function change(current: number | null, previous: number | null): number | null {
  if (current === null || previous === null || previous === 0) return null;
  return current / previous - 1;
}

/** Adds several series month by month (null + null = null). */
export function sumSeries(list: SeriesPoint[][]): SeriesPoint[] {
  if (list.length === 1) return list[0];
  const periods = list[0]?.map((p) => p.period) ?? [];
  return periods.map((period, i) => {
    const vals = list.map((s) => s[i]?.value ?? null).filter((v): v is number => v !== null);
    return { period, value: vals.length ? vals.reduce((a, b) => a + b, 0) : null };
  });
}

/**
 * @param current  series for the selected range
 * @param lastYear series for the same range one year earlier
 * @param withPrev series for the selected range plus one month before it (for MoM)
 */
export function computeKpi(
  current: SeriesPoint[],
  lastYear: SeriesPoint[],
  withPrev: SeriesPoint[],
  agg: Aggregation,
): KpiResult {
  const value = aggregate(current, agg);
  const yoy = change(value, aggregate(lastYear, agg));

  const withData = withPrev.filter((p) => p.value !== null);
  const last = withData[withData.length - 1];
  let mom: number | null = null;
  if (last) {
    const prevPeriod = shiftPeriod(last.period, -1);
    const prev = withPrev.find((p) => p.period === prevPeriod);
    mom = change(last.value, prev?.value ?? null);
  }
  return { value, yoy, mom, asOf: last?.period ?? null };
}
