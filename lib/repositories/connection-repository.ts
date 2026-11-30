/**
 * Where each product's data-source setting is saved.
 * - local (default): this browser's localStorage
 * - api: PUT/GET /products/{id}/connection on the backend (TODO, docs/API-CONTRACT.md)
 * Same switch as dashboards: NEXT_PUBLIC_DASHBOARD_STORE = "local" | "api".
 *
 * Only secret NAMES are saved, never secret values (lib/schema/connection.ts).
 */
import { defaultConnection } from "@/lib/connections/defaults";
import { ProductConnection } from "@/lib/schema/connection";

export interface ConnectionRepository {
  get(productId: string): Promise<ProductConnection>;
  save(connection: ProductConnection): Promise<ProductConnection>;
  /** Forget a product's setting (when its workspace is deleted). */
  remove(productId: string): Promise<void>;
}

const KEY = "aibox-adoption:connections:v1";

function readAll(): Record<string, unknown> {
  try {
    return JSON.parse(window.localStorage.getItem(KEY) ?? "{}") as Record<string, unknown>;
  } catch {
    return {};
  }
}

const localStorageConnections: ConnectionRepository = {
  async get(productId) {
    const parsed = ProductConnection.safeParse(readAll()[productId]);
    return parsed.success ? parsed.data : defaultConnection(productId);
  },
  async save(connection) {
    const next = { ...connection, updatedAt: new Date().toISOString() };
    window.localStorage.setItem(KEY, JSON.stringify({ ...readAll(), [connection.productId]: next }));
    return next;
  },
  async remove(productId) {
    const { [productId]: _gone, ...rest } = readAll();
    void _gone;
    window.localStorage.setItem(KEY, JSON.stringify(rest));
  },
};

const BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "/api";

/** TODO(backend): store the setting server-side. The server also reads it to make the real calls. */
const apiConnections: ConnectionRepository = {
  async get(productId) {
    const res = await fetch(`${BASE}/products/${encodeURIComponent(productId)}/connection`, { credentials: "include" });
    if (res.status === 404) return defaultConnection(productId);
    if (!res.ok) throw new Error(`GET connection failed: ${res.status}`);
    return ProductConnection.parse(await res.json());
  },
  async save(connection) {
    const res = await fetch(`${BASE}/products/${encodeURIComponent(connection.productId)}/connection`, {
      method: "PUT",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(connection),
    });
    if (!res.ok) throw new Error(`PUT connection failed: ${res.status}`);
    return ProductConnection.parse(await res.json());
  },
  async remove(productId) {
    const res = await fetch(`${BASE}/products/${encodeURIComponent(productId)}/connection`, { method: "DELETE", credentials: "include" });
    if (!res.ok && res.status !== 404) throw new Error(`DELETE connection failed: ${res.status}`);
  },
};

export const connectionRepository: ConnectionRepository =
  process.env.NEXT_PUBLIC_DASHBOARD_STORE === "api" ? apiConnections : localStorageConnections;
