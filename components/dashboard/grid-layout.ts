/**
 * Grid geometry shared by the read-only grid (StaticGrid, plain CSS grid) and the
 * editor (GridEditor, react-grid-layout). Both must place widgets identically.
 */
import type { Widget } from "@/lib/schema/dashboard";

export const GRID_COLS = 12;
export const ROW_HEIGHT = 40;
export const GRID_MARGIN = 12;

/** Container widths (px) where the grid switches column count. */
export const BREAKPOINTS = { lg: 1100, md: 760, sm: 0 } as const;
export const COLS = { lg: GRID_COLS, md: 6, sm: 1 } as const;
export type Breakpoint = keyof typeof BREAKPOINTS;

export interface GridPos {
  i: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Narrow-screen layout: widgets in reading order (y, then x), `perRow` per row.
 * Tablet = 2 per row, phone = 1 per row. Never saved; derived from the desktop layout.
 */
export function flow(widgets: Widget[], cols: number, perRow: number): GridPos[] {
  const ordered = [...widgets].sort((a, b) => a.layout.y - b.layout.y || a.layout.x - b.layout.x);
  const w = cols / perRow;
  const out: GridPos[] = [];
  let y = 0;
  for (let i = 0; i < ordered.length; i += perRow) {
    const row = ordered.slice(i, i + perRow);
    const h = Math.max(...row.map((x) => x.layout.h));
    row.forEach((x, j) => out.push({ i: x.id, x: j * w, y, w, h }));
    y += h;
  }
  return out;
}

export function layoutsFor(widgets: Widget[]): Record<Breakpoint, GridPos[]> {
  return {
    lg: widgets.map((w) => ({ i: w.id, ...w.layout })),
    md: flow(widgets, COLS.md, 2),
    sm: flow(widgets, COLS.sm, 1),
  };
}

/** Present mode: row height that makes every row fit `height` pixels. */
export function fitRowHeight(widgets: Widget[], height?: number): number {
  const rows = widgets.reduce((max, w) => Math.max(max, w.layout.y + w.layout.h), 0);
  if (!height || rows === 0) return ROW_HEIGHT;
  return Math.max(24, (height - GRID_MARGIN * (rows - 1)) / rows);
}
