import { apiProvider } from "./api/provider";
import { mockProvider } from "./mock/provider";
import { MOCK_DATA_END } from "./mock/data";
import type { DataProvider } from "./types";

/**
 * The one place the app decides where numbers come from.
 * NEXT_PUBLIC_DATA_MODE = "mock" (default) | "api"
 */
export const dataProvider: DataProvider =
  process.env.NEXT_PUBLIC_DATA_MODE === "api" ? apiProvider : mockProvider;

export * from "./types";

/**
 * "Today" for date-range presets and default ranges. The mock reaches the current month, so this
 * is the real date in both modes (kept as a function so a fixed demo date can be set in one place).
 */
export function dataAsOf(): string {
  if (process.env.NEXT_PUBLIC_DATA_MODE === "api") return new Date().toISOString().slice(0, 10);
  return MOCK_DATA_END;
}
