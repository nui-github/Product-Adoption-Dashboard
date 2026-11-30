"use client";

/**
 * Editor state for the dashboard that is open on screen.
 * Pages load a dashboard through the repository, hand it to `open()`, and call
 * `save()` to persist. Widgets never talk to the repository directly.
 */
import { create } from "zustand";
import { newId } from "@/lib/id";
import { PANEL_DEFAULT, clampPanel, readPanelWidth, savePanelWidth } from "@/lib/panel-size";
import { getProduct } from "@/lib/products/registry";
import { defaultTextContent } from "@/lib/text-widget";
import { dashboardRepository } from "@/lib/repositories";
import type { Dashboard, DateRange, Widget, WidgetLayout, WidgetType } from "@/lib/schema/dashboard";

export type Mode = "view" | "edit" | "present";

interface DashboardState {
  dashboard: Dashboard | null;
  /** Last saved copy, used by "discard". */
  saved: Dashboard | null;
  mode: Mode;
  dirty: boolean;
  /** Widget whose settings sheet is open. */
  editingWidgetId: string | null;
  /** Width in px of the docked settings panel (user can drag it; remembered per browser). */
  panelWidth: number;
  /** True while the panel edge is being dragged (the page skips its padding animation then). */
  panelResizing: boolean;

  open(d: Dashboard): void;
  setMode(mode: Mode): void;
  update(patch: Partial<Pick<Dashboard, "name" | "footer" | "dateRange">>): void;
  setDateRange(range: DateRange): void;
  applyLayout(layout: Array<WidgetLayout & { i: string }>): void;
  addWidget(type: WidgetType): string | null;
  updateWidget(id: string, patch: Partial<Omit<Widget, "id">>): void;
  duplicateWidget(id: string): void;
  removeWidget(id: string): Widget | null;
  restoreWidget(widget: Widget): void;
  editWidget(id: string | null): void;
  setPanelWidth(px: number, persist?: boolean): void;
  setPanelResizing(on: boolean): void;
  save(): Promise<void>;
  discard(): void;
}

const bottomOf = (widgets: Widget[]) =>
  widgets.reduce((max, w) => Math.max(max, w.layout.y + w.layout.h), 0);

export const useDashboardStore = create<DashboardState>((set, get) => {
  const mutate = (fn: (d: Dashboard) => Dashboard) => {
    const d = get().dashboard;
    if (!d) return;
    set({ dashboard: fn(d), dirty: true });
  };

  return {
    dashboard: null,
    saved: null,
    mode: "view",
    dirty: false,
    editingWidgetId: null,
    panelWidth: typeof window === "undefined" ? PANEL_DEFAULT : readPanelWidth(),
    panelResizing: false,

    open: (d) => set({ dashboard: d, saved: d, dirty: false, mode: "view", editingWidgetId: null }),

    setMode: (mode) => set({ mode, editingWidgetId: mode === "edit" ? get().editingWidgetId : null }),

    update: (patch) => mutate((d) => ({ ...d, ...patch })),

    // The date range is a viewing filter: change it without marking the layout dirty,
    // but remember it so the dashboard reopens on the same range.
    setDateRange: (range) => {
      const d = get().dashboard;
      if (!d) return;
      const next = { ...d, dateRange: range };
      set({ dashboard: next, saved: get().saved ? { ...get().saved!, dateRange: range } : null });
      void dashboardRepository.save({ ...(get().saved ?? next), dateRange: range });
    },

    applyLayout: (layout) =>
      mutate((d) => {
        let changed = false;
        const widgets = d.widgets.map((w) => {
          const l = layout.find((x) => x.i === w.id);
          if (!l) return w;
          if (l.x === w.layout.x && l.y === w.layout.y && l.w === w.layout.w && l.h === w.layout.h) return w;
          changed = true;
          return { ...w, layout: { x: l.x, y: l.y, w: l.w, h: l.h } };
        });
        return changed ? { ...d, widgets } : d;
      }),

    addWidget: (type) => {
      const d = get().dashboard;
      if (!d) return null;

      // A text box has no data source: just its own content.
      if (type === "text") {
        const box: Widget = {
          id: newId(),
          type,
          title: { th: "กล่องข้อความ", en: "Text box" },
          display: { variant: "plain", format: "compact", compare: ["none"], showPlan: false, showValues: true, smooth: true, stacked: false },
          content: defaultTextContent(),
          layout: { x: 0, y: bottomOf(d.widgets), w: 4, h: 4 },
        };
        mutate((x) => ({ ...x, widgets: [...x.widgets, box] }));
        set({ editingWidgetId: box.id });
        return box.id;
      }

      const product = getProduct(d.productId);
      if (!product) return null;
      const metric =
        type === "kpi" ? product.metrics[0] : product.metrics.find((m) => m.kind === "flow") ?? product.metrics[0];
      if (!metric) return null; // a workspace with no metrics yet: the caller tells the person to add some
      const widget: Widget = {
        id: newId(),
        type,
        title: metric.label,
        source: { productId: product.id, metricIds: [metric.id], aggregation: metric.defaultAggregation },
        display: {
          variant: type === "kpi" ? "sky" : "plain",
          format: "compact",
          compare: type === "kpi" ? ["yoy"] : ["none"],
          showPlan: type !== "kpi",
          showValues: true,
          smooth: true,
          stacked: false,
        },
        layout: { x: 0, y: bottomOf(d.widgets), w: type === "kpi" ? 3 : 6, h: type === "kpi" ? 4 : 6 },
      };
      mutate((x) => ({ ...x, widgets: [...x.widgets, widget] }));
      set({ editingWidgetId: widget.id });
      return widget.id;
    },

    updateWidget: (id, patch) =>
      mutate((d) => ({
        ...d,
        widgets: d.widgets.map((w) => (w.id === id ? { ...w, ...patch } : w)),
      })),

    duplicateWidget: (id) =>
      mutate((d) => {
        const src = d.widgets.find((w) => w.id === id);
        if (!src) return d;
        const copy: Widget = {
          ...structuredClone(src),
          id: newId(),
          layout: { ...src.layout, y: bottomOf(d.widgets) },
        };
        return { ...d, widgets: [...d.widgets, copy] };
      }),

    removeWidget: (id) => {
      const w = get().dashboard?.widgets.find((x) => x.id === id) ?? null;
      mutate((d) => ({ ...d, widgets: d.widgets.filter((x) => x.id !== id) }));
      if (get().editingWidgetId === id) set({ editingWidgetId: null });
      return w;
    },

    restoreWidget: (widget) => mutate((d) => ({ ...d, widgets: [...d.widgets, widget] })),

    editWidget: (id) => set({ editingWidgetId: id }),

    setPanelWidth: (px, persist = false) => {
      const w = clampPanel(px);
      set({ panelWidth: w });
      if (persist) savePanelWidth(w);
    },
    setPanelResizing: (on) => set({ panelResizing: on }),

    save: async () => {
      const d = get().dashboard;
      if (!d) return;
      const stored = await dashboardRepository.save(d);
      set({ dashboard: stored, saved: stored, dirty: false });
    },

    discard: () => set({ dashboard: get().saved, dirty: false, editingWidgetId: null }),
  };
});
