"use client";

import type { DateRange, Widget } from "@/lib/schema/dashboard";
import { fitRowHeight, layoutsFor } from "./grid-layout";
import { GridWidget } from "./grid-widget";

/**
 * Read-only grid for view and present mode: plain CSS grid, no JavaScript layout
 * library. Positions come from the same layouts as the editor; the column count
 * switches with container queries (`.dash-grid` in app/globals.css), so the first
 * paint is already correct — nothing to measure.
 */
export function StaticGrid({ widgets, range, fitHeight }: { widgets: Widget[]; range: DateRange; fitHeight?: number }) {
  const { lg, md, sm } = layoutsFor(widgets);
  const pos = (list: typeof lg, id: string) => list.find((p) => p.i === id)!;

  return (
    <div className="dash-grid" style={{ "--row-h": `${fitRowHeight(widgets, fitHeight)}px` } as React.CSSProperties}>
      <div className="dash-grid-inner">
        {widgets.map((w) => {
          const a = pos(lg, w.id);
          const b = pos(md, w.id);
          const c = pos(sm, w.id);
          const style = {
            "--lg-x": a.x + 1, "--lg-y": a.y + 1, "--lg-w": a.w, "--lg-h": a.h,
            "--md-x": b.x + 1, "--md-y": b.y + 1, "--md-w": b.w, "--md-h": b.h,
            "--sm-x": c.x + 1, "--sm-y": c.y + 1, "--sm-w": c.w, "--sm-h": c.h,
          } as React.CSSProperties;
          return (
            <div key={w.id} className="dash-grid-item" style={style}>
              <GridWidget widget={w} range={range} editing={false} />
            </div>
          );
        })}
      </div>
    </div>
  );
}
