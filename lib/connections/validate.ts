import type { MessageKey } from "@/lib/i18n/dictionaries";
import type { ConnectionType, ProductConnection } from "@/lib/schema/connection";
import { SECRET_REF, fillTemplate, isExcelFileUrl, type RequestContext } from "./execute";

/** field path ("rest.url", "rest.auth.secretRef", …) -> message key. Empty = valid. */
export type ConnectionErrors = Record<string, MessageKey>;

/** Sample values used to check that templates become valid URLs / JSON. */
export const SAMPLE_CONTEXT: RequestContext = {
  productId: "product",
  metric: "metric",
  from: "2025-01-01",
  to: "2025-04-30",
};

function checkUrl(url: string): MessageKey | null {
  if (!url.trim()) return "conn.err.required";
  try {
    const u = new URL(fillTemplate(url, SAMPLE_CONTEXT));
    const local = u.hostname === "localhost" || u.hostname === "127.0.0.1";
    return u.protocol === "https:" || (local && u.protocol === "http:") ? null : "conn.err.url";
  } catch {
    return "conn.err.url";
  }
}

function checkJson(text: string): MessageKey | null {
  if (!text.trim()) return null;
  try {
    JSON.parse(fillTemplate(text, SAMPLE_CONTEXT));
    return null;
  } catch {
    return "conn.err.json";
  }
}

/** Validates one connection (the other is a draft until it is opened). Which columns a metric reads is not checked here. */
export function validateConnection(conn: ProductConnection, type: ConnectionType): ConnectionErrors {
  const e: ConnectionErrors = {};

  if (type === "rest") {
    const c = conn.rest;
    const url = checkUrl(c.url);
    if (url) e["rest.url"] = url;
    if (c.method === "POST") {
      const body = checkJson(c.body);
      if (body) e["rest.body"] = body;
    }
    const a = c.auth;
    if (a.type !== "none") {
      if (!a.secretRef.trim()) e["rest.auth.secretRef"] = "conn.err.required";
      else if (!SECRET_REF.test(a.secretRef)) e["rest.auth.secretRef"] = "conn.err.secretRef";
      if (a.type === "apiKey" && !a.headerName.trim()) e["rest.auth.headerName"] = "conn.err.required";
      if (a.type === "basic" && !a.username.trim()) e["rest.auth.username"] = "conn.err.required";
    }
  }

  if (type === "excel") {
    const c = conn.excel;
    if (!c.account) e["excel.account"] = "conn.err.notSignedIn";
    if (!c.fileUrl.trim()) e["excel.fileUrl"] = "conn.err.required";
    else if (!isExcelFileUrl(c.fileUrl)) e["excel.fileUrl"] = "conn.err.excelUrl";
  }

  return e;
}

/** True when the connection's settings are complete (the simulated build never checks that it really answers). */
export const isConnectionReady = (conn: ProductConnection, type: ConnectionType): boolean =>
  Object.keys(validateConnection(conn, type)).length === 0;

/** True when the REST connection's request mentions {metric}, so each metric needs its own name in the source system. */
export function usesMetricPlaceholder(conn: ProductConnection): boolean {
  const r = conn.rest;
  const texts = [r.url, r.body, ...r.query.map((q) => q.value), ...r.headers.map((h) => h.value)];
  return texts.some((t) => t.includes("{metric}"));
}
