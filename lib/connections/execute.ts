/**
 * Pure helpers that turn a saved connection into HTTP requests and turn answers into monthly
 * values. No network, no storage, no secrets and no tokens in this file.
 *
 * Used today by the simulated tests and by the mock data provider. A developer reuses the same
 * functions in a server route handler to make the real calls (docs/DATA-CONNECTIONS.md):
 *   REST : buildRequest(cfg, ctx, ref => process.env[ref] ?? null) -> fetch -> readJson(json, metric.source)
 *   Excel: buildExcelRequests(file, metric.source, accessToken) -> two Graph calls -> readTable(values, metric.source)
 * `readJson` / `readTable` pick the columns a METRIC names and combine them (lib/schema/metric.ts).
 */
import type { SeriesPoint } from "@/lib/data/types";
import type { Auth, ExcelConfig, KeyValue, RestConfig } from "@/lib/schema/connection";
import type { Combine, ExcelSource, RestSource } from "@/lib/schema/metric";

/* ───────────────────────────── REST ───────────────────────────── */

export interface RequestContext {
  productId: string;
  /** The metric's name in the source system (Mapping.metricKeys, or our id). */
  metric: string;
  /** YYYY-MM-DD */
  from: string;
  to: string;
}

export interface BuiltRequest {
  method: "GET" | "POST";
  url: string;
  headers: Record<string, string>;
  body?: string;
}

/** Placeholders: {productId} {metric} {from} {to} {fromMonth} {toMonth} */
export function fillTemplate(text: string, ctx: RequestContext): string {
  return text
    .replaceAll("{productId}", ctx.productId)
    .replaceAll("{metric}", ctx.metric)
    .replaceAll("{fromMonth}", ctx.from.slice(0, 7))
    .replaceAll("{toMonth}", ctx.to.slice(0, 7))
    .replaceAll("{from}", ctx.from)
    .replaceAll("{to}", ctx.to);
}

/** Looks up a secret by its variable name. Return null to show a placeholder instead (previews). */
export type SecretResolver = (ref: string) => string | null;

const shown = (ref: string) => `‹${ref}›`;

function applyAuth(headers: Record<string, string>, auth: Auth, secret: SecretResolver) {
  if (auth.type === "none") return;
  const value = secret(auth.secretRef);
  if (auth.type === "apiKey") headers[auth.headerName || "X-API-Key"] = value ?? shown(auth.secretRef);
  if (auth.type === "bearer") headers.Authorization = `Bearer ${value ?? shown(auth.secretRef)}`;
  if (auth.type === "basic") {
    headers.Authorization =
      value === null
        ? `Basic base64(${auth.username}:${shown(auth.secretRef)})`
        : `Basic ${btoa(`${auth.username}:${value}`)}`;
  }
}

function applyHeaders(headers: Record<string, string>, list: KeyValue[], ctx: RequestContext) {
  for (const { key, value } of list) if (key.trim()) headers[key.trim()] = fillTemplate(value, ctx);
}

/** Throws on an invalid URL; callers show the message. */
export function buildRequest(cfg: RestConfig, ctx: RequestContext, secret: SecretResolver): BuiltRequest {
  const url = new URL(fillTemplate(cfg.url, ctx));
  const headers: Record<string, string> = { Accept: "application/json" };
  for (const { key, value } of cfg.query) if (key.trim()) url.searchParams.append(key.trim(), fillTemplate(value, ctx));
  applyHeaders(headers, cfg.headers, ctx);
  applyAuth(headers, cfg.auth, secret);
  const body = cfg.method === "POST" && cfg.body.trim() ? fillTemplate(cfg.body, ctx) : undefined;
  if (body) headers["Content-Type"] = "application/json";
  return { method: cfg.method, url: url.toString(), headers, body };
}

/** Human-readable form of a request (for the preview panel). */
export function formatRequest(req: BuiltRequest): string {
  const lines = [`${req.method} ${req.url}`, ...Object.entries(req.headers).map(([k, v]) => `${k}: ${v}`)];
  if (req.body) {
    let pretty = req.body;
    try {
      pretty = JSON.stringify(JSON.parse(req.body), null, 2);
    } catch {
      /* keep as is */
    }
    lines.push("", pretty);
  }
  return lines.join("\n");
}

/** "data.points.0.value" style lookup. Empty path returns the value itself. */
export function getPath(value: unknown, path: string): unknown {
  let cur: unknown = value;
  for (const part of path.split(".").filter(Boolean)) {
    if (cur === null || typeof cur !== "object") return undefined;
    cur = (cur as Record<string, unknown>)[part];
  }
  return cur;
}

export function setPath(target: Record<string, unknown>, path: string, value: unknown): unknown {
  const parts = path.split(".").filter(Boolean);
  if (parts.length === 0) return value;
  let cur = target;
  parts.slice(0, -1).forEach((p) => {
    cur[p] = (cur[p] as Record<string, unknown>) ?? {};
    cur = cur[p] as Record<string, unknown>;
  });
  cur[parts[parts.length - 1]] = value;
  return target;
}

/** Variable names for secrets: capitals, digits, underscore. */
export const SECRET_REF = /^[A-Z][A-Z0-9_]{1,63}$/;

/* ───────────────────── cell values (JSON and Excel) ───────────────────── */

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const ym = (y: number, m: number) => `${y}-${String(m).padStart(2, "0")}`;

/**
 * A month from what a cell or field holds, as "YYYY-MM", or null if unreadable.
 * Understands: 2025-04 · 2025-04-30 · 2025/04 · "Apr 2025" · "Apr-25" · "April 2025" ·
 * and real Excel dates (serial numbers such as 45747, which Excel stores for date cells).
 * Not understood: Thai month names and Buddhist-era years; use ISO text or real dates.
 */
export function parseMonth(cell: unknown): string | null {
  if (cell === null || cell === undefined || cell === "") return null;
  if (typeof cell === "number" || (typeof cell === "string" && /^\d{4,6}(\.\d+)?$/.test(cell.trim()) && Number(cell) > 20000)) {
    const n = Number(cell);
    if (n > 20000 && n < 80000) {
      const d = new Date(Date.UTC(1899, 11, 30) + Math.floor(n) * 86_400_000);
      return ym(d.getUTCFullYear(), d.getUTCMonth() + 1);
    }
  }
  const s = String(cell).trim();
  let m = /^(\d{4})[-/](\d{1,2})(?:[-/]\d{1,2})?/.exec(s);
  if (m && Number(m[2]) >= 1 && Number(m[2]) <= 12) return ym(Number(m[1]), Number(m[2]));
  m = /^([A-Za-z]{3,9})[\s\-/,.]*(\d{2}|\d{4})$/.exec(s);
  if (m) {
    const idx = MONTHS.indexOf(m[1].slice(0, 3).toLowerCase());
    if (idx >= 0) return ym(m[2].length === 2 ? 2000 + Number(m[2]) : Number(m[2]), idx + 1);
  }
  return null;
}

/**
 * A number from a cell or field. Returns null for an empty cell ("" or "-"), undefined when it
 * is not a number (the row is skipped). Accepts "1,234" and "1 234".
 */
export function parseValue(cell: unknown): number | null | undefined {
  if (cell === null || cell === undefined) return null;
  if (typeof cell === "number") return Number.isFinite(cell) ? cell : undefined;
  const s = String(cell).trim();
  if (s === "" || s === "-" || s === "–") return null;
  const n = Number(s.replaceAll(",", "").replaceAll(/\s/g, ""));
  return Number.isNaN(n) ? undefined : n;
}

/* ───────────────────────── Excel Online (Microsoft Graph) ───────────────────────── */

/** Excel Online files live on OneDrive or SharePoint. Anything else is refused. */
export function isExcelFileUrl(text: string): boolean {
  try {
    const u = new URL(text.trim());
    if (u.protocol !== "https:") return false;
    const h = u.hostname.toLowerCase();
    return h === "onedrive.live.com" || h === "1drv.ms" || h === "sharepoint.com" || h.endsWith(".sharepoint.com");
  } catch {
    return false;
  }
}

/** Best guess of the file name from a link; the real name comes from Microsoft Graph. */
export function fileNameFromUrl(text: string): string {
  try {
    const parts = new URL(text.trim()).pathname.split("/").filter(Boolean);
    const named = [...parts].reverse().find((p) => /\.xls[xm]$/i.test(decodeURIComponent(p)));
    return named ? decodeURIComponent(named) : "Workbook.xlsx";
  } catch {
    return "Workbook.xlsx";
  }
}

/** Graph's encoding of a sharing link: "u!" + base64url(link). Lets us resolve a pasted link to a file. */
export function encodeSharingUrl(link: string): string {
  const b64 = btoa(unescape(encodeURIComponent(link.trim())));
  return `u!${b64.replace(/=+$/, "").replaceAll("/", "_").replaceAll("+", "-")}`;
}

export interface ExcelRequests {
  /** Link -> drive item (gives driveId and itemId). */
  resolve: BuiltRequest;
  /** Cells of the sheet. `{driveId}` and `{itemId}` come from the first answer. */
  read: BuiltRequest;
}

const GRAPH = "https://graph.microsoft.com/v1.0";

/**
 * The two Microsoft Graph calls that read a worksheet with a delegated token. Read-only
 * (`Files.Read`). `accessToken` null prints a placeholder (previews); never print a real one.
 * The file comes from the connection, the sheet and range from the metric.
 */
export function buildExcelRequests(
  file: Pick<ExcelConfig, "fileUrl">,
  where: Pick<ExcelSource, "sheet" | "range">,
  accessToken: string | null,
  item?: { driveId: string; itemId: string },
): ExcelRequests {
  const auth = `Bearer ${accessToken ?? "‹Microsoft access token›"}`;
  const headers = { Accept: "application/json", Authorization: auth };
  const sheet = encodeURIComponent(where.sheet.trim());
  const base = `${GRAPH}/drives/${item?.driveId ?? "{driveId}"}/items/${item?.itemId ?? "{itemId}"}/workbook/worksheets/${sheet}`;
  const cells = where.range.trim() ? `/range(address='${where.range.trim().toUpperCase()}')` : "/usedRange(valuesOnly=true)";
  return {
    resolve: { method: "GET", url: `${GRAPH}/shares/${encodeSharingUrl(file.fileUrl)}/driveItem?$select=id,name,parentReference`, headers },
    read: { method: "GET", url: `${base}${cells}?$select=values`, headers },
  };
}

/** Text copied from Excel (tab-separated cells, one row per line) -> rows of cells. */
export function parseTsv(text: string): string[][] {
  return text
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .filter((l) => l.trim())
    .map((l) => l.split("\t").map((c) => c.trim()));
}

/** "A1:N40" -> the rows and columns it covers. Anything else (or empty) returns the cells unchanged. */
export function sliceRange(rows: unknown[][], range: string): unknown[][] {
  const m = /^([A-Za-z]{1,3})(\d{1,7}):([A-Za-z]{1,3})(\d{1,7})$/.exec(range.trim());
  if (!m) return rows;
  const col = (letters: string) => [...letters.toUpperCase()].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1;
  const [c1, c2] = [col(m[1]), col(m[3])];
  const [r1, r2] = [Number(m[2]) - 1, Number(m[4]) - 1];
  return rows.slice(Math.min(r1, r2), Math.max(r1, r2) + 1).map((r) => r.slice(Math.min(c1, c2), Math.max(c1, c2) + 1));
}

/* ───────────────────── reading columns and combining them ───────────────────── */

/** One month read from the source: what each chosen column held and the number they make together. */
export interface ReadRow {
  /** "YYYY-MM" */
  period: string;
  /** In the order the columns were chosen. null = an empty cell. */
  parts: Array<number | null>;
  value: number | null;
}

export interface Reading {
  /** One row per month, oldest first (a month that appears twice keeps the last row). */
  rows: ReadRow[];
  /** Rows ignored because the month or a number could not be read. */
  skipped: number;
  /** JSON only: nothing that is a list of rows at the path. */
  notList?: boolean;
  /** The month column / field is not there. */
  missingPeriod?: boolean;
  /** Chosen number columns / fields that are not there. */
  missing: string[];
  /** Column headers / field names that are there (to say what could be chosen instead). */
  available: string[];
}

const round = (n: number) => Math.round(n * 10_000) / 10_000;

/** The number a month's columns make together. null when it can't be worked out (nothing, or dividing by 0). */
export function combineValues(op: Combine, parts: Array<number | null>): number | null {
  const present = parts.filter((p): p is number => p !== null);
  if (present.length === 0) return null;
  switch (op) {
    case "sum":
      return present.reduce((a, b) => a + b, 0);
    case "subtract": {
      if (parts[0] === null) return null;
      return parts.slice(1).reduce<number>((a, b) => a - (b ?? 0), parts[0]);
    }
    case "average":
      return round(present.reduce((a, b) => a + b, 0) / present.length);
    case "percent": {
      const [a, b] = parts;
      return a === null || b === null || a === undefined || b === undefined || b === 0 ? null : round((a / b) * 100);
    }
  }
}

function finish(rows: ReadRow[], skipped: number, available: string[]): Reading {
  const byMonth = new Map<string, ReadRow>();
  for (const r of rows) byMonth.set(r.period, r);
  return { rows: [...byMonth.values()].sort((a, b) => a.period.localeCompare(b.period)), skipped, missing: [], available };
}

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Pulls the chosen fields out of a JSON answer, one number per month. */
export function readJson(json: unknown, source: Pick<RestSource, "dataPath" | "periodField" | "valueFields" | "combine">): Reading {
  const list = getPath(json, source.dataPath);
  if (!Array.isArray(list)) return { rows: [], skipped: 0, notList: true, missing: [], available: [] };
  const objects = list.filter((r): r is Record<string, unknown> => r !== null && typeof r === "object");
  const available = [...new Set(objects.slice(0, 50).flatMap((r) => Object.keys(r)))];
  const has = (name: string) => available.some((a) => same(a, name));
  const missing = source.valueFields.filter((f) => !has(f));
  const missingPeriod = !has(source.periodField);
  if (missingPeriod || missing.length > 0) return { rows: [], skipped: 0, missingPeriod, missing, available };

  const pick = (row: Record<string, unknown>, name: string) => row[Object.keys(row).find((k) => same(k, name)) ?? name];
  const rows: ReadRow[] = [];
  let skipped = 0;
  for (const row of objects) {
    const period = parseMonth(pick(row, source.periodField));
    const parts = source.valueFields.map((f) => parseValue(pick(row, f)));
    if (!period || parts.some((p) => p === undefined)) {
      skipped += 1;
      continue;
    }
    const clean = parts as Array<number | null>;
    rows.push({ period, parts: clean, value: combineValues(source.combine, clean) });
  }
  return finish(rows, skipped + (list.length - objects.length), available);
}

/**
 * Rows of cells (first row = headers; Graph's `values`, or pasted cells) -> one number per month,
 * with the columns found by their header text (not case sensitive).
 */
export function readTable(cells: unknown[][], source: Pick<ExcelSource, "periodColumn" | "valueColumns" | "combine">): Reading {
  const header = (cells[0] ?? []).map((c) => String(c ?? "").trim());
  const available = header.filter(Boolean);
  const indexOf = (name: string) => header.findIndex((h) => h !== "" && same(h, name));
  const p = indexOf(source.periodColumn);
  const cols = source.valueColumns.map(indexOf);
  const missing = source.valueColumns.filter((_, i) => cols[i] < 0);
  const missingPeriod = p < 0;
  if (missingPeriod || missing.length > 0) return { rows: [], skipped: 0, missingPeriod, missing, available };

  const rows: ReadRow[] = [];
  let skipped = 0;
  for (const row of cells.slice(1)) {
    if (row.every((c) => c === null || c === undefined || String(c).trim() === "")) continue; // a blank line is not a problem
    const period = parseMonth(row[p]);
    const parts = cols.map((c) => parseValue(row[c]));
    if (!period || parts.some((x) => x === undefined)) {
      skipped += 1;
      continue;
    }
    const clean = parts as Array<number | null>;
    rows.push({ period, parts: clean, value: combineValues(source.combine, clean) });
  }
  return finish(rows, skipped, available);
}

/** The months of a reading as chart points. */
export const toPoints = (reading: Reading): SeriesPoint[] => reading.rows.map((r) => ({ period: r.period, value: r.value }));
