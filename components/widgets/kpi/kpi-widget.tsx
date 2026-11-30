"use client";

import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { formatChange, formatNumber, formatPeriod } from "@/lib/format";
import { useI18n } from "@/lib/i18n/provider";
import type { Comparison, DateRange, Widget } from "@/lib/schema/dashboard";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { WidgetMessage } from "../widget-frame";
import { useKpi } from "../use-widget-data";

/**
 * Big-number tile. The number scales with the tile through container query
 * units, so resizing the box in the grid resizes the number.
 */
export function KpiWidget({ widget, range }: { widget: Widget; range: DateRange }) {
  const { t, l, locale } = useI18n();
  // A KPI always has a data source (the registry marks it hasData); only text boxes have none.
  const { state, retry } = useKpi(widget.source!, range);
  const { display } = widget;
  const compares = display.compare.filter((c): c is Exclude<Comparison, "none"> => c !== "none");

  if (state.status === "loading") {
    return (
      <div className="flex h-full flex-col justify-end gap-3 px-5 pb-5" aria-busy>
        <div className="h-[clamp(2.5rem,38cqh,6rem)] w-2/3 animate-pulse rounded-lg bg-current/10" />
        <div className="h-5 w-1/3 animate-pulse rounded bg-current/10" />
      </div>
    );
  }
  if (state.status === "error") {
    return (
      <WidgetMessage
        action={
          <Button size="sm" variant="outline" onClick={retry}>
            {t("widget.retry")}
          </Button>
        }
      >
        {t("widget.error")}
      </WidgetMessage>
    );
  }

  const { value, yoy, mom, asOf } = state.data;
  if (value === null) return <WidgetMessage>{t("widget.noData")}</WidgetMessage>;
  const caption = l(display.caption);

  return (
    <div className="flex h-full flex-col justify-between gap-2 px-4 pb-4 @[220px]:px-5 @[220px]:pb-5">
      <p
        className="tabular flex-1 content-center leading-[0.9] font-bold tracking-tight text-[clamp(2rem,min(40cqh,30cqw),9rem)]"
        title={asOf ? t("widget.asOf", { period: formatPeriod(asOf, locale, true) }) : undefined}
      >
        {formatNumber(value, display.format, locale)}
      </p>

      <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-2">
        {caption && <p className="text-xs leading-snug opacity-75 @[260px]:text-sm">{caption}</p>}
        {compares.length > 0 && (
          <div className="ml-auto flex flex-wrap justify-end gap-1.5">
            {compares.map((c) => (
              <ChangeBadge key={c} label={t(`compare.${c}`)} change={c === "yoy" ? yoy : mom} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/** Up = brand green, down = orange. Always paired with an arrow so colour is not the only cue. */
function ChangeBadge({ label, change }: { label: string; change: number | null }) {
  if (change === null) {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-current/10 px-2 py-1 text-xs font-semibold">
        <Minus className="size-3.5" /> {label}
      </span>
    );
  }
  const up = change > 0;
  const down = change < 0;
  const Icon = up ? ArrowUpRight : down ? ArrowDownRight : Minus;
  return (
    <span
      className={cn(
        "tabular inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold @[260px]:text-sm",
        up && "bg-trend-up text-brand-navy",
        down && "bg-trend-down text-brand-navy",
        !up && !down && "bg-current/10",
      )}
    >
      <Icon className="size-3.5 @[260px]:size-4" strokeWidth={2.5} />
      {formatChange(change)}
      <span className="font-medium opacity-80">{label}</span>
    </span>
  );
}
