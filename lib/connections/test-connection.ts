/**
 * SIMULATED connection test. Nothing leaves the browser. It checks the settings, builds the
 * request(s) the real call would send, and shows what the source would hand back (the sample from
 * lib/data/mock/samples.ts, through lib/metrics/sample.ts) so people can see the call "works" and what
 * columns/fields they will be able to use in a metric.
 *
 * It cannot show that the settings fit a REAL source. To make it real, a developer replaces the sample
 * with a server-side call (docs/DATA-CONNECTIONS.md).
 */
import { dataAsOf } from "@/lib/data";
import { readApiAnswer, readWorkbook } from "@/lib/metrics/sample";
import { findLists } from "@/lib/metrics/inspect";
import type { ConnectionType, ProductConnection } from "@/lib/schema/connection";
import { buildExcelRequests, buildRequest, formatRequest, type RequestContext } from "./execute";
import { validateConnection, type ConnectionErrors } from "./validate";

export interface TestResult {
  validate: { ok: boolean; errors: ConnectionErrors };
  /** Plain-language outcome, when the settings were complete. */
  summary?:
    | { type: "rest"; rows: number; fields: string[] }
    | { type: "excel"; fileName: string; sheets: string[] };
  /** Text of the request(s) the real call would send (for the developer). */
  request?: string;
  /** A few rows of the sample answer (for the developer). */
  response?: string;
  /** Excel only: signed in, and may read the file. Always true in this simulation. */
  excel?: { signedIn: boolean; fileAccess: boolean };
}

export async function testConnection(args: { productId: string; connection: ProductConnection; type: ConnectionType }): Promise<TestResult> {
  const { productId, connection, type } = args;
  const errors = validateConnection(connection, type);
  const validate = { ok: Object.keys(errors).length === 0, errors };
  if (!validate.ok) return { validate };

  if (type === "rest") {
    const answer = await readApiAnswer(productId, connection);
    const asOf = dataAsOf();
    const ctx: RequestContext = { productId, metric: "‹metric›", from: `${asOf.slice(0, 4)}-01-01`, to: asOf };
    const found = findLists(answer)[0];
    const preview = JSON.stringify(answer, (_key, value) => (Array.isArray(value) ? [...value.slice(0, 2), ...(value.length > 2 ? ["…"] : [])] : value), 2);
    return {
      validate,
      summary: { type: "rest", rows: found?.rows ?? 0, fields: found?.fields.map((f) => f.name) ?? [] },
      request: formatRequest(buildRequest(connection.rest, ctx, () => null)),
      response: preview,
    };
  }

  const book = await readWorkbook(productId, connection);
  const first = book.sheets[0];
  const req = buildExcelRequests(connection.excel, { sheet: first?.name ?? "Sheet1", range: "" }, null);
  return {
    validate,
    excel: { signedIn: true, fileAccess: true },
    summary: { type: "excel", fileName: book.fileName, sheets: book.sheets.map((s) => s.name) },
    request: [formatRequest(req.resolve), "", "then", "", formatRequest(req.read)].join("\n"),
    response: JSON.stringify({ values: first?.rows.slice(0, 3) ?? [] }, null, 2),
  };
}
