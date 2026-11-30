import type { Aggregation, LocalizedText } from "@/lib/schema/dashboard";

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
}

export interface Product {
  id: string;
  name: string;
  /** Path under /public. Leave undefined to show the product name as text. */
  logo?: { light: string; dark: string; width: number; height: number };
  tagline: LocalizedText;
  metrics: MetricDef[];
  /** true = a workspace created in the app (lib/workspaces); it can be edited and deleted there. */
  custom?: boolean;
}
