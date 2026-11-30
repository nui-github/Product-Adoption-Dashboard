/**
 * Dashboard + Widget schema.
 *
 * This file is the single source of truth for the shape of a saved dashboard.
 * The same shape is the request/response body of the backend API described in
 * docs/API-CONTRACT.md — change both together.
 */
import { z } from "zod";

/** Text shown in the UI in both languages. */
export const LocalizedText = z.object({
  th: z.string(),
  en: z.string(),
});
export type LocalizedText = z.infer<typeof LocalizedText>;

export const WidgetType = z.enum(["kpi", "line", "area"]);
export type WidgetType = z.infer<typeof WidgetType>;

export const Aggregation = z.enum(["sum", "latest", "avg"]);
export type Aggregation = z.infer<typeof Aggregation>;

export const Comparison = z.enum(["yoy", "mom", "none"]);
export type Comparison = z.infer<typeof Comparison>;

export const NumberFormat = z.enum(["compact", "full", "percent", "million"]);
export type NumberFormat = z.infer<typeof NumberFormat>;

export const TileVariant = z.enum(["navy", "sky", "mint", "plain"]);
export type TileVariant = z.infer<typeof TileVariant>;

/** Where a widget reads its numbers from. */
export const DataSource = z.object({
  productId: z.string(),
  /** One or more metric ids from the product registry (charts may show several). */
  metricIds: z.array(z.string()).min(1),
  aggregation: Aggregation.default("sum"),
});
export type DataSource = z.infer<typeof DataSource>;

export const WidgetDisplay = z.object({
  variant: TileVariant.default("sky"),
  format: NumberFormat.default("compact"),
  compare: z.array(Comparison).default(["none"]),
  /** Small caption under the big number, e.g. "End 2024 = 50". */
  caption: LocalizedText.optional(),
  /** Charts: shade the months that have no actuals yet as "Plan". */
  showPlan: z.boolean().default(false),
  /** Charts: print the value on each point. */
  showValues: z.boolean().default(true),
});
export type WidgetDisplay = z.infer<typeof WidgetDisplay>;

/** Grid position in react-grid-layout units (12 columns, rowHeight in DashboardGrid). */
export const WidgetLayout = z.object({
  x: z.number().int().min(0),
  y: z.number().int().min(0),
  w: z.number().int().min(1),
  h: z.number().int().min(1),
});
export type WidgetLayout = z.infer<typeof WidgetLayout>;

export const Widget = z.object({
  id: z.string(),
  type: WidgetType,
  title: LocalizedText,
  source: DataSource,
  display: WidgetDisplay,
  layout: WidgetLayout,
});
export type Widget = z.infer<typeof Widget>;

export const DateRange = z.object({
  /** ISO date, inclusive. */
  from: z.string(),
  /** ISO date, inclusive. */
  to: z.string(),
});
export type DateRange = z.infer<typeof DateRange>;

export const Dashboard = z.object({
  id: z.string(),
  productId: z.string(),
  name: LocalizedText,
  templateId: z.string(),
  dateRange: DateRange,
  /** Footer line printed in present mode and exports. */
  footer: z.string().default(""),
  widgets: z.array(Widget),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Dashboard = z.infer<typeof Dashboard>;
