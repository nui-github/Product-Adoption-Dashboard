import type { MessageKey } from "@/lib/i18n/dictionaries";
import type { Product } from "@/lib/products/registry";
import type { ProductConnection } from "@/lib/schema/connection";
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

/** Validates only the source that is active; the other configs are saved as drafts. */
export function validateConnection(conn: ProductConnection, product: Product): ConnectionErrors {
  const e: ConnectionErrors = {};
  const need = (key: string, value: string) => {
    if (!value.trim()) e[key] = "conn.err.required";
  };

  if (conn.active === "rest") {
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
    need("rest.mapping.periodField", c.mapping.periodField);
    need("rest.mapping.valueField", c.mapping.valueField);
  }

  if (conn.active === "excel") {
    const c = conn.excel;
    if (!c.account) e["excel.account"] = "conn.err.notSignedIn";
    if (!c.fileUrl.trim()) e["excel.fileUrl"] = "conn.err.required";
    else if (!isExcelFileUrl(c.fileUrl)) e["excel.fileUrl"] = "conn.err.excelUrl";
    need("excel.sheet", c.sheet);
    need("excel.periodColumn", c.periodColumn);
    if (c.range.trim() && !/^[A-Za-z]{1,3}\d{1,7}(:[A-Za-z]{1,3}\d{1,7})?$/.test(c.range.trim())) e["excel.range"] = "conn.err.range";
    const mapped = product.metrics.some((m) => (c.metricColumns[m.id] ?? "").trim());
    if (!mapped) e["excel.metricColumns"] = "conn.err.noMetricCols";
  }

  return e;
}
