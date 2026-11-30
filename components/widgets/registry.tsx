/**
 * Widget registry — the one list of widget types the dashboard can render.
 *
 * To add a widget type (see docs/ADD-WIDGET.md):
 *   1. add the type name to `WidgetType` in lib/schema/dashboard.ts
 *   2. build the component in components/widgets/<type>/
 *   3. register it below (label, icon, component, sizes)
 */
import { AreaChart as AreaIcon, Hash, LineChart as LineIcon, Type as TextIcon, type LucideIcon } from "lucide-react";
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

export interface WidgetDefinition {
  label: MessageKey;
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
  settings: { compare: boolean; caption: boolean; plan: boolean; values: boolean; smooth: boolean };
}

export const widgetRegistry: Record<WidgetType, WidgetDefinition> = {
  kpi: {
    label: "widget.kpi",
    icon: Hash,
    Component: KpiWidget,
    minSize: { w: 2, h: 3 },
    multiMetric: false,
    hasData: true,
    showsTitle: true,
    settings: { compare: true, caption: true, plan: false, values: false, smooth: false },
  },
  line: {
    label: "widget.line",
    icon: LineIcon,
    Component: TrendChartWidget,
    minSize: { w: 3, h: 4 },
    multiMetric: true,
    hasData: true,
    showsTitle: true,
    settings: { compare: false, caption: false, plan: true, values: true, smooth: true },
  },
  area: {
    label: "widget.area",
    icon: AreaIcon,
    Component: TrendChartWidget,
    minSize: { w: 3, h: 4 },
    multiMetric: true,
    hasData: true,
    showsTitle: true,
    settings: { compare: false, caption: false, plan: true, values: true, smooth: true },
  },
  text: {
    label: "widget.text",
    icon: TextIcon,
    Component: TextWidget,
    minSize: { w: 2, h: 2 },
    multiMetric: false,
    hasData: false,
    showsTitle: false,
    settings: { compare: false, caption: false, plan: false, values: false, smooth: false },
  },
};

export const widgetTypes = Object.keys(widgetRegistry) as WidgetType[];
