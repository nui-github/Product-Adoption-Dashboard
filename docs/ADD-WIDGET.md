# Add a widget type

Example: a bar chart (`bar`).

1. **Schema** — add the type to `WidgetType` in `lib/schema/dashboard.ts`:
   ```ts
   export const WidgetType = z.enum(["kpi", "line", "area", "bar"]);
   ```
   Add any new display options to `WidgetDisplay` with a `.default(...)` so old dashboards still parse.

2. **Component** — create `components/widgets/bar/bar-widget.tsx`:
   ```tsx
   "use client";
   import type { DateRange, Widget } from "@/lib/schema/dashboard";
   import { useSeries } from "../use-widget-data";

   export function BarWidget({ widget, range }: { widget: Widget; range: DateRange }) {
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
   bar: {
     label: "widget.bar",
     icon: BarChart3,
     Component: BarWidget,
     minSize: { w: 3, h: 4 },
     multiMetric: true,
     hasData: true,       // reads numbers through a data source (false for a box with its own content, like text)
     showsTitle: true,    // false = no title row; edit controls float over the corners
     settings: { compare: false, caption: false, plan: false, values: true, smooth: false },
   },
   ```

4. **Strings** — add `"widget.bar"` to both `en` and `th` in `lib/i18n/dictionaries.ts`.

5. **Settings** — if the widget needs a setting the sheet doesn't have, add a flag to
   `WidgetDefinition.settings` and a field in `components/widgets/settings/widget-settings-sheet.tsx`.

6. **Check** — `npm run typecheck && npm run lint && npm run build`, then add the widget in
   edit mode, resize it small and large, switch theme and language, and export a PNG.
