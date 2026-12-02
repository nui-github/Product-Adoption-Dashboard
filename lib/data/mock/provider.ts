import { computeKpi, monthsInRange, shiftRange, sumSeries } from "../kpi";
import type { DataProvider, KpiQuery, SeriesPoint, SeriesQuery } from "../types";
import { readJson, readTable, sliceRange, type Reading } from "@/lib/connections/execute";
import { getMetric } from "@/lib/products/registry";
import type { MetricSource } from "@/lib/schema/metric";
import { generatedSeries, mockData } from "./data";
import { mockApiResponse, mockWorkbook } from "./samples";

/**
 * Optional simulated latency (ms) to review loading states:
 * NEXT_PUBLIC_MOCK_LATENCY_MS=400 npm run dev. Default 0 = instant.
 */
const LATENCY_MS = Number(process.env.NEXT_PUBLIC_MOCK_LATENCY_MS ?? 0);
const wait = () => (LATENCY_MS > 0 ? new Promise((r) => setTimeout(r, LATENCY_MS)) : Promise.resolve());

/**
 * A metric that reads Excel or an API gets its numbers from the sample file / sample answer (lib/data/mock/samples.ts),
 * read with the very same functions a real source goes through, so the columns it names are really added up.
 * null when the sample doesn't have what it names (a column from the person's real file): the caller then shows seeded
 * sample numbers, so a dashboard is never blank in this build. The Metrics tab's test says what is really missing.
 */
function readSource(productId: string, source: MetricSource): Map<string, number | null> | null {
  let reading: Reading;
  if (source.type === "excel") {
    const sheet = mockWorkbook(productId).sheets.find((s) => s.name.trim().toLowerCase() === source.sheet.trim().toLowerCase());
    if (!sheet) return null;
    reading = readTable(sliceRange(sheet.rows, source.range), source);
  } else if (source.type === "rest") {
    reading = readJson(mockApiResponse(productId), source);
  } else {
    return null;
  }
  return reading.rows.length > 0 ? new Map(reading.rows.map((r) => [r.period, r.value])) : null;
}

function readSeries({ productId, metricId, range }: SeriesQuery): SeriesPoint[] {
  const def = getMetric(productId, metricId);
  const fromSource = def?.source && def.source.type !== "mock" ? readSource(productId, def.source) : null;
  // Built-in products have hand-written numbers; any other metric gets seeded sample numbers.
  const metric = mockData[productId]?.[metricId] ?? (def ? generatedSeries(productId, metricId, def.kind) : {});
  return monthsInRange(range).map((period) => {
    if (fromSource) return { period, value: fromSource.get(period) ?? null };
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
