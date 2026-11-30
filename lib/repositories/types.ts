import type { Dashboard } from "@/lib/schema/dashboard";

/**
 * Where saved dashboards live.
 * - localStorage (default, per browser): ./local-storage.ts
 * - backend API (TODO):                   ./api.ts
 * Switch with NEXT_PUBLIC_DASHBOARD_STORE = "local" | "api".
 */
export interface DashboardRepository {
  list(productId: string): Promise<Dashboard[]>;
  get(id: string): Promise<Dashboard | null>;
  save(dashboard: Dashboard): Promise<Dashboard>;
  remove(id: string): Promise<void>;
}
