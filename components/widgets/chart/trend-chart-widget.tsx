"use client";

import { useMemo } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  Line,
  LineChart,
  ReferenceArea,
  XAxis,
  YAxis,
} from "recharts";
import { Button } from "@/components/ui/button";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { monthsInRange } from "@/lib/data/kpi";
import { formatNumber, formatPeriod } from "@/lib/format";
import { useI18n } from "@/lib/i18n/provider";
import { getMetric } from "@/lib/products/registry";
import type { DateRange, Widget } from "@/lib/schema/dashboard";
import { useSeries } from "../use-widget-data";
import { WidgetMessage } from "../widget-frame";

/** Series colours in fixed order (never cycled past 4 — see docs/DESIGN-SYSTEM.md). */
const SERIES_COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)"];

/**
 * With "show plan" on, the x-axis runs to December of the end year and the
 * months after the selected range are shaded as plan (like the original report).
 */
function chartRange(range: DateRange, showPlan: boolean): DateRange {
  if (!showPlan) return range;
  return { from: range.from, to: `${range.to.slice(0, 4)}-12-31` };
}

export function TrendChartWidget({ widget, range }: { widget: Widget; range: DateRange }) {
  const { t, l, locale } = useI18n();
  // A chart always has a data source (the registry marks it hasData); only text boxes have none.
  const { display } = widget;
  const source = widget.source!;
  const fullRange = useMemo(() => chartRange(range, display.showPlan), [range, display.showPlan]);
  const { state, retry } = useSeries(source, fullRange);

  const metricIds = source.metricIds.slice(0, SERIES_COLORS.length);
  const lastActual = range.to.slice(0, 7);

  const config = useMemo<ChartConfig>(
    () =>
      Object.fromEntries(
        metricIds.map((id, i) => [
          `s${i}`,
          { label: l(getMetric(source.productId, id)?.label) || id, color: SERIES_COLORS[i] },
        ]),
      ),
    [metricIds, source.productId, l],
  );

  const rows = useMemo(() => {
    if (state.status !== "ready") return [];
    return monthsInRange(fullRange).map((period, i) => {
      const row: Record<string, string | number | null> = { period, label: formatPeriod(period, locale) };
      state.data.slice(0, SERIES_COLORS.length).forEach((series, s) => {
        row[`s${s}`] = period > lastActual ? null : (series[i]?.value ?? null);
      });
      return row;
    });
  }, [state, fullRange, lastActual, locale]);

  if (state.status === "loading") {
    return <div className="mx-4 mb-4 h-[calc(100%-1rem)] animate-pulse rounded-lg bg-muted" aria-busy />;
  }
  if (state.status === "error") {
    return (
      <WidgetMessage action={<Button size="sm" variant="outline" onClick={retry}>{t("widget.retry")}</Button>}>
        {t("widget.error")}
      </WidgetMessage>
    );
  }
  const hasData = rows.some((r) => metricIds.some((_, i) => r[`s${i}`] !== null));
  if (!hasData) return <WidgetMessage>{t("widget.noData")}</WidgetMessage>;

  const planStart = rows.find((r) => (r.period as string) > lastActual);
  const planEnd = rows[rows.length - 1];
  const multi = metricIds.length > 1;
  const showLabels = display.showValues && !multi;
  const fmt = (v: number) => formatNumber(v, display.format === "million" ? "compact" : display.format, locale);

  const Chart = widget.type === "area" ? AreaChart : widget.type === "bar" ? BarChart : LineChart;
  const stacked = widget.type === "bar" && display.stacked && multi;

  return (
    <ChartContainer config={config} className="aspect-auto h-full w-full px-2 pb-2">
      <Chart
        data={rows}
        margin={{ top: showLabels ? 22 : 8, right: 16, left: 0, bottom: 0 }}
        accessibilityLayer
        {...(widget.type === "bar" ? { barCategoryGap: "22%", barGap: 2 } : {})}
      >
        <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
        {display.showPlan && planStart && (
          <ReferenceArea
            x1={planStart.label as string}
            x2={planEnd.label as string}
            fill="var(--chart-plan)"
            stroke="none"
            ifOverflow="extendDomain"
            label={{ value: t("widget.plan"), position: "insideTopLeft", fill: "var(--muted-foreground)", fontSize: 11, fontWeight: 600 }}
          />
        )}
        <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} interval="preserveStartEnd" minTickGap={4} />
        <YAxis tickLine={false} axisLine={false} width={44} tickFormatter={fmt} allowDecimals={false} domain={[0, "auto"]} />
        <ChartTooltip
          cursor={widget.type === "bar" ? { fill: "var(--muted)", opacity: 0.5 } : { strokeDasharray: "3 3" }}
          content={<ChartTooltipContent indicator={widget.type === "bar" ? "dot" : "line"} />}
        />
        {multi && <ChartLegend verticalAlign="top" content={<ChartLegendContent className="pt-0 pb-2" />} />}

        {metricIds.map((_, i) => {
          const key = `s${i}`;
          const color = `var(--color-${key})`;
          const common = {
            dataKey: key,
            stroke: color,
            strokeWidth: 2,
            connectNulls: false,
            isAnimationActive: false,
            dot: { r: 4, fill: color, stroke: "var(--card)", strokeWidth: 2 },
            activeDot: { r: 6, stroke: "var(--card)", strokeWidth: 2 },
            // "monotone" curves never dip below or above the points they join (a count can't go negative).
            type: (display.smooth ? "monotone" : "linear") as "monotone" | "linear",
          };
          const labels = showLabels ? (
            <LabelList
              dataKey={key}
              position="top"
              offset={10}
              className="fill-foreground"
              fontSize={11}
              fontWeight={600}
              formatter={(v: unknown) => (typeof v === "number" ? fmt(v) : "")}
            />
          ) : null;
          if (widget.type === "bar") {
            const last = i === metricIds.length - 1;
            return (
              <Bar
                key={key}
                dataKey={key}
                fill={color}
                isAnimationActive={false}
                maxBarSize={36}
                // Rounded top ends on the baseline; in a stack only the top segment is rounded, and segments
                // are parted by a 2px gap in the card colour.
                radius={stacked && !last ? 0 : [4, 4, 0, 0]}
                stackId={stacked ? "stack" : undefined}
                stroke={stacked ? "var(--card)" : undefined}
                strokeWidth={stacked ? 2 : 0}
              >
                {labels}
              </Bar>
            );
          }
          return widget.type === "area" ? (
            <Area key={key} {...common} fill={color} fillOpacity={0.14}>{labels}</Area>
          ) : (
            <Line key={key} {...common}>{labels}</Line>
          );
        })}
      </Chart>
    </ChartContainer>
  );
}
