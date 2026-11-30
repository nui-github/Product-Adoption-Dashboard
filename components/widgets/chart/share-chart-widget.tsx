"use client";

import { useMemo } from "react";
import { Cell, Pie, PieChart } from "recharts";
import { Button } from "@/components/ui/button";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { aggregate } from "@/lib/data/kpi";
import { formatNumber } from "@/lib/format";
import { useI18n } from "@/lib/i18n/provider";
import { getMetric } from "@/lib/products/registry";
import type { DateRange, Widget } from "@/lib/schema/dashboard";
import { useSeries } from "../use-widget-data";
import { WidgetMessage } from "../widget-frame";

/** Series colours in fixed order (never cycled past 4, see docs/DESIGN-SYSTEM.md). */
const COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)"];

interface Item {
  id: string;
  label: string;
  color: string;
  /** The metric reduced over the date range (sum, latest or average, per the box's setting). 0 when it has no data. */
  value: number;
  hasData: boolean;
}

/**
 * Compares metrics with one number each over the date range: `hbar` draws horizontal bars, `donut` draws each
 * metric's share of the total. Same data as the other charts (useSeries), reduced with `source.aggregation`.
 * The bars are plain HTML/CSS (they stay readable and responsive at any size); the donut is a Recharts pie.
 */
export function ShareChartWidget({ widget, range }: { widget: Widget; range: DateRange }) {
  const { t, l, locale } = useI18n();
  const { display } = widget;
  const source = widget.source!;
  const { state, retry } = useSeries(source, range);
  const metricIds = source.metricIds.slice(0, COLORS.length);

  const items = useMemo<Item[]>(() => {
    if (state.status !== "ready") return [];
    return metricIds.map((id, i) => {
      const value = aggregate(state.data[i] ?? [], source.aggregation);
      return { id, label: l(getMetric(source.productId, id)?.label) || id, color: COLORS[i], value: value ?? 0, hasData: value !== null };
    });
  }, [state, metricIds, source.aggregation, source.productId, l]);

  const config = useMemo<ChartConfig>(
    () => Object.fromEntries(items.map((it) => [it.id, { label: it.label, color: it.color }])),
    [items],
  );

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
  if (!items.some((it) => it.hasData)) return <WidgetMessage>{t("widget.noData")}</WidgetMessage>;

  const fmt = (v: number) => formatNumber(v, display.format === "million" ? "compact" : display.format, locale);
  const total = items.reduce((sum, it) => sum + Math.max(0, it.value), 0);

  if (widget.type === "donut") {
    return (
      <div className="flex h-full min-h-0 flex-col items-center gap-3 px-4 pb-4 @[260px]:px-5 @[440px]:flex-row @[440px]:gap-6">
        {/* Side by side (wide box): the donut needs an explicit height, items-center would collapse it to 0. */}
        <div className="relative min-h-0 w-full flex-1 @[440px]:h-full @[440px]:w-1/2 @[440px]:flex-none">
          <ChartContainer config={config} className="absolute inset-0 aspect-auto h-full w-full">
            <PieChart>
              <ChartTooltip content={<ChartTooltipContent hideLabel />} />
              <Pie
                data={items.map((it) => ({ key: it.id, name: it.label, value: Math.max(0, it.value) }))}
                dataKey="value"
                nameKey="name"
                innerRadius="62%"
                outerRadius="100%"
                paddingAngle={items.length > 1 ? 2 : 0}
                stroke="var(--card)"
                strokeWidth={items.length > 1 ? 2 : 0} // a lone slice is a full ring: no seam
                isAnimationActive={false}
              >
                {items.map((it) => (
                  <Cell key={it.id} fill={it.color} />
                ))}
              </Pie>
            </PieChart>
          </ChartContainer>
          {/* The total sits in the hole; plain HTML so it is always centred and crisp. */}
          <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
            <span className="text-xs text-muted-foreground">{t("chart.total")}</span>
            <span className="tabular text-xl leading-tight font-bold @[440px]:text-2xl">{fmt(total)}</span>
          </div>
        </div>
        <ul className="grid w-full shrink-0 gap-2 @[440px]:w-auto @[440px]:min-w-0 @[440px]:flex-1">
          {items.map((it) => (
            <li key={it.id} className="flex min-w-0 items-center gap-2 text-sm">
              <span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ background: it.color }} />
              <span className="min-w-0 flex-1 truncate">{it.label}</span>
              <span className="tabular shrink-0 font-semibold">{fmt(it.value)}</span>
              <span className="tabular w-11 shrink-0 text-right text-xs text-muted-foreground">
                {total > 0 ? `${Math.round((Math.max(0, it.value) / total) * 100)}%` : "–"}
              </span>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  // hbar: each bar is as long as its share of the largest value.
  const max = Math.max(...items.map((it) => it.value), 0);
  return (
    <ul className="flex h-full min-h-0 flex-col justify-center gap-3.5 overflow-y-auto px-4 pb-4 @[260px]:px-5">
      {items.map((it) => (
        <li key={it.id} className="grid gap-1.5">
          <div className="flex min-w-0 items-baseline gap-3 text-sm">
            <span aria-hidden className="size-2.5 shrink-0 self-center rounded-full" style={{ background: it.color }} />
            <span className="min-w-0 flex-1 truncate">{it.label}</span>
            <span className="tabular shrink-0 font-semibold">{fmt(it.value)}</span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-muted" aria-hidden>
            <div
              className="h-full rounded-full"
              style={{ width: `${max > 0 && it.value > 0 ? Math.max(2, (it.value / max) * 100) : 0}%`, background: it.color }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
