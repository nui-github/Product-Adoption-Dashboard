# Architecture

## Layers

```
app/  (routes, thin)
  └─ components/dashboard/*      screens: list, new, dashboard
       ├─ components/widgets/*   one component per widget type + shared frame + settings sheet
       ├─ lib/store              zustand: the dashboard being edited, mode, dirty flag
       ├─ lib/repositories       where saved dashboards live   (local-storage | api)
       └─ lib/data               where numbers come from       (mock | api)
lib/schema      zod schema of Dashboard / Widget  (= API contract)
lib/products    product registry + metric catalogue
lib/templates   layout templates
lib/i18n        TH/EN strings + provider
```

Rule of thumb: components ask **providers** for data and the **store** for state. Only
providers and repositories know about HTTP or storage.

## Data flow

```
DashboardScreen ──get(id)──▶ dashboardRepository ──▶ localStorage | API
      │ open(d)
      ▼
useDashboardStore  ◀── edits (layout, widgets, name) ── grid / settings sheet
      │ save()
      ▼
dashboardRepository.save(d)

Widget (KPI / chart) ── useKpi / useSeries ──▶ dataProvider.getKpi / getSeries ──▶ mock | API
```

- The date range is a viewing filter: changing it re-queries every widget and is
  remembered with the dashboard, but does not mark the layout as unsaved.
- Edit mode keeps changes in the store until **Save**; **Discard** restores the last saved copy.

## Routes

| Path | Screen |
|---|---|
| `/` | redirects to the default product |
| `/p/[productId]` | dashboards of a product |
| `/p/[productId]/new` | choose a layout template, name, create |
| `/p/[productId]/d/[dashboardId]` | view / edit (`?edit=1`) / present |

## Grid

`components/dashboard/dashboard-grid.tsx` wraps react-grid-layout `Responsive`:

- 12 columns at ≥ 1100px (the saved layout), 6 columns (2 per row) at ≥ 760px, 1 column below.
- `rowHeight` 40px, margin 12px. Present mode recomputes `rowHeight` so all rows fit the screen.
- Width is measured with a `ResizeObserver` (not `WidthProvider`) so the first render uses the real width.
- Only the widget title bar's grip (`.widget-drag-handle`) starts a drag, so charts stay interactive.

## Widgets

`components/widgets/registry.tsx` maps a `WidgetType` to its component, min size, and which
settings it supports. `WidgetFrame` draws the tile (colour variant, title, edit controls).
KPI numbers scale with the tile via container query units (`cqh`/`cqw`), so resizing a tile
resizes its number.

## Export and present

- Export renders the canvas element (logo, title, data range, grid, footer) with
  `html-to-image`, then `jspdf` for PDF. Both load on demand. Elements with
  `data-export-ignore` are skipped.
- Present mode requests fullscreen on the canvas wrapper and falls back to a fixed overlay.
