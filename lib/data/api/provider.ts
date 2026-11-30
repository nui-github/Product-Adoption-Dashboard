/**
 * Production data provider — TODO for the backend integration.
 *
 * Enable with NEXT_PUBLIC_DATA_MODE=api and NEXT_PUBLIC_API_BASE_URL=https://...
 * Endpoints and JSON shapes: docs/API-CONTRACT.md.
 *
 * If the API needs a secret key, do NOT put it in a NEXT_PUBLIC_ variable.
 * Add a Next.js route handler under app/api/ that calls the upstream API on the
 * server and point NEXT_PUBLIC_API_BASE_URL at "/api".
 */
import type { DataProvider, KpiResult, SeriesPoint } from "../types";

const BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "/api";

async function getJson<T>(path: string, params: Record<string, string>): Promise<T> {
  const url = `${BASE}${path}?${new URLSearchParams(params).toString()}`;
  const res = await fetch(url, { credentials: "include" });
  if (!res.ok) {
    throw new Error(`GET ${path} failed: ${res.status} ${res.statusText}`);
  }
  return (await res.json()) as T;
}

export const apiProvider: DataProvider = {
  async getSeries({ productId, metricId, range }) {
    const body = await getJson<{ points: SeriesPoint[] }>(
      `/products/${encodeURIComponent(productId)}/metrics/${encodeURIComponent(metricId)}/series`,
      { from: range.from, to: range.to, interval: "month" },
    );
    return body.points;
  },

  async getKpi({ productId, metricIds, aggregation, range }) {
    return getJson<KpiResult>(`/products/${encodeURIComponent(productId)}/kpi`, {
      metrics: metricIds.join(","),
      aggregation,
      from: range.from,
      to: range.to,
    });
  },
};
