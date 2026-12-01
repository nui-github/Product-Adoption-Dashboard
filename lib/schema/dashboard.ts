/**
 * Dashboard + Widget schema.
 *
 * This file is the single source of truth for the shape of a saved dashboard.
 * The same shape is the request/response body of the backend API described in
 * docs/API-CONTRACT.md — change both together.
 */
// zod/mini: same validation as "zod", a fraction of the bundle (tree-shakable functions
// instead of chained methods). Use z._default(x, v) for defaults and .check(...) for rules.
import * as z from "zod/mini";

/** Text shown in the UI in both languages. */
export const LocalizedText = z.object({
  th: z.string(),
  en: z.string(),
});
export type LocalizedText = z.infer<typeof LocalizedText>;

export const WidgetType = z.enum(["kpi", "line", "area", "bar", "hbar", "donut", "text"]);
export type WidgetType = z.infer<typeof WidgetType>;

export const Aggregation = z.enum(["sum", "latest", "avg"]);
export type Aggregation = z.infer<typeof Aggregation>;

export const Comparison = z.enum(["yoy", "mom", "none"]);
export type Comparison = z.infer<typeof Comparison>;

export const NumberFormat = z.enum(["compact", "full", "percent", "million"]);
export type NumberFormat = z.infer<typeof NumberFormat>;

/** clear = no background (for text boxes laid straight on the page). */
export const TileVariant = z.enum(["navy", "sky", "mint", "plain", "clear"]);
export type TileVariant = z.infer<typeof TileVariant>;

/** Where a widget reads its numbers from. */
export const DataSource = z.object({
  productId: z.string(),
  /** One or more metric ids from the product registry (charts may show several). */
  metricIds: z.array(z.string()).check(z.minLength(1)),
  aggregation: z._default(Aggregation, "sum"),
});
export type DataSource = z.infer<typeof DataSource>;

export const WidgetDisplay = z.object({
  variant: z._default(TileVariant, "sky"),
  format: z._default(NumberFormat, "compact"),
  compare: z._default(z.array(Comparison), ["none"]),
  /** Small caption under the big number, e.g. "End 2024 = 50". */
  caption: z.optional(LocalizedText),
  /** Charts: shade the months that have no actuals yet as "Plan". */
  showPlan: z._default(z.boolean(), false),
  /** Charts: print the value on each point. */
  showValues: z._default(z.boolean(), true),
  /** Line and area charts: draw smooth curves (monotone, so they never overshoot a point) instead of straight segments. On by default (also for dashboards saved before this option existed). */
  smooth: z._default(z.boolean(), true),
  /** Column charts with several metrics: stack the columns instead of placing them side by side. */
  stacked: z._default(z.boolean(), false),
});
export type WidgetDisplay = z.infer<typeof WidgetDisplay>;

/** Grid position in react-grid-layout units (12 columns, rowHeight in DashboardGrid). */
export const WidgetLayout = z.object({
  x: z.int().check(z.minimum(0)),
  y: z.int().check(z.minimum(0)),
  w: z.int().check(z.minimum(1)),
  h: z.int().check(z.minimum(1)),
});
export type WidgetLayout = z.infer<typeof WidgetLayout>;

/* ── Text box: text and images arranged inside one box ───────────────────────── */

export const FONT_FAMILIES = ["brand", "sans", "serif", "mono"] as const;
export const FontFamily = z.enum(FONT_FAMILIES);
export type FontFamily = z.infer<typeof FontFamily>;

export const TextAlign = z.enum(["left", "center", "right"]);
export type TextAlign = z.infer<typeof TextAlign>;

export const TextStyle = z.object({
  font: FontFamily,
  /** px */
  size: z.number(),
  /** 400 | 500 | 600 | 700 (the weights of the brand font that are loaded) */
  weight: z.number(),
  /**
   * "auto" = follow the box's text colour (white on navy, ink on white); a named colour (COLOR_TOKENS in
   * lib/text-widget.ts: primary, success, warning, danger, muted), which each theme draws in a shade that is
   * readable on it; or a fixed "#rrggbb".
   */
  color: z.string(),
  /** Only with a fixed `color`: the colour to use on dark themes (dark, neon, glass dark), because a fixed colour does not adapt. */
  colorDark: z.optional(z.string()),
  align: TextAlign,
});
export type TextStyle = z.infer<typeof TextStyle>;

/** One item in a text box. `kind` decides which fields are used (the others keep neutral values). */
export const ContentBlock = z.object({
  id: z.string(),
  kind: z.enum(["text", "image"]),
  /** kind = text */
  text: z.string(),
  style: TextStyle,
  /** kind = image: id of an uploaded asset (lib/assets). Never the image bytes. */
  assetId: z.string(),
  alt: z.string(),
  fit: z.enum(["contain", "cover"]),
  /** Image width as a percentage of the box (10-100). */
  width: z.number(),
  /** Image position across the box when items are stacked top to bottom. */
  align: TextAlign,
});
export type ContentBlock = z.infer<typeof ContentBlock>;

/** The arrangement inside the box (a flex layout) plus its items in order. */
export const TextContent = z.object({
  direction: z.enum(["column", "row"]),
  /** Across the direction. "stretch" makes text fill the width so its own alignment applies. */
  align: z.enum(["start", "center", "end", "stretch"]),
  /** Along the direction. */
  justify: z.enum(["start", "center", "end", "between"]),
  /** px between items */
  gap: z.number(),
  /** px inside the box edge */
  padding: z.number(),
  blocks: z.array(ContentBlock),
});
export type TextContent = z.infer<typeof TextContent>;

export const Widget = z.object({
  id: z.string(),
  type: WidgetType,
  title: LocalizedText,
  /** Data widgets (kpi, line, area) only. A text box has none. */
  source: z.optional(DataSource),
  display: WidgetDisplay,
  /** Text boxes only. */
  content: z.optional(TextContent),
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
  footer: z._default(z.string(), ""),
  widgets: z.array(Widget),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Dashboard = z.infer<typeof Dashboard>;

export const DashboardList = z.array(Dashboard);
