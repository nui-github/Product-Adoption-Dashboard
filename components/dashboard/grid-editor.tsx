"use client";

/**
 * Edit-mode grid (drag + resize) on react-grid-layout.
 * Loaded on demand (next/dynamic in DashboardScreen) so viewers never download it.
 * Layout is saved only from the 12-column desktop breakpoint; tablet and phone
 * layouts are derived (grid-layout.ts) and never written back.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { Responsive, type Layout } from "react-grid-layout";
import "react-grid-layout/css/styles.css";
import "react-resizable/css/styles.css";
import { widgetRegistry } from "@/components/widgets/registry";
import type { DateRange, Widget } from "@/lib/schema/dashboard";
import { useDashboardStore } from "@/lib/store/dashboard-store";
import { cn } from "@/lib/utils";
import { BREAKPOINTS, COLS, GRID_MARGIN, ROW_HEIGHT, layoutsFor } from "./grid-layout";
import { GridWidget } from "./grid-widget";

/**
 * `keepDesktopLayout`: the settings panel is open and has narrowed the page. Keep showing the saved
 * 12-column layout (just narrower) instead of re-flowing into the tablet layout, so what you see
 * while editing a box is the dashboard as it will look.
 */
export function GridEditor({
  widgets,
  range,
  keepDesktopLayout = false,
}: {
  widgets: Widget[];
  range: DateRange;
  keepDesktopLayout?: boolean;
}) {
  const applyLayout = useDashboardStore((s) => s.applyLayout);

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
  const breakpoints = keepDesktopLayout ? { lg: 440, md: 300, sm: 0 } : BREAKPOINTS;
  const breakpoint = width >= breakpoints.lg ? "lg" : width >= breakpoints.md ? "md" : "sm";
  // Arranging only on the 12-column desktop grid, which is what gets saved.
  const canArrange = breakpoint === "lg";

  const layouts = useMemo(() => {
    const { lg, md, sm } = layoutsFor(widgets);
    const withMin: Layout[] = lg.map((p) => {
      const w = widgets.find((x) => x.id === p.i)!;
      const min = widgetRegistry[w.type].minSize;
      return { ...p, minW: min.w, minH: min.h };
    });
    return { lg: withMin, md, sm };
  }, [widgets]);

  return (
    <div ref={boxRef} className="w-full">
      {width > 0 && (
        <Responsive
          width={width}
          className={cn("-mx-1.5", !canArrange && "dashboard-static")}
          layouts={layouts}
          breakpoints={breakpoints}
          cols={COLS}
          rowHeight={ROW_HEIGHT}
          margin={[GRID_MARGIN, GRID_MARGIN]}
          containerPadding={[6, 0]}
          isDraggable={canArrange}
          isResizable={canArrange}
          // The whole box is the handle; only its small buttons (class widget-no-drag) are not.
          draggableCancel=".widget-no-drag"
          resizeHandles={["se", "sw", "ne", "nw", "e", "w", "s", "n"]}
          compactType="vertical"
          onDragStop={(layout) => canArrange && applyLayout(layout)}
          onResizeStop={(layout) => canArrange && applyLayout(layout)}
        >
          {widgets.map((w) => (
            <div key={w.id}>
              <GridWidget widget={w} range={range} editing />
            </div>
          ))}
        </Responsive>
      )}
    </div>
  );
}
