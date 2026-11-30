import { computeKpi, monthsInRange, shiftRange, sumSeries } from "../kpi";
import type { DataProvider, KpiQuery, SeriesPoint, SeriesQuery } from "../types";
import { getMetric } from "@/lib/products/registry";
import { generatedSeries, mockData } from "./data";

/**
 * Optional simulated latency (ms) to review loading states:
 * NEXT_PUBLIC_MOCK_LATENCY_MS=400 npm run dev. Default 0 = instant.
 */
const LATENCY_MS = Number(process.env.NEXT_PUBLIC_MOCK_LATENCY_MS ?? 0);
const wait = () => (LATENCY_MS > 0 ? new Promise((r) => setTimeout(r, LATENCY_MS)) : Promise.resolve());

function readSeries({ productId, metricId, range }: SeriesQuery): SeriesPoint[] {
  // Built-in products have hand-written numbers; a workspace created in the app gets seeded sample numbers.
  const def = mockData[productId] ? undefined : getMetric(productId, metricId);
  const metric = mockData[productId]?.[metricId] ?? (def ? generatedSeries(productId, metricId, def.kind) : {});
  return monthsInRange(range).map((period) => {
    const [y, m] = period.split("-");
    const value = metric[y]?.[Number(m) - 1];
    return { period, value: value ?? null };
  });
}

export const mockProvider: DataProvider = {
  async getSeries(query) {
    await wait();
    return readSeries(query);
  },

  async getKpi({ productId, metricIds, aggregation, range }: KpiQuery) {
    await wait();
    const read = (r: typeof range) =>
      sumSeries(metricIds.map((metricId) => readSeries({ productId, metricId, range: r })));
    const withPrevRange = { from: shiftRange(range, -1).from, to: range.to };
    return computeKpi(read(range), read(shiftRange(range, -12)), read(withPrevRange), aggregation);
  },
};
