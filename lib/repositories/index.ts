import { apiRepository } from "./api";
import { localStorageRepository } from "./local-storage";
import type { DashboardRepository } from "./types";

/** NEXT_PUBLIC_DASHBOARD_STORE = "local" (default) | "api" */
export const dashboardRepository: DashboardRepository =
  process.env.NEXT_PUBLIC_DASHBOARD_STORE === "api" ? apiRepository : localStorageRepository;

export type { DashboardRepository } from "./types";
