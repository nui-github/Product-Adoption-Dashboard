/**
 * Widget registry — the one list of widget types the dashboard can render.
 *
 * To add a widget type (see docs/ADD-WIDGET.md):
 *   1. add the type name to `WidgetType` in lib/schema/dashboard.ts
 *   2. build the component in components/widgets/<type>/
 *   3. register it below (label, icon, component, sizes)
 */
import {
  AreaChart as AreaIcon,
  ChartBar as HBarIcon,
  ChartColumn as BarIcon,
  ChartPie as DonutIcon,
  Hash,
  LineChart as LineIcon,
  Type as TextIcon,
  type LucideIcon,
} from "lucide-react";
import type { MessageKey } from "@/lib/i18n/dictionaries";
import dynamic from "next/dynamic";
import type { DateRange, Widget, WidgetType } from "@/lib/schema/dashboard";
import { KpiWidget } from "./kpi/kpi-widget";
import { TextWidget } from "./text/text-widget";

// Recharts is the heaviest dependency: load it in its own chunk so KPI tiles paint
// without waiting for it. The placeholder matches the chart's loading skeleton.
const TrendChartWidget = dynamic(() => import("./chart/trend-chart-widget").then((m) => m.TrendChartWidget), {
  ssr: false,
  loading: () => <div className="mx-4 mb-4 h-[calc(100%-1rem)] animate-pulse rounded-lg bg-muted" aria-busy />,
});

// Compares metrics (one number each over the date range): horizontal bars, or a donut. Also its own chunk.
const ShareChartWidget = dynamic(() => import("./chart/share-chart-widget").then((m) => m.ShareChartWidget), {
  ssr: false,
  loading: () => <div className="mx-4 mb-4 h-[calc(100%-1rem)] animate-pulse rounded-lg bg-muted" aria-busy />,
});

/** How the settings sheet groups types: "Display as" offers number, chart and text box; a chart then has a style. */
export type WidgetCategory = "kpi" | "chart" | "text";

export interface WidgetDefinition {
  label: MessageKey;
  category: WidgetCategory;
  icon: LucideIcon;
  Component: React.ComponentType<{ widget: Widget; range: DateRange }>;
  /** Grid units (12 columns). */
  minSize: { w: number; h: number };
  /** Charts can plot several metrics; KPIs add them up. */
  multiMetric: boolean;
  /** Reads numbers through a data source (kpi, line, area). A text box doesn't. */
  hasData: boolean;
  /** Shows its title in the box header. A text box shows only its own content (the title is just its name). */
  showsTitle: boolean;
  /** Which settings the settings sheet shows for this type. */
  settings: {
    compare: boolean;
    caption: boolean;
    plan: boolean;
    values: boolean;
    smooth: boolean;
    /** Several metrics can be stacked instead of side by side. */
    stacked: boolean;
    /** The settings sheet shows sum / latest / average: the box reduces a range of months to one number per metric. */
    aggregation: boolean;
  };
}

export const widgetRegistry: Record<WidgetType, WidgetDefinition> = {
  kpi: {
    label: "widget.kpi",
    category: "kpi",
    icon: Hash,
    Component: KpiWidget,
    minSize: { w: 2, h: 3 },
    multiMetric: false,
    hasData: true,
    showsTitle: true,
    settings: { compare: true, caption: true, plan: false, values: false, smooth: false, stacked: false, aggregation: true },
  },
  line: {
    label: "widget.line",
    category: "chart",
    icon: LineIcon,
    Component: TrendChartWidget,
    minSize: { w: 3, h: 4 },
    multiMetric: true,
    hasData: true,
    showsTitle: true,
    settings: { compare: false, caption: false, plan: true, values: true, smooth: true, stacked: false, aggregation: false },
  },
  area: {
    label: "widget.area",
    category: "chart",
    icon: AreaIcon,
    Component: TrendChartWidget,
    minSize: { w: 3, h: 4 },
    multiMetric: true,
    hasData: true,
    showsTitle: true,
    settings: { compare: false, caption: false, plan: true, values: true, smooth: true, stacked: false, aggregation: false },
  },
  bar: {
    label: "widget.bar",
    category: "chart",
    icon: BarIcon,
    Component: TrendChartWidget, // same data, plan shading and tooltips as the line and area charts
    minSize: { w: 3, h: 4 },
    multiMetric: true,
    hasData: true,
    showsTitle: true,
    settings: { compare: false, caption: false, plan: true, values: true, smooth: false, stacked: true, aggregation: false },
  },
  hbar: {
    label: "widget.hbar",
    category: "chart",
    icon: HBarIcon,
    Component: ShareChartWidget,
    minSize: { w: 3, h: 3 },
    multiMetric: true,
    hasData: true,
    showsTitle: true,
    settings: { compare: false, caption: false, plan: false, values: false, smooth: false, stacked: false, aggregation: true },
  },
  donut: {
    label: "widget.donut",
    category: "chart",
    icon: DonutIcon,
    Component: ShareChartWidget,
    minSize: { w: 3, h: 4 },
    multiMetric: true,
    hasData: true,
    showsTitle: true,
    settings: { compare: false, caption: false, plan: false, values: false, smooth: false, stacked: false, aggregation: true },
  },
  text: {
    label: "widget.text",
    category: "text",
    icon: TextIcon,
    Component: TextWidget,
    minSize: { w: 2, h: 2 },
    multiMetric: false,
    hasData: false,
    showsTitle: false,
    settings: { compare: false, caption: false, plan: false, values: false, smooth: false, stacked: false, aggregation: false },
  },
};

export const widgetTypes = Object.keys(widgetRegistry) as WidgetType[];
