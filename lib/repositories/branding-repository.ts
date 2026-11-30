/**
 * Where each workspace's branding (logo, favicon) is saved.
 * - local (default): this browser's localStorage. Images live in the asset store, which is local too, so a
 *   custom logo does NOT follow the workspace to another browser until the API store is used.
 * - api: PUT/GET /products/{id}/branding on the backend (TODO, docs/API-CONTRACT.md "Branding").
 * Same switch as dashboards: NEXT_PUBLIC_DASHBOARD_STORE = "local" | "api".
 */
import { ProductBranding, emptyBranding } from "@/lib/schema/branding";

export interface BrandingRepository {
  get(productId: string): Promise<ProductBranding>;
  save(branding: ProductBranding): Promise<ProductBranding>;
  /** Forget a workspace's branding (when the workspace is deleted). */
  remove(productId: string): Promise<void>;
}

const KEY = "aibox-adoption:branding:v1";

function readAll(): Record<string, unknown> {
  try {
    return JSON.parse(window.localStorage.getItem(KEY) ?? "{}") as Record<string, unknown>;
  } catch {
    return {};
  }
}

const localBranding: BrandingRepository = {
  async get(productId) {
    const parsed = ProductBranding.safeParse(readAll()[productId]);
    return parsed.success ? parsed.data : emptyBranding(productId);
  },
  async save(branding) {
    const next = { ...branding, updatedAt: new Date().toISOString() };
    window.localStorage.setItem(KEY, JSON.stringify({ ...readAll(), [branding.productId]: next }));
    return next;
  },
  async remove(productId) {
    const { [productId]: _gone, ...rest } = readAll();
    void _gone;
    window.localStorage.setItem(KEY, JSON.stringify(rest));
  },
};

const BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "/api";

/** TODO(backend): store branding server-side, keyed by product id. Image ids point at /assets (docs/API-CONTRACT.md). */
const apiBranding: BrandingRepository = {
  async get(productId) {
    const res = await fetch(`${BASE}/products/${encodeURIComponent(productId)}/branding`, { credentials: "include" });
    if (res.status === 404) return emptyBranding(productId);
    if (!res.ok) throw new Error(`GET branding failed: ${res.status}`);
    return ProductBranding.parse(await res.json());
  },
  async save(branding) {
    const res = await fetch(`${BASE}/products/${encodeURIComponent(branding.productId)}/branding`, {
      method: "PUT",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(branding),
    });
    if (!res.ok) throw new Error(`PUT branding failed: ${res.status}`);
    return ProductBranding.parse(await res.json());
  },
  async remove(productId) {
    const res = await fetch(`${BASE}/products/${encodeURIComponent(productId)}/branding`, { method: "DELETE", credentials: "include" });
    if (!res.ok && res.status !== 404) throw new Error(`DELETE branding failed: ${res.status}`);
  },
};

export const brandingRepository: BrandingRepository =
  process.env.NEXT_PUBLIC_DASHBOARD_STORE === "api" ? apiBranding : localBranding;
