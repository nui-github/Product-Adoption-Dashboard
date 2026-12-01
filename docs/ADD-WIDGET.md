# Add a widget type

Example: a gauge (`gauge`). The existing types are good models: `line`, `area` and `bar` share `components/widgets/chart/trend-chart-widget.tsx`
(series over months, plan shading), `hbar` and `donut` share `chart/share-chart-widget.tsx` (one number per metric over the range), `kpi` is
`kpi/kpi-widget.tsx`. A new type that only changes how an existing chart is drawn can reuse its component, as `bar` does.

1. **Schema** — add the type to `WidgetType` in `lib/schema/dashboard.ts`:
   ```ts
   export const WidgetType = z.enum(["kpi", "line", "area", "bar", "hbar", "donut", "gauge", "text"]);
   ```
   Add any new display options to `WidgetDisplay` with a `.default(...)` so old dashboards still parse.

2. **Component** — create `components/widgets/gauge/gauge-widget.tsx`:
   ```tsx
   "use client";
   import type { DateRange, Widget } from "@/lib/schema/dashboard";
   import { useSeries } from "../use-widget-data";

   export function GaugeWidget({ widget, range }: { widget: Widget; range: DateRange }) {
     const { state, retry } = useSeries(widget.source, range);
     // handle state.status: "loading" | "error" | "ready" like TrendChartWidget
   }
   ```
   - Get data only through `useKpi` / `useSeries` (never `fetch`).
   - Fill the parent (`h-full w-full`); `WidgetFrame` already draws background and title.
   - Colours: `var(--chart-1..4)` in order; text uses theme text tokens.
   - Loading, error (with retry) and "no data" states are required.

3. **Register** — add it to `components/widgets/registry.tsx`:
   ```ts
   gauge: {
     label: "widget.gauge",
     category: "chart",   // "kpi" | "chart" | "text": the settings sheet's "Display as" offers number, chart and text box,
                          // and a chart then shows a "Chart style" picker with every type whose category is "chart"
     icon: Gauge,
     Component: GaugeWidget,
     minSize: { w: 3, h: 4 },
     multiMetric: true,
     hasData: true,       // reads numbers through a data source (false for a box with its own content, like text)
     showsTitle: true,    // false = no title row; edit controls float over the corners
     settings: { compare: false, caption: false, plan: false, values: true, smooth: false },
   },
   ```

4. **Strings** — add `"widget.gauge"` to both `en` and `th` in `lib/i18n/dictionaries.ts`.

5. **Settings** — if the widget needs a setting the sheet doesn't have, add a flag to
   `WidgetDefinition.settings` and a field in `components/widgets/settings/widget-settings-sheet.tsx`.

6. **Check** — `npm run typecheck && npm run lint && npm run build`, then add the widget in
   edit mode, resize it small and large, switch theme and language, and export a PNG.
