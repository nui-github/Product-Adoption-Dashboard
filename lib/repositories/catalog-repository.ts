/**
 * Where the metrics a person edited on a BUILT-IN product (Ai-BOX…) are saved. The code only holds the
 * starting set (lib/products/*.ts); once someone adds, edits or deletes a metric or a group, the whole
 * catalogue of that product is saved here and used instead of the code's. A workspace created in the app keeps
 * its metrics inside the Workspace itself (workspace-repository.ts).
 * - local (default): this browser's localStorage
 * - api: GET/PUT/DELETE /products/{id}/metrics on the backend (TODO, docs/API-CONTRACT.md "Metrics")
 * Same switch as dashboards: NEXT_PUBLIC_DASHBOARD_STORE = "local" | "api".
 */
import { MetricCatalog, MetricCatalogMap } from "@/lib/schema/metric";

export interface CatalogRepository {
  /** Every built-in product that has an edited catalogue. */
  list(): Promise<Record<string, MetricCatalog>>;
  save(productId: string, catalog: MetricCatalog): Promise<MetricCatalog>;
  remove(productId: string): Promise<void>;
}

const KEY = "aibox-adoption:metric-catalogs:v1";

function readAll(): Record<string, MetricCatalog> {
  try {
    const parsed = MetricCatalogMap.safeParse(JSON.parse(window.localStorage.getItem(KEY) ?? "{}"));
    return parsed.success ? parsed.data : {};
  } catch {
    return {};
  }
}

const localCatalogs: CatalogRepository = {
  async list() {
    return readAll();
  },
  async save(productId, catalog) {
    window.localStorage.setItem(KEY, JSON.stringify({ ...readAll(), [productId]: catalog }));
    return catalog;
  },
  async remove(productId) {
    const { [productId]: _gone, ...rest } = readAll();
    void _gone;
    window.localStorage.setItem(KEY, JSON.stringify(rest));
  },
};

const BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "/api";

/** TODO(backend): store catalogues server-side. Only authorised managers may change them. */
const apiCatalogs: CatalogRepository = {
  async list() {
    const res = await fetch(`${BASE}/metric-catalogs`, { credentials: "include" });
    if (!res.ok) throw new Error(`GET metric-catalogs failed: ${res.status}`);
    return MetricCatalogMap.parse(await res.json());
  },
  async save(productId, catalog) {
    const res = await fetch(`${BASE}/products/${encodeURIComponent(productId)}/metrics`, {
      method: "PUT",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(catalog),
    });
    if (!res.ok) throw new Error(`PUT metrics failed: ${res.status}`);
    return MetricCatalog.parse(await res.json());
  },
  async remove(productId) {
    const res = await fetch(`${BASE}/products/${encodeURIComponent(productId)}/metrics`, { method: "DELETE", credentials: "include" });
    if (!res.ok && res.status !== 404) throw new Error(`DELETE metrics failed: ${res.status}`);
  },
};

export const catalogRepository: CatalogRepository =
  process.env.NEXT_PUBLIC_DASHBOARD_STORE === "api" ? apiCatalogs : localCatalogs;
