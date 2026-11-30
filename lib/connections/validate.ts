import type { MessageKey } from "@/lib/i18n/dictionaries";
import type { Product } from "@/lib/products/registry";
import type { Auth, ProductConnection } from "@/lib/schema/connection";
import { SECRET_REF, fillTemplate, type RequestContext } from "./execute";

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

function checkAuth(auth: Auth, prefix: string, errors: ConnectionErrors) {
  if (auth.type === "none") return;
  if (!auth.secretRef.trim()) errors[`${prefix}.secretRef`] = "conn.err.required";
  else if (!SECRET_REF.test(auth.secretRef)) errors[`${prefix}.secretRef`] = "conn.err.secretRef";
  if (auth.type === "apiKey" && !auth.headerName.trim()) errors[`${prefix}.headerName`] = "conn.err.required";
  if (auth.type === "basic" && !auth.username.trim()) errors[`${prefix}.username`] = "conn.err.required";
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
    checkAuth(c.auth, "rest.auth", e);
    need("rest.mapping.periodField", c.mapping.periodField);
    need("rest.mapping.valueField", c.mapping.valueField);
  }

  if (conn.active === "graphql") {
    const c = conn.graphql;
    const url = checkUrl(c.url);
    if (url) e["graphql.url"] = url;
    need("graphql.query", c.query);
    const vars = checkJson(c.variables);
    if (vars) e["graphql.variables"] = vars;
    checkAuth(c.auth, "graphql.auth", e);
    need("graphql.mapping.periodField", c.mapping.periodField);
    need("graphql.mapping.valueField", c.mapping.valueField);
  }

  if (conn.active === "file") {
    const c = conn.file;
    if (c.kind === "upload" && !c.fileName) e["file.fileName"] = "conn.err.noFile";
    if (c.kind === "sheets") {
      if (!c.sheetUrl.trim()) e["file.sheetUrl"] = "conn.err.required";
      else if (!/^https:\/\/docs\.google\.com\/spreadsheets\//.test(c.sheetUrl.trim())) e["file.sheetUrl"] = "conn.err.sheetUrl";
    }
    need("file.periodColumn", c.periodColumn);
    const mapped = product.metrics.some((m) => (c.metricColumns[m.id] ?? "").trim());
    if (!mapped) e["file.metricColumns"] = "conn.err.noMetricCols";
  }

  if (conn.active === "webhook") {
    const c = conn.webhook;
    need("webhook.signatureHeader", c.signatureHeader);
    if (!c.secretRef.trim()) e["webhook.secretRef"] = "conn.err.required";
    else if (!SECRET_REF.test(c.secretRef)) e["webhook.secretRef"] = "conn.err.secretRef";
  }

  return e;
}
