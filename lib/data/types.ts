import type { Aggregation, DateRange } from "@/lib/schema/dashboard";

/** One month of a metric. `value` is null when the month has no data yet. */
export interface SeriesPoint {
  /** "YYYY-MM" */
  period: string;
  value: number | null;
}

export interface SeriesQuery {
  productId: string;
  metricId: string;
  range: DateRange;
}

export interface KpiQuery {
  productId: string;
  metricIds: string[];
  aggregation: Aggregation;
  range: DateRange;
}

export interface KpiResult {
  /** Aggregated value for the selected range. */
  value: number | null;
  /** Fractional change, 0.75 = +75 %. null when there is nothing to compare with. */
  yoy: number | null;
  mom: number | null;
  /** Last month that has data, "YYYY-MM". */
  asOf: string | null;
}

/**
 * Everything the UI needs from the outside world.
 * - mock provider: lib/data/mock/provider.ts (default)
 * - API provider:  lib/data/api/provider.ts (fill in for production)
 * Pick one with NEXT_PUBLIC_DATA_MODE. See docs/API-CONTRACT.md.
 */
export interface DataProvider {
  getSeries(query: SeriesQuery): Promise<SeriesPoint[]>;
  getKpi(query: KpiQuery): Promise<KpiResult>;
}
