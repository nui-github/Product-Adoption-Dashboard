/**
 * SIMULATED connection test. Nothing leaves the browser. It checks the settings, builds the
 * request the real call would send, and prints a sample answer in the shape the saved mapping
 * describes (so a source owner can see what to return).
 *
 * The sample is generated from the mapping, so it cannot show that the mapping is right for a
 * real API. The panel's "try with a real answer" does that: the user pastes real JSON and
 * extractSeries() reads it with the saved mapping.
 *
 * To make the test real, a developer replaces the sample with a server-side fetch
 * (docs/DATA-CONNECTIONS.md).
 */
import { dataAsOf } from "@/lib/data";
import { mockProvider } from "@/lib/data/mock/provider";
import type { SeriesPoint } from "@/lib/data/types";
import type { Product } from "@/lib/products/registry";
import type { Mapping, ProductConnection } from "@/lib/schema/connection";
import { toCsv } from "./csv";
import { buildRequest, formatRequest, sampleResponse, type RequestContext } from "./execute";
import { validateConnection, type ConnectionErrors } from "./validate";

export interface TestResult {
  validate: { ok: boolean; errors: ConnectionErrors };
  /** Text of the request (or endpoint / file) the real call would use. */
  request?: string;
  /** Sample answer shaped by the mapping (JSON or CSV text). It is built FROM the mapping, so it
   *  shows the shape the source must return; it cannot prove the mapping fits a real answer.
   *  For that, the panel offers "try with a real answer" (extractSeries on pasted JSON). */
  response?: string;
  /** Webhook: copy-paste material for the other system. */
  webhook?: { endpoint: string; payload: string; curl: string };
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function webhookEndpoint(origin: string, productId: string) {
  return `${origin}/api/ingest/${encodeURIComponent(productId)}`;
}

export function webhookPayload(metricId: string, points: SeriesPoint[]) {
  const p = points.find((x) => x.value !== null) ?? { period: "2025-04", value: 0 };
  return JSON.stringify({ metric: metricId, period: p.period, value: p.value }, null, 2);
}

export async function testConnection(args: {
  product: Product;
  connection: ProductConnection;
  metricId: string;
  origin: string;
}): Promise<TestResult> {
  const { product, connection, metricId, origin } = args;
  await wait(500);

  const errors = validateConnection(connection, product);
  const validate = { ok: Object.keys(errors).length === 0, errors };
  if (!validate.ok || connection.active === "mock") return { validate };

  const asOf = dataAsOf();
  const range = { from: `${asOf.slice(0, 4)}-01-01`, to: asOf };
  const series = await mockProvider.getSeries({ productId: product.id, metricId, range });

  if (connection.active === "rest" || connection.active === "graphql") {
    const cfg = connection.active === "rest" ? connection.rest : connection.graphql;
    const mapping: Mapping = cfg.mapping;
    const ctx: RequestContext = {
      productId: product.id,
      metric: mapping.metricKeys[metricId]?.trim() || metricId,
      ...range,
    };
    const req = buildRequest(connection.active, cfg, ctx, () => null);
    return {
      validate,
      request: formatRequest(req),
      response: JSON.stringify(sampleResponse(mapping, series), null, 2),
    };
  }

  if (connection.active === "file") {
    const f = connection.file;
    const col = f.metricColumns[metricId]?.trim() || metricId;
    const rows = series.filter((p) => p.value !== null).map((p) => [p.period, p.value]);
    return {
      validate,
      request: f.kind === "sheets" ? `GET ${f.sheetUrl.trim()}` : `(${f.fileName})`,
      response: toCsv([f.periodColumn, col], rows),
    };
  }

  // webhook
  const w = connection.webhook;
  const endpoint = webhookEndpoint(origin, product.id);
  const payload = webhookPayload(metricId, series);
  const curl = [
    `curl -X POST '${endpoint}' \\`,
    `  -H 'Content-Type: application/json' \\`,
    `  -H '${w.signatureHeader}: sha256=<HMAC-SHA256 of the body using ‹${w.secretRef}›>' \\`,
    `  -d '${JSON.stringify(JSON.parse(payload))}'`,
  ].join("\n");
  return { validate, webhook: { endpoint, payload, curl } };
}
