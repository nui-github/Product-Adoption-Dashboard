"use client";

import { useEffect } from "react";
import { PANEL_DEFAULT, PANEL_MIN, maxPanelFor } from "@/lib/panel-size";
import { ChartSpline, Plus, X } from "lucide-react";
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
import { DEFAULT_PRODUCT_ID, getProduct } from "@/lib/products/registry";
import { useProducts } from "@/lib/products/use-products";
import { defaultTextContent } from "@/lib/text-widget";
import type { Aggregation, Comparison, DataSource, NumberFormat, Widget, WidgetType } from "@/lib/schema/dashboard";
import { useDashboardStore } from "@/lib/store/dashboard-store";
import { cn } from "@/lib/utils";
import { widgetRegistry, widgetTypes, type WidgetCategory } from "../registry";
import { TextSettings } from "../text/text-settings";
import { FieldRow, WRAP_ITEM } from "./field-row";
import { VariantPicker } from "./variant-picker";

const MAX_SERIES = 4;
const CATEGORIES: WidgetCategory[] = ["kpi", "chart", "text"];
/** The type a category starts as when it is picked in "Display as". */
const CATEGORY_DEFAULT: Record<WidgetCategory, WidgetType> = { kpi: "kpi", chart: "line", text: "text" };
const CHART_TYPES = widgetTypes.filter((t) => widgetRegistry[t].category === "chart");
const AGGREGATIONS: Aggregation[] = ["sum", "latest", "avg"];
const FORMATS: NumberFormat[] = ["compact", "full", "million", "percent"];

/**
 * Drag handle on the panel's left edge. Dragging left widens the panel, right narrows it (never below
 * PANEL_MIN, about two thirds of the default, and never so wide that the dashboard loses its room).
 * Keyboard: Left/Right arrows (Shift = bigger steps), double-click resets. Hidden below 1024px,
 * where the panel overlays and has a fixed width.
 */
function ResizeHandle() {
  const { t } = useI18n();
  const width = useDashboardStore((s) => s.panelWidth);
  const resizing = useDashboardStore((s) => s.panelResizing);
  const { setPanelWidth, setPanelResizing } = useDashboardStore.getState();

  // While dragging, keep the cursor and block text selection everywhere.
  useEffect(() => {
    if (!resizing) return;
    const { cursor, userSelect } = document.body.style;
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
    return () => {
      document.body.style.cursor = cursor;
      document.body.style.userSelect = userSelect;
    };
  }, [resizing]);

  const limit = (px: number) => Math.min(px, maxPanelFor(window.innerWidth));

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={t("settings.resize")}
      aria-valuemin={PANEL_MIN}
      aria-valuemax={typeof window === "undefined" ? 720 : maxPanelFor(window.innerWidth)}
      aria-valuenow={width}
      tabIndex={0}
      title={t("settings.resize")}
      data-export-ignore
      className="group/handle absolute inset-y-0 -left-1.5 z-10 hidden w-3 cursor-col-resize touch-none items-center justify-center outline-none lg:flex"
      onPointerDown={(e) => {
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        setPanelResizing(true);
      }}
      onPointerMove={(e) => {
        // The panel is fixed to the right edge of the page area, which excludes the scrollbar.
        if (e.currentTarget.hasPointerCapture(e.pointerId)) setPanelWidth(limit(document.documentElement.clientWidth - e.clientX));
      }}
      onPointerUp={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
        setPanelResizing(false);
        setPanelWidth(useDashboardStore.getState().panelWidth, true);
      }}
      onPointerCancel={() => setPanelResizing(false)}
      onDoubleClick={() => setPanelWidth(PANEL_DEFAULT, true)}
      onKeyDown={(e) => {
        const step = e.shiftKey ? 64 : 16;
        if (e.key === "ArrowLeft") setPanelWidth(limit(width + step), true);
        else if (e.key === "ArrowRight") setPanelWidth(limit(width - step), true);
        else if (e.key === "Home") setPanelWidth(PANEL_MIN, true);
        else if (e.key === "End") setPanelWidth(maxPanelFor(window.innerWidth), true);
        else return;
        e.preventDefault();
      }}
    >
      <span
        className={cn(
          "h-12 w-1 rounded-full bg-border transition-colors group-hover/handle:bg-primary group-focus-visible/handle:bg-primary",
          resizing && "bg-primary",
        )}
      />
    </div>
  );
}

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
        "fixed top-14 right-0 bottom-0 z-30 flex w-full flex-col border-l bg-popover text-sm text-popover-foreground shadow-2xl sm:max-w-md lg:w-[var(--panel-w)] lg:max-w-none lg:shadow-none",
        "animate-in duration-200 slide-in-from-right-6 fade-in-0 motion-reduce:animate-none",
      )}
    >
      <ResizeHandle />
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
    <div className="grid min-w-0 gap-2">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
    </div>
  );
}

/** Header shared by every type (type switch, names), then the settings of that type. */
function SettingsForm({ widget, onChange }: { widget: Widget; onChange(patch: Partial<Widget>): void }) {
  const { t } = useI18n();

  const setType = (type: WidgetType) => {
    const next = widgetRegistry[type];
    const layout = {
      ...widget.layout,
      w: Math.max(widget.layout.w, next.minSize.w),
      h: Math.max(widget.layout.h, next.minSize.h),
    };

    if (!next.hasData) {
      // To a text box: keep the data source (so switching back works), add content if there is none.
      onChange({
        type,
        layout,
        content: widget.content ?? defaultTextContent(),
        display: { ...widget.display, variant: widget.display.variant === "navy" ? "navy" : "plain" },
      });
      return;
    }

    // To a data widget. A text box has no source yet: start from the first metric of the default product.
    let source = widget.source;
    let title = widget.title;
    if (!source) {
      const product = getProduct(DEFAULT_PRODUCT_ID)!;
      const first = product.metrics[0];
      source = { productId: product.id, metricIds: [first.id], aggregation: first.defaultAggregation };
      title = first.label;
    }
    onChange({
      type,
      layout,
      title,
      source: { ...source, metricIds: next.multiMetric ? source.metricIds : source.metricIds.slice(0, 1) },
      display: {
        ...widget.display,
        variant: type === "kpi" ? (["plain", "clear"].includes(widget.display.variant) ? "sky" : widget.display.variant) : "plain",
      },
    });
  };

  return (
    <div className="grid flex-1 grid-cols-[minmax(0,1fr)] content-start gap-5 scroll-hover overflow-y-auto p-4">
      <Field label={t("settings.type")}>
        {/* Number, chart or text box. The columns wrap by the room there is, so 300px and 720px both work. */}
        <ToggleGroup
          variant="outline"
          spacing={2}
          value={[widgetRegistry[widget.type].category]}
          onValueChange={(v) => {
            const next = v[0] as WidgetCategory | undefined;
            // Picking the category you are already in keeps the current type (a donut stays a donut).
            if (next && next !== widgetRegistry[widget.type].category) setType(CATEGORY_DEFAULT[next]);
          }}
          className="grid w-full auto-rows-fr grid-cols-[repeat(auto-fit,minmax(6.5rem,1fr))]"
        >
          {CATEGORIES.map((c) => {
            const Icon = c === "chart" ? ChartSpline : widgetRegistry[CATEGORY_DEFAULT[c]].icon;
            const label = c === "chart" ? t("settings.kind.chart") : t(widgetRegistry[CATEGORY_DEFAULT[c]].label);
            return (
              <ToggleGroupItem key={c} value={c} className={cn(WRAP_ITEM, "justify-start gap-1.5 text-left")}>
                <Icon /> <span>{label}</span>
              </ToggleGroupItem>
            );
          })}
        </ToggleGroup>
      </Field>

      {widgetRegistry[widget.type].category === "chart" && (
        <Field label={t("settings.chartStyle")}>
          <ToggleGroup
            variant="outline"
            spacing={2}
            value={[widget.type]}
            onValueChange={(v) => v[0] && setType(v[0] as WidgetType)}
            className="grid w-full auto-rows-fr grid-cols-[repeat(auto-fit,minmax(9rem,1fr))]"
          >
            {CHART_TYPES.map((type) => {
              const Icon = widgetRegistry[type].icon;
              return (
                <ToggleGroupItem key={type} value={type} className={cn(WRAP_ITEM, "justify-start gap-1.5 text-left")}>
                  <Icon /> <span>{t(widgetRegistry[type].label)}</span>
                </ToggleGroupItem>
              );
            })}
          </ToggleGroup>
        </Field>
      )}

      <FieldRow min={10}>
        <Field label={t("settings.titleTh")} htmlFor="w-title-th">
          <Input id="w-title-th" value={widget.title.th} onChange={(e) => onChange({ title: { ...widget.title, th: e.target.value } })} />
        </Field>
        <Field label={t("settings.titleEn")} htmlFor="w-title-en">
          <Input id="w-title-en" value={widget.title.en} onChange={(e) => onChange({ title: { ...widget.title, en: e.target.value } })} />
        </Field>
      </FieldRow>

      {widgetRegistry[widget.type].hasData ? (
        <DataSettings widget={widget} onChange={onChange} />
      ) : (
        <TextSettings widget={widget} onChange={onChange} />
      )}
    </div>
  );
}

/**
 * Phase one: a box only shows numbers of the product (workspace) its dashboard belongs to, so the Product picker is hidden.
 * Turn it on to let a box read another product's metrics (the dashboard's own `source.productId` already supports it).
 */
const SHOW_PRODUCT_PICKER = false;

/** Settings of number and chart boxes: where the numbers come from and how they look. */
function DataSettings({ widget, onChange }: { widget: Widget; onChange(patch: Partial<Widget>): void }) {
  const { t, l } = useI18n();
  const def = widgetRegistry[widget.type];
  // Data widgets always have a source (setType creates one when a text box becomes a data widget).
  const source = widget.source!;
  const product = getProduct(source.productId);
  // A workspace without metrics can't be the source of a new box, but the box's current one stays listed.
  const products = useProducts().filter((p) => p.metrics.length > 0 || p.id === source.productId);
  const metrics = product?.metrics ?? [];
  const multiLine = def.settings.values && source.metricIds.length > 1;
  const groups = [...new Set(metrics.map((m) => m.group))];
  const metricItems = metrics.map((m) => ({ value: m.id, label: l(m.label) }));

  const setSource = (patch: Partial<DataSource>) => onChange({ source: { ...source, ...patch } });
  const setDisplay = (patch: Partial<Widget["display"]>) => onChange({ display: { ...widget.display, ...patch } });

  const setMetric = (index: number, metricId: string) => {
    const ids = [...source.metricIds];
    ids[index] = metricId;
    const metric = metrics.find((m) => m.id === metricId);
    const patch: Partial<Widget> = { source: { ...source, metricIds: ids } };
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
      value={source.metricIds[index]}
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
    <>
      <Separator />
      <h4 className="-mb-2 text-sm font-semibold">{t("settings.source")}</h4>

      {SHOW_PRODUCT_PICKER && (
        <Field label={t("settings.product")}>
          <Select
            items={products.map((p) => ({ value: p.id, label: p.name }))}
            value={source.productId}
            onValueChange={(v) => {
              const p = getProduct(v as string);
              const first = p?.metrics[0];
              if (!p || !first) return;
              onChange({
                title: first.label,
                source: { productId: p.id, metricIds: [first.id], aggregation: first.defaultAggregation },
              });
            }}
          >
            <SelectTrigger className="w-full min-w-0">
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
      )}

      <Field label={def.multiMetric ? t("settings.metrics") : t("settings.metric")}>
        <div className="grid gap-2">
          {source.metricIds.map((id, i) => (
            <div key={`${id}-${i}`} className="flex items-center gap-2">
              {def.multiMetric && (
                <span aria-hidden className="size-3 shrink-0 rounded-full" style={{ background: `var(--chart-${i + 1})` }} />
              )}
              {renderMetricSelect(i)}
              {def.multiMetric && source.metricIds.length > 1 && (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t("settings.removeMetric")}
                  onClick={() => setSource({ metricIds: source.metricIds.filter((_, j) => j !== i) })}
                >
                  <X />
                </Button>
              )}
            </div>
          ))}
          {def.multiMetric && source.metricIds.length < MAX_SERIES && (
            <Button
              variant="outline"
              size="sm"
              className="justify-self-start"
              onClick={() => {
                const unused = metrics.find((m) => !source.metricIds.includes(m.id) && m.kind === "flow") ?? metrics[0];
                setSource({ metricIds: [...source.metricIds, unused.id] });
              }}
            >
              <Plus /> {t("settings.addMetric")}
            </Button>
          )}
        </div>
      </Field>

      {def.settings.aggregation && (
        <Field label={t("settings.aggregation")}>
          <ToggleGroup
            variant="outline"
            spacing={0}
            value={[source.aggregation]}
            onValueChange={(v) => v[0] && setSource({ aggregation: v[0] as Aggregation })}
            className="w-full"
          >
            {AGGREGATIONS.map((a) => (
              <ToggleGroupItem key={a} value={a} className={cn(WRAP_ITEM, "flex-1")}>
                <span>{t(`settings.agg.${a}`)}</span>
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
          <SelectTrigger className="w-full min-w-0">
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
            className="w-full max-w-48"
          >
            <ToggleGroupItem value="yoy" className={cn(WRAP_ITEM, "flex-1")}>{t("compare.yoy")}</ToggleGroupItem>
            <ToggleGroupItem value="mom" className={cn(WRAP_ITEM, "flex-1")}>{t("compare.mom")}</ToggleGroupItem>
          </ToggleGroup>
        </Field>
      )}

      {widget.type === "kpi" && (
        <Field label={t("settings.variant")}>
          <VariantPicker value={widget.display.variant} onChange={(variant) => setDisplay({ variant })} />
        </Field>
      )}

      {def.settings.caption && (
        <FieldRow min={10}>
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
        </FieldRow>
      )}

      {def.settings.plan && (
        <div className="flex items-center justify-between gap-4">
          <Label htmlFor="w-plan">{t("settings.showPlan")}</Label>
          <Switch id="w-plan" checked={widget.display.showPlan} onCheckedChange={(c) => setDisplay({ showPlan: c })} />
        </div>
      )}
      {def.settings.values && (
        <div className="grid gap-1.5">
          <div className="flex items-center justify-between gap-4">
            <Label htmlFor="w-values">{t("settings.showValues")}</Label>
            <Switch
              id="w-values"
              // The chart prints numbers only for a single line: with several lines they would overlap.
              disabled={multiLine}
              checked={widget.display.showValues && !multiLine}
              onCheckedChange={(c) => setDisplay({ showValues: c })}
            />
          </div>
          {multiLine && <p className="text-xs text-muted-foreground">{t("settings.showValuesMulti")}</p>}
        </div>
      )}
      {def.settings.stacked && (
        <div className="grid gap-1.5">
          <div className="flex items-center justify-between gap-4">
            <Label htmlFor="w-stacked">{t("settings.stacked")}</Label>
            <Switch
              id="w-stacked"
              disabled={source.metricIds.length < 2}
              checked={widget.display.stacked && source.metricIds.length > 1}
              onCheckedChange={(c) => setDisplay({ stacked: c })}
            />
          </div>
          {source.metricIds.length < 2 && <p className="text-xs text-muted-foreground">{t("settings.stackedHint")}</p>}
        </div>
      )}
      {def.settings.smooth && (
        <div className="flex items-center justify-between gap-4">
          <Label htmlFor="w-smooth">{t("settings.smooth")}</Label>
          <Switch id="w-smooth" checked={widget.display.smooth} onCheckedChange={(c) => setDisplay({ smooth: c })} />
        </div>
      )}
    </>
  );
}
