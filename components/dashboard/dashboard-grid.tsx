"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Responsive, type Layout } from "react-grid-layout";
import { toast } from "sonner";
import { widgetRegistry } from "@/components/widgets/registry";
import { WidgetFrame } from "@/components/widgets/widget-frame";
import { useI18n } from "@/lib/i18n/provider";
import type { DateRange, Widget } from "@/lib/schema/dashboard";
import { useDashboardStore } from "@/lib/store/dashboard-store";
import { cn } from "@/lib/utils";


export const GRID_COLS = 12;
export const ROW_HEIGHT = 40;
export const GRID_MARGIN = 12;

const BREAKPOINTS = { lg: 1100, md: 760, sm: 0 };
const COLS = { lg: GRID_COLS, md: 6, sm: 1 };

/**
 * Narrow-screen layout: widgets in reading order (y, then x), `perRow` per row.
 * Tablet = 2 per row, phone = 1 per row.
 */
function flow(widgets: Widget[], cols: number, perRow: number): Layout[] {
  const ordered = [...widgets].sort((a, b) => a.layout.y - b.layout.y || a.layout.x - b.layout.x);
  const w = cols / perRow;
  const out: Layout[] = [];
  let y = 0;
  for (let i = 0; i < ordered.length; i += perRow) {
    const row = ordered.slice(i, i + perRow);
    const h = Math.max(...row.map((x) => x.layout.h));
    row.forEach((x, j) => out.push({ i: x.id, x: j * w, y, w, h }));
    y += h;
  }
  return out;
}

interface Props {
  widgets: Widget[];
  range: DateRange;
  editing: boolean;
  /** Present mode: stretch rows so the whole dashboard fits this many pixels of height. */
  fitHeight?: number;
}

/**
 * The canvas. Layout is saved only from the 12-column (desktop) breakpoint;
 * tablet and phone layouts are derived and never written back.
 */
export function DashboardGrid({ widgets, range, editing, fitHeight }: Props) {
  const { t, l } = useI18n();
  const applyLayout = useDashboardStore((s) => s.applyLayout);
  const editWidget = useDashboardStore((s) => s.editWidget);
  const duplicateWidget = useDashboardStore((s) => s.duplicateWidget);
  const removeWidget = useDashboardStore((s) => s.removeWidget);
  const restoreWidget = useDashboardStore((s) => s.restoreWidget);
  const selectedId = useDashboardStore((s) => s.editingWidgetId);
  // Measure the container ourselves (instead of WidthProvider) so the grid first
  // renders at its real width — otherwise it starts on the 1-column layout and
  // squashes every widget to x = 0.
  const boxRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const breakpoint = width >= BREAKPOINTS.lg ? "lg" : width >= BREAKPOINTS.md ? "md" : "sm";
  // Layout editing only on the 12-column desktop grid, which is what gets saved.
  const canArrange = editing && breakpoint === "lg";

  const layouts = useMemo(() => {
    const lg: Layout[] = widgets.map((w) => {
      const min = widgetRegistry[w.type].minSize;
      return { i: w.id, ...w.layout, minW: min.w, minH: min.h };
    });
    return { lg, md: flow(widgets, COLS.md, 2), sm: flow(widgets, COLS.sm, 1) };
  }, [widgets]);

  const rows = widgets.reduce((max, w) => Math.max(max, w.layout.y + w.layout.h), 0);
  const rowHeight =
    fitHeight && rows > 0 ? Math.max(24, (fitHeight - GRID_MARGIN * (rows - 1)) / rows) : ROW_HEIGHT;

  const remove = (id: string) => {
    const removed = removeWidget(id);
    if (removed) {
      toast(t("widget.removed"), {
        description: l(removed.title),
        action: { label: t("common.undo"), onClick: () => restoreWidget(removed) },
      });
    }
  };

  return (
    <div ref={boxRef} className="w-full">
      {width > 0 && (
    <Responsive
      width={width}
      className={cn("-mx-1.5", !canArrange && "dashboard-static")}
      layouts={layouts}
      breakpoints={BREAKPOINTS}
      cols={COLS}
      rowHeight={rowHeight}
      margin={[GRID_MARGIN, GRID_MARGIN]}
      containerPadding={[6, 0]}
      isDraggable={canArrange}
      isResizable={canArrange}
      draggableHandle=".widget-drag-handle"
      resizeHandles={["se"]}
      compactType="vertical"
      // Persist only the desktop layout; tablet/phone layouts are derived above.
      onDragStop={(layout) => canArrange && applyLayout(layout)}
      onResizeStop={(layout) => canArrange && applyLayout(layout)}
    >
      {widgets.map((w) => {
        const { Component } = widgetRegistry[w.type];
        return (
          <div key={w.id}>
            <WidgetFrame
              title={l(w.title)}
              variant={w.display.variant}
              editing={editing}
              selected={editing && selectedId === w.id}
              onSettings={() => editWidget(w.id)}
              onDuplicate={() => duplicateWidget(w.id)}
              onRemove={() => remove(w.id)}
            >
              <Component widget={w} range={range} />
            </WidgetFrame>
          </div>
        );
      })}
    </Responsive>
      )}
    </div>
  );
}
