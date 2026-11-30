/**
 * Backend repository — TODO for the backend integration.
 * Enable with NEXT_PUBLIC_DASHBOARD_STORE=api. Contract: docs/API-CONTRACT.md.
 */
import { Dashboard, DashboardList } from "@/lib/schema/dashboard";
import type { DashboardRepository } from "./types";

const BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "/api";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  if (!res.ok) throw new Error(`${init?.method ?? "GET"} ${path} failed: ${res.status}`);
  return res.status === 204 ? (undefined as T) : ((await res.json()) as T);
}

export const apiRepository: DashboardRepository = {
  async list(productId) {
    const body = await request<{ items: unknown[] }>(
      `/dashboards?productId=${encodeURIComponent(productId)}`,
    );
    return DashboardList.parse(body.items);
  },
  async get(id) {
    try {
      return Dashboard.parse(await request(`/dashboards/${encodeURIComponent(id)}`));
    } catch {
      return null;
    }
  },
  async save(dashboard) {
    return Dashboard.parse(
      await request(`/dashboards/${encodeURIComponent(dashboard.id)}`, {
        method: "PUT",
        body: JSON.stringify(dashboard),
      }),
    );
  },
  async remove(id) {
    await request(`/dashboards/${encodeURIComponent(id)}`, { method: "DELETE" });
  },
};
