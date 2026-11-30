/**
 * SIMULATED connection test. Nothing leaves the browser. It checks the settings, builds the
 * request(s) the real call would send, and prints a sample answer in the shape the saved
 * settings describe (so the source owner can see what to return).
 *
 * The sample is generated from the settings, so it cannot show that they fit a REAL source.
 * The panel's "try the mapping" boxes do that: the user pastes a real JSON answer (REST) or cells
 * copied from Excel, and extractSeries() / extractFromTable() read them with the saved mapping.
 *
 * To make the test real, a developer replaces the sample with a server-side call
 * (docs/DATA-CONNECTIONS.md).
 */
import { dataAsOf } from "@/lib/data";
import { mockProvider } from "@/lib/data/mock/provider";
import type { Product } from "@/lib/products/registry";
import type { ProductConnection } from "@/lib/schema/connection";
import { buildExcelRequests, buildRequest, formatRequest, sampleResponse, type RequestContext } from "./execute";
import { validateConnection, type ConnectionErrors } from "./validate";

export interface TestResult {
  validate: { ok: boolean; errors: ConnectionErrors };
  /** Text of the request(s) the real call would send. */
  request?: string;
  /** Sample answer built FROM the settings (the shape the source must return). */
  response?: string;
  /** Excel only: signed in, and may read the file. Always true in this simulation. */
  excel?: { signedIn: boolean; fileAccess: boolean };
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function testConnection(args: {
  product: Product;
  connection: ProductConnection;
  metricId: string;
}): Promise<TestResult> {
  const { product, connection, metricId } = args;
  await wait(500);

  const errors = validateConnection(connection, product);
  const validate = { ok: Object.keys(errors).length === 0, errors };
  if (!validate.ok || connection.active === "mock") return { validate };

  const asOf = dataAsOf();
  const range = { from: `${asOf.slice(0, 4)}-01-01`, to: asOf };

  if (connection.active === "rest") {
    const cfg = connection.rest;
    const ctx: RequestContext = {
      productId: product.id,
      metric: cfg.mapping.metricKeys[metricId]?.trim() || metricId,
      ...range,
    };
    const series = await mockProvider.getSeries({ productId: product.id, metricId, range });
    return {
      validate,
      request: formatRequest(buildRequest(cfg, ctx, () => null)),
      response: JSON.stringify(sampleResponse(cfg.mapping, series), null, 2),
    };
  }

  // excel: the cells Graph would return (`values`): a header row, then one row per month
  const x = connection.excel;
  const req = buildExcelRequests(x, null);
  const mappedMetrics = product.metrics.filter((m) => (x.metricColumns[m.id] ?? "").trim());
  const allSeries = await Promise.all(
    mappedMetrics.map((m) => mockProvider.getSeries({ productId: product.id, metricId: m.id, range })),
  );
  const months = allSeries[0]?.map((p) => p.period) ?? [];
  const values = [
    [x.periodColumn, ...mappedMetrics.map((m) => x.metricColumns[m.id])],
    ...months.map((period, i) => [period, ...allSeries.map((s) => s[i]?.value ?? "")]),
  ];
  return {
    validate,
    excel: { signedIn: true, fileAccess: true },
    request: [formatRequest(req.resolve), "", "then", "", formatRequest(req.read)].join("\n"),
    response: JSON.stringify({ values }, null, 2),
  };
}
