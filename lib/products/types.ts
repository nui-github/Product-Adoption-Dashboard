import type { Aggregation, LocalizedText } from "@/lib/schema/dashboard";
import type { MetricSource } from "@/lib/schema/metric";

/**
 * flow  = counted per period (transactions, new clients). Sum over a range.
 * stock = a level at a point in time (total clients, users). Take the latest value.
 */
export type MetricKind = "flow" | "stock";

export interface MetricDef {
  /** Stable id used in saved dashboards and in API calls, e.g. "etax.transactions". */
  id: string;
  label: LocalizedText;
  /** Groups metrics in the widget settings picker, e.g. "E-TAX". */
  group: string;
  kind: MetricKind;
  defaultAggregation: Aggregation;
  unit?: LocalizedText;
  /** Where the numbers come from. Missing = the built-in sample numbers (mock). */
  source?: MetricSource;
}

export interface Product {
  id: string;
  name: string;
  /** Path under /public. Leave undefined to show the product name as text. */
  logo?: { light: string; dark: string; width: number; height: number };
  tagline: LocalizedText;
  metrics: MetricDef[];
  /** Metric groups in display order (a group may be empty). Missing = the groups the metrics use, in order. */
  groups?: string[];
  /** true = a workspace created in the app (lib/workspaces); it can be edited and deleted there. */
  custom?: boolean;
}
