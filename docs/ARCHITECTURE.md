# Architecture

## Layers

```
app/  (routes, thin)
  └─ components/dashboard/*      screens: list, new, dashboard
       ├─ components/widgets/*   one component per widget type + shared frame + settings sheet
       ├─ lib/store              zustand: the dashboard being edited, mode, dirty flag
       ├─ lib/repositories       where saved dashboards live   (local-storage | api)
       └─ lib/data               where numbers come from       (mock | api)
lib/schema      zod schema of Dashboard / Widget / ProductConnection  (= API contract)
lib/connections data-source settings: defaults, validation, REST/Graph request builders + readers (pure), simulated test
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
| `/p/[productId]/settings/data` | data-source settings (mock, REST, Excel Online); see docs/DATA-CONNECTIONS.md |

## Grid

Two grids, same geometry (`components/dashboard/grid-layout.ts`):

- **View and present — `static-grid.tsx`:** plain CSS grid, no layout library. Each item gets
  its desktop/tablet/phone position as CSS custom properties; container queries in
  `app/globals.css` (`.dash-grid`) pick 12 / 6 / 1 columns at ≥ 1100 / ≥ 760 / below.
  Present mode sets `--row-h` so every row fits the screen.
- **Edit — `grid-editor.tsx`:** react-grid-layout `Responsive` for drag and resize. Width is
  measured with a `ResizeObserver` (not `WidthProvider`) so the first render uses the real width.
  Only the 12-column layout is saved; tablet/phone layouts are derived and never written back.
- **Widget settings panel** (`components/widgets/settings/widget-settings-sheet.tsx`): docked under the app header on
  screens >= 1024px, and the page gets right padding of the same width, so the dashboard narrows instead of being covered
  and the box being edited stays visible. While it is open the editor keeps the saved 12-column layout
  (`keepDesktopLayout` in `GridEditor`) instead of re-flowing to the tablet layout. Below 1024px there is no room to push,
  so it overlays at a fixed width. Esc or the close button closes it.
  - **Resizable:** drag its left edge (or focus the handle and use Left/Right, Shift for bigger steps, Home/End; double-click
    resets). Default 448px, minimum 300px (about two thirds), maximum 720px, and never so wide that the dashboard drops
    below its 12-column minimum on a small window. The chosen width is remembered per browser (`localStorage`).
  - One number drives both sides: `panelWidth` in `useDashboardStore`, turned into the CSS variable `--panel-w` on the
    `DashboardScreen` root (`panelCssWidth()` in `lib/panel-size.ts`, which also narrows it on small windows). The panel's width
    and the page's `lg:pr-[var(--panel-w)]` both read that variable. Limits live in `lib/panel-size.ts`.
  - **Responsive inside the panel:** its width is 300-720px (drag) or 375-448px (overlay), so layout can't use viewport breakpoints.
    `FieldRow` (`components/widgets/settings/field-row.tsx`) puts fields side by side only when there is room (`auto-fit`/`minmax`);
    fields are `min-w-0`; dropdown values truncate; toggle groups are full width and their buttons equal in width and height (`flex-1` + `WRAP_ITEM`, which also wraps the label); 4-choice toggles are a 2 x 2 grid with equal rows (`auto-rows-fr`).
    To check a change: open a text box with an image, then for each width (Home = 300, double-click = 448, End = 720 on the resize handle)
    confirm no control extends past the form's right edge, no two controls intersect, the form has no horizontal scroll no toggle label
    is clipped (`scrollWidth > clientWidth`) and all buttons of a group have the same width and height (within 2px / 1px). This was run at 300/448/576/720px, Thai and English, for text, number and chart boxes,
    and at 375px and 768px in overlay mode.
- Rows 40px, gaps 12px in both.
- **Moving and resizing (edit mode)** are meant to be easy to hit:
  - The **whole box** is the drag handle (`cursor-grab`); `draggableCancel=".widget-no-drag"` keeps the small buttons (settings, menu)
    clickable. Charts still show tooltips while hovering. A box being carried gets a shadow; text inside boxes can't be selected
    while editing. Put `widget-no-drag` on any new control you add inside a box.
  - **Eight resize handles** (4 corners, 4 edges, `resizeHandles` in `grid-editor.tsx`), each with a ~26px hit area that reaches
    8px outside the box, and a visible dot or bar (primary colour, white halo, so it shows on navy and light boxes) that grows under
    the pointer. The CSS is at "Resize handles" in `app/globals.css`; its repeated `.react-grid-layout` class is deliberate, to beat the library CSS.

## Loading performance

What a viewer downloads first is kept small; everything else loads on demand:

| Loaded on demand | Where | When |
|---|---|---|
| react-grid-layout (editor) | `GridEditor` via `next/dynamic` | prefetched when the browser is idle, used in edit mode |
| Widget settings sheet | `WidgetSettingsSheet` via `next/dynamic` | prefetched when idle, used in edit mode |
| Recharts | `TrendChartWidget` via `next/dynamic` in the widget registry | first chart on screen; KPI tiles don't wait for it |
| Calendar (react-day-picker, date-fns) | `date-range-filter.tsx` | hover/focus on the date button |
| html-to-image, jsPDF | `lib/export.ts` | click Export |

Schema validation uses `zod/mini`. Keep new heavy libraries behind `next/dynamic` or `import()`
and check `npm run build` (First Load JS of `/p/[productId]/d/[dashboardId]`, about 290 kB now).
Mock data answers instantly and reaches the current month (seeded generation after Apr 2025, see `lib/data/mock/data.ts`); `NEXT_PUBLIC_MOCK_LATENCY_MS` adds fake latency to review loading states.

## Assets (images)

`lib/assets`: `processImage()` validates and shrinks a picked file in the browser, `assetRepository` stores it (localStorage now,
`/assets` API later), `useAsset(id)` reads it. Widgets reference images by `assetId` only. See docs/API-CONTRACT.md, Assets.

## Widgets

`components/widgets/registry.tsx` maps a `WidgetType` to its component, min size, whether it reads data (`hasData`),
whether it shows a title row (`showsTitle`, false for the text box, whose edit controls then float over the corners) and which
settings it supports. `WidgetFrame` draws the tile (colour variant, title, edit controls).
KPI numbers scale with the tile via container query units (`cqh`/`cqw`), so resizing a tile
resizes its number.

## Export and present

- Export renders the canvas element (logo, title, data range, grid, footer) with
  `html-to-image`, then `jspdf` for PDF. Both load on demand. Elements with
  `data-export-ignore` are skipped.
- Present mode requests fullscreen on the canvas wrapper and falls back to a fixed overlay.
