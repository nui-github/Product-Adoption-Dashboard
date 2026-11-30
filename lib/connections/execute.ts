/**
 * Pure helpers that turn a saved connection into an HTTP request and turn the
 * answer into monthly values. No network, no storage, no secrets in this file.
 *
 * Used today by the simulated "Test connection". A developer reuses the same
 * functions in a server route handler to make the real call (docs/DATA-CONNECTIONS.md):
 *   const req = buildRequest("rest", cfg, ctx, (ref) => process.env[ref] ?? null);
 *   const json = await (await fetch(req.url, req)).json();
 *   const { points } = extractSeries(json, cfg.mapping);
 */
import type { SeriesPoint } from "@/lib/data/types";
import type { Auth, GraphqlConfig, KeyValue, Mapping, RestConfig } from "@/lib/schema/connection";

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

/** Throws on an invalid URL or invalid JSON variables; callers show the message. */
export function buildRequest(
  kind: "rest" | "graphql",
  cfg: RestConfig | GraphqlConfig,
  ctx: RequestContext,
  secret: SecretResolver,
): BuiltRequest {
  const url = new URL(fillTemplate(cfg.url, ctx));
  const headers: Record<string, string> = { Accept: "application/json" };

  if (kind === "rest") {
    const rest = cfg as RestConfig;
    for (const { key, value } of rest.query) if (key.trim()) url.searchParams.append(key.trim(), fillTemplate(value, ctx));
    applyHeaders(headers, rest.headers, ctx);
    applyAuth(headers, rest.auth, secret);
    const body = rest.method === "POST" && rest.body.trim() ? fillTemplate(rest.body, ctx) : undefined;
    if (body) headers["Content-Type"] = "application/json";
    return { method: rest.method, url: url.toString(), headers, body };
  }

  const gql = cfg as GraphqlConfig;
  applyHeaders(headers, gql.headers, ctx);
  applyAuth(headers, gql.auth, secret);
  headers["Content-Type"] = "application/json";
  const variables = gql.variables.trim() ? JSON.parse(fillTemplate(gql.variables, ctx)) : {};
  return { method: "POST", url: url.toString(), headers, body: JSON.stringify({ query: gql.query, variables }) };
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

export interface Extracted {
  points: SeriesPoint[];
  /** Rows ignored because the month or the number was unusable. */
  skipped: number;
  /** Set when the rows could not be found at all. */
  error?: "notList";
}

/** JSON answer -> monthly points, following the saved mapping. */
export function extractSeries(json: unknown, mapping: Mapping): Extracted {
  const rows = getPath(json, mapping.dataPath);
  if (!Array.isArray(rows)) return { points: [], skipped: 0, error: "notList" };
  const points: SeriesPoint[] = [];
  let skipped = 0;
  for (const row of rows) {
    const period = String((row as Record<string, unknown>)?.[mapping.periodField] ?? "").slice(0, 7);
    const raw = (row as Record<string, unknown>)?.[mapping.valueField];
    const value = raw === null || raw === undefined || raw === "" ? null : Number(raw);
    if (!/^\d{4}-\d{2}$/.test(period) || (value !== null && Number.isNaN(value))) {
      skipped += 1;
      continue;
    }
    points.push({ period, value });
  }
  return { points, skipped };
}

/** The JSON a source following `mapping` would answer with (for the preview). */
export function sampleResponse(mapping: Mapping, points: SeriesPoint[]): unknown {
  const rows = points
    .filter((p) => p.value !== null)
    .map((p) => ({ [mapping.periodField]: p.period, [mapping.valueField]: p.value }));
  return setPath({}, mapping.dataPath, rows);
}

/** Variable names for secrets: capitals, digits, underscore. */
export const SECRET_REF = /^[A-Z][A-Z0-9_]{1,63}$/;
