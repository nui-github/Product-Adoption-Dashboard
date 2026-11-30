/**
 * Where uploaded images live.
 * - local (default): this browser's localStorage. Images do NOT follow the dashboard to another browser.
 * - api: POST/GET /assets on the backend (TODO, docs/API-CONTRACT.md "Assets").
 * Same switch as dashboards: NEXT_PUBLIC_DASHBOARD_STORE = "local" | "api".
 *
 * A widget stores only the asset id, so swapping the store needs no change to saved dashboards.
 */
import { newId } from "@/lib/id";
import { ImageError, type NewAsset, type StoredAsset } from "./types";

export interface AssetRepository {
  put(asset: NewAsset): Promise<StoredAsset>;
  get(id: string): Promise<StoredAsset | null>;
}

const KEY = "aibox-adoption:assets:v1";

function readAll(): Record<string, StoredAsset> {
  try {
    return JSON.parse(window.localStorage.getItem(KEY) ?? "{}") as Record<string, StoredAsset>;
  } catch {
    return {};
  }
}

const localAssets: AssetRepository = {
  async put(asset) {
    const stored: StoredAsset = { ...asset, id: newId() };
    try {
      window.localStorage.setItem(KEY, JSON.stringify({ ...readAll(), [stored.id]: stored }));
    } catch {
      // QuotaExceededError: localStorage holds roughly 5 MB per site
      throw new ImageError("storage");
    }
    return stored;
  },
  async get(id) {
    return readAll()[id] ?? null;
  },
};

const BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "/api";

/**
 * TODO(backend): upload to storage (S3, Blob, ...) and return a normal URL in `dataUrl`.
 * Validate again on the server (the browser checks can be bypassed): type by content (magic bytes), size, and SVG
 * safety. Serve user SVG only as an image (Content-Type image/svg+xml, never inlined into a page).
 * Contract: docs/API-CONTRACT.md, "Assets".
 */
const apiAssets: AssetRepository = {
  async put(asset) {
    const res = await fetch(`${BASE}/assets`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(asset),
    });
    if (!res.ok) throw new ImageError(res.status === 413 ? "size" : "storage");
    return (await res.json()) as StoredAsset;
  },
  async get(id) {
    const res = await fetch(`${BASE}/assets/${encodeURIComponent(id)}`, { credentials: "include" });
    return res.ok ? ((await res.json()) as StoredAsset) : null;
  },
};

export const assetRepository: AssetRepository =
  process.env.NEXT_PUBLIC_DASHBOARD_STORE === "api" ? apiAssets : localAssets;
