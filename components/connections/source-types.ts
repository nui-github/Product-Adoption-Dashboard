import { Braces, FileSpreadsheet, FlaskConical, type LucideIcon } from "lucide-react";
import type { MetricSourceType } from "@/lib/schema/metric";

/**
 * Icon per place a metric's numbers come from (UI icons: lucide). Microsoft and Excel logos are not used:
 * Simple Icons doesn't carry them, and we don't draw brand logos by hand (docs/DESIGN-SYSTEM.md).
 * `mock` is a metric that uses the built-in sample numbers (no connection).
 */
export const sourceIcon: Record<MetricSourceType, LucideIcon> = {
  mock: FlaskConical,
  rest: Braces,
  excel: FileSpreadsheet,
};
