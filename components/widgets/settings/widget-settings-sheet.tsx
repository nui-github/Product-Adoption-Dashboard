"use client";

import { useEffect } from "react";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useI18n } from "@/lib/i18n/provider";
import { getProduct, products } from "@/lib/products/registry";
import type {
  Aggregation,
  Comparison,
  NumberFormat,
  TileVariant,
  Widget,
  WidgetType,
} from "@/lib/schema/dashboard";
import { useDashboardStore } from "@/lib/store/dashboard-store";
import { cn } from "@/lib/utils";
import { widgetRegistry, widgetTypes } from "../registry";
import { variantClass } from "../widget-frame";

const MAX_SERIES = 4;
const AGGREGATIONS: Aggregation[] = ["sum", "latest", "avg"];
const FORMATS: NumberFormat[] = ["compact", "full", "million", "percent"];
const VARIANTS: TileVariant[] = ["navy", "sky", "mint", "plain"];

/** Width of the docked panel on large screens. DashboardScreen reserves the same space (PANEL_WIDTH_CLASS). */
export const PANEL_WIDTH_CLASS = "lg:w-[28rem]";

/**
 * Settings of the selected widget (`editingWidgetId` in the store).
 *
 * On large screens (>= 1024px) it is DOCKED: it sits below the app header on the right and the
 * dashboard is pushed narrower to make room (padding in DashboardScreen), so the box being edited
 * stays visible and changes can be seen as they are made. On smaller screens there is no room to
 * push, so it overlays the page. Esc or the close button closes it.
 */
export function WidgetSettingsSheet() {
  const { t, l } = useI18n();
  const widget = useDashboardStore((s) => s.dashboard?.widgets.find((w) => w.id === s.editingWidgetId));
  const editWidget = useDashboardStore((s) => s.editWidget);
  const updateWidget = useDashboardStore((s) => s.updateWidget);
  const close = () => editWidget(null);

  useEffect(() => {
    if (!widget) return;
    const onKey = (e: KeyboardEvent) => {
      // A select or menu open inside the panel handles Esc itself first.
      if (e.key === "Escape" && !e.defaultPrevented) editWidget(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [widget, editWidget]);

  if (!widget) return null;

  return (
    <aside
      aria-label={t("settings.title")}
      className={cn(
        "fixed top-14 right-0 bottom-0 z-30 flex w-full flex-col border-l bg-popover text-sm text-popover-foreground shadow-2xl sm:max-w-md lg:max-w-none lg:shadow-none",
        PANEL_WIDTH_CLASS,
        "animate-in duration-200 slide-in-from-right-6 fade-in-0 motion-reduce:animate-none",
      )}
    >
      <div className="flex items-start gap-2 border-b p-4">
        <div className="grid min-w-0 flex-1 gap-0.5">
          <h2 className="font-heading text-base font-medium text-foreground">{t("settings.title")}</h2>
          <p className="text-sm text-muted-foreground">{t("settings.description")}</p>
        </div>
        <Button variant="ghost" size="icon-sm" onClick={close} aria-label={t("common.close")}>
          <X />
        </Button>
      </div>
      <SettingsForm widget={widget} onChange={(patch) => updateWidget(widget.id, patch)} />
      <div className="grid gap-2 border-t p-4">
        <Button onClick={close}>{t("settings.done")}</Button>
        <p className="truncate text-center text-xs text-muted-foreground">{l(widget.title)}</p>
      </div>
    </aside>
  );
}

function Field({ label, htmlFor, children }: { label: string; htmlFor?: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
    </div>
  );
}

function SettingsForm({ widget, onChange }: { widget: Widget; onChange(patch: Partial<Widget>): void }) {
  const { t, l } = useI18n();
  const def = widgetRegistry[widget.type];
  const product = getProduct(widget.source.productId);
  const metrics = product?.metrics ?? [];
  const groups = [...new Set(metrics.map((m) => m.group))];
  const metricItems = metrics.map((m) => ({ value: m.id, label: l(m.label) }));

  const setSource = (patch: Partial<Widget["source"]>) => onChange({ source: { ...widget.source, ...patch } });
  const setDisplay = (patch: Partial<Widget["display"]>) => onChange({ display: { ...widget.display, ...patch } });

  const setType = (type: WidgetType) => {
    const next = widgetRegistry[type];
    onChange({
      type,
      source: { ...widget.source, metricIds: next.multiMetric ? widget.source.metricIds : widget.source.metricIds.slice(0, 1) },
      display: {
        ...widget.display,
        variant: type === "kpi" ? (widget.display.variant === "plain" ? "sky" : widget.display.variant) : "plain",
      },
      layout: {
        ...widget.layout,
        w: Math.max(widget.layout.w, next.minSize.w),
        h: Math.max(widget.layout.h, next.minSize.h),
      },
    });
  };

  const setMetric = (index: number, metricId: string) => {
    const ids = [...widget.source.metricIds];
    ids[index] = metricId;
    const metric = metrics.find((m) => m.id === metricId);
    const patch: Partial<Widget> = { source: { ...widget.source, metricIds: ids } };
    // Single-metric widgets follow the metric's natural aggregation and name.
    if (ids.length === 1 && metric) {
      patch.source!.aggregation = metric.defaultAggregation;
      patch.title = metric.label;
    }
    onChange(patch);
  };

  const renderMetricSelect = (index: number) => (
    <Select
      items={metricItems}
      value={widget.source.metricIds[index]}
      onValueChange={(v) => v && setMetric(index, v as string)}
    >
      <SelectTrigger className="w-full min-w-0 flex-1">
        <SelectValue />
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false} className="max-h-80">
        {groups.map((g) => (
          <SelectGroup key={g}>
            <SelectLabel>{g}</SelectLabel>
            {metrics
              .filter((m) => m.group === g)
              .map((m) => (
                <SelectItem key={m.id} value={m.id}>
                  {l(m.label)}
                </SelectItem>
              ))}
          </SelectGroup>
        ))}
      </SelectContent>
    </Select>
  );

  return (
    <div className="grid flex-1 content-start gap-5 overflow-y-auto p-4">
      <Field label={t("settings.type")}>
        <ToggleGroup
          variant="outline"
          spacing={0}
          value={[widget.type]}
          onValueChange={(v) => v[0] && setType(v[0] as WidgetType)}
          className="w-full"
        >
          {widgetTypes.map((type) => {
            const Icon = widgetRegistry[type].icon;
            return (
              <ToggleGroupItem key={type} value={type} className="flex-1 gap-1.5">
                <Icon /> {t(widgetRegistry[type].label)}
              </ToggleGroupItem>
            );
          })}
        </ToggleGroup>
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label={t("settings.titleTh")} htmlFor="w-title-th">
          <Input id="w-title-th" value={widget.title.th} onChange={(e) => onChange({ title: { ...widget.title, th: e.target.value } })} />
        </Field>
        <Field label={t("settings.titleEn")} htmlFor="w-title-en">
          <Input id="w-title-en" value={widget.title.en} onChange={(e) => onChange({ title: { ...widget.title, en: e.target.value } })} />
        </Field>
      </div>

      <Separator />
      <h4 className="-mb-2 text-sm font-semibold">{t("settings.source")}</h4>

      <Field label={t("settings.product")}>
        <Select
          items={products.map((p) => ({ value: p.id, label: p.name }))}
          value={widget.source.productId}
          onValueChange={(v) => {
            const p = getProduct(v as string);
            if (!p) return;
            const first = p.metrics[0];
            onChange({
              title: first.label,
              source: { productId: p.id, metricIds: [first.id], aggregation: first.defaultAggregation },
            });
          }}
        >
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent alignItemWithTrigger={false}>
            {products.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {p.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      <Field label={def.multiMetric ? t("settings.metrics") : t("settings.metric")}>
        <div className="grid gap-2">
          {widget.source.metricIds.map((id, i) => (
            <div key={`${id}-${i}`} className="flex items-center gap-2">
              {def.multiMetric && (
                <span aria-hidden className="size-3 shrink-0 rounded-full" style={{ background: `var(--chart-${i + 1})` }} />
              )}
              {renderMetricSelect(i)}
              {def.multiMetric && widget.source.metricIds.length > 1 && (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t("settings.removeMetric")}
                  onClick={() => setSource({ metricIds: widget.source.metricIds.filter((_, j) => j !== i) })}
                >
                  <X />
                </Button>
              )}
            </div>
          ))}
          {def.multiMetric && widget.source.metricIds.length < MAX_SERIES && (
            <Button
              variant="outline"
              size="sm"
              className="justify-self-start"
              onClick={() => {
                const unused = metrics.find((m) => !widget.source.metricIds.includes(m.id) && m.kind === "flow") ?? metrics[0];
                setSource({ metricIds: [...widget.source.metricIds, unused.id] });
              }}
            >
              <Plus /> {t("settings.addMetric")}
            </Button>
          )}
        </div>
      </Field>

      {widget.type === "kpi" && (
        <Field label={t("settings.aggregation")}>
          <ToggleGroup
            variant="outline"
            spacing={0}
            value={[widget.source.aggregation]}
            onValueChange={(v) => v[0] && setSource({ aggregation: v[0] as Aggregation })}
            className="w-full"
          >
            {AGGREGATIONS.map((a) => (
              <ToggleGroupItem key={a} value={a} className="flex-1">
                {t(`settings.agg.${a}`)}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </Field>
      )}

      <Separator />

      <Field label={t("settings.format")}>
        <Select
          items={FORMATS.map((f) => ({ value: f, label: t(`settings.fmt.${f}`) }))}
          value={widget.display.format}
          onValueChange={(v) => v && setDisplay({ format: v as NumberFormat })}
        >
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent alignItemWithTrigger={false}>
            {FORMATS.map((f) => (
              <SelectItem key={f} value={f}>
                {t(`settings.fmt.${f}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      {def.settings.compare && (
        <Field label={t("settings.compare")}>
          <ToggleGroup
            multiple
            variant="outline"
            spacing={0}
            value={widget.display.compare.filter((c) => c !== "none")}
            onValueChange={(v) => setDisplay({ compare: v.length ? (v as Comparison[]) : ["none"] })}
          >
            <ToggleGroupItem value="yoy" className="px-4">{t("compare.yoy")}</ToggleGroupItem>
            <ToggleGroupItem value="mom" className="px-4">{t("compare.mom")}</ToggleGroupItem>
          </ToggleGroup>
        </Field>
      )}

      {widget.type === "kpi" && (
        <Field label={t("settings.variant")}>
          <div role="radiogroup" aria-label={t("settings.variant")} className="flex flex-wrap gap-2">
            {VARIANTS.map((v) => (
              <button
                key={v}
                type="button"
                role="radio"
                aria-checked={widget.display.variant === v}
                onClick={() => setDisplay({ variant: v })}
                className={cn(
                  "flex h-10 min-w-20 items-center justify-center rounded-lg border px-3 text-xs font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  variantClass[v],
                  widget.display.variant === v && "ring-2 ring-primary ring-offset-2 ring-offset-background",
                )}
              >
                {t(`settings.var.${v}`)}
              </button>
            ))}
          </div>
        </Field>
      )}

      {def.settings.caption && (
        <div className="grid grid-cols-2 gap-3">
          <Field label={t("settings.captionTh")} htmlFor="w-cap-th">
            <Input
              id="w-cap-th"
              value={widget.display.caption?.th ?? ""}
              onChange={(e) => setDisplay({ caption: { th: e.target.value, en: widget.display.caption?.en ?? "" } })}
            />
          </Field>
          <Field label={t("settings.captionEn")} htmlFor="w-cap-en">
            <Input
              id="w-cap-en"
              value={widget.display.caption?.en ?? ""}
              onChange={(e) => setDisplay({ caption: { th: widget.display.caption?.th ?? "", en: e.target.value } })}
            />
          </Field>
        </div>
      )}

      {def.settings.plan && (
        <div className="flex items-center justify-between gap-4">
          <Label htmlFor="w-plan">{t("settings.showPlan")}</Label>
          <Switch id="w-plan" checked={widget.display.showPlan} onCheckedChange={(c) => setDisplay({ showPlan: c })} />
        </div>
      )}
      {def.settings.values && (
        <div className="flex items-center justify-between gap-4">
          <Label htmlFor="w-values">{t("settings.showValues")}</Label>
          <Switch id="w-values" checked={widget.display.showValues} onCheckedChange={(c) => setDisplay({ showValues: c })} />
        </div>
      )}
    </div>
  );
}
