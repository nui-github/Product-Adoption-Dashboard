# CLAUDE.md — rules for AI assistants on this repo

Ai-BOX Product Adoption Dashboard: Next.js 15 App Router, React 19, TypeScript,
Tailwind 4, shadcn/ui on **Base UI** (not Radix), react-grid-layout, Recharts.
Read `HANDOFF.md` and `docs/ARCHITECTURE.md` before larger changes.

## Commands
- `npm run dev` · `npm run build` · `npm run lint` · `npm run typecheck`
- Run `npm run typecheck && npm run lint && npm run build` before saying work is done.

## Architecture rules
- Pages in `app/` stay thin: validate params, render one component from `components/dashboard/`.
- UI never calls `fetch` directly. Numbers come from `dataProvider` (`lib/data`); saved
  dashboards from `dashboardRepository` (`lib/repositories`). New backends = new provider/repository, not new fetches in components.
- The dashboard shape is defined once in `lib/schema/dashboard.ts` (zod). Change it there and in `docs/API-CONTRACT.md` together.
- Widget types are registered in `components/widgets/registry.tsx`. Follow `docs/ADD-WIDGET.md`.
- Products and metric ids live in `lib/products/` (built-in) and in workspaces people create in the app (`lib/schema/workspace.ts`, `workspaceRepository`; docs/ADD-PRODUCT.md). Read them through `getProduct`/`getMetric`, or `useProducts()` when the component must update; never read `lib/workspaces/store` directly. Pages of a workspace sit inside `WorkspaceGate`. Metric ids are persisted in user dashboards: never rename an existing id (a metric's id is fixed on creation; one a dashboard uses can't be deleted).
- Metrics (names, groups, where each one's numbers come from) are edited on `/p/{id}/settings/metrics` for every product, built-in ones too: the code is only the starting set, an edited catalogue is saved apart (`lib/metrics/catalog.ts` `saveCatalog`, `catalogRepository` / the workspace). Shape: `lib/schema/metric.ts`; docs/API-CONTRACT.md "Metrics". The Workspace tab has no metrics.
- Editor state lives in `lib/store/dashboard-store.ts` (zustand). Widgets read the store only through props/hooks shown there.

## Data connection rules
- A product's connections (REST API and/or Excel Online via Microsoft SSO) are a `ProductConnection` (`lib/schema/connection.ts`), set per product on `/p/{id}/settings/data`. **Connecting only**: which sheet, columns or fields make a number belongs to the metric's `source` (Metrics tab), never to the connection. See docs/DATA-CONNECTIONS.md.
- **Never store, log, display or send a secret value.** Auth holds only `secretRef`, the NAME of a server environment variable (`^[A-Z][A-Z0-9_]{1,63}$`). Values are read on the server only. Never put one in a `NEXT_PUBLIC_*` variable.
- Microsoft access/refresh tokens are server-side only (encrypted); the saved `ExcelConfig` holds just name, email, organisation and granted scopes. Read-only Graph scopes only (`Files.Read`), never `ReadWrite`. The Microsoft sign-in dialog in this build is a simulation: keep it labelled as such and don't copy Microsoft's branding.
- Real upstream calls run on the server (route handlers), never in the browser. A route that fetches a user-supplied URL must enforce https, a host allowlist, no private addresses, no redirects, a timeout and a size cap (SSRF).
- Dashboards use mock data in this build even when a connection is saved. Don't present the simulated "Test connection" as a real test, and don't wire fetches into components: add them in `lib/data` / route handlers.
- Build requests and read answers with `lib/connections/execute.ts` (pure: `readJson`, `readTable`, `combineValues`); don't duplicate that logic.
- The metric editor and its test (`components/metrics/`, `lib/metrics/`) are for admins, not programmers: choices come from the sample file/answer (click, don't type), messages say "column", "sheet", "month". The file/API reading is simulated in `lib/metrics/sample.ts` and the stand-ins in `lib/data/mock/samples.ts`: label it as simulated, and replace only those functions with server calls.

## Sign-in rules
- The app is **SSO only** (the company's Microsoft account). No password field, no password reset email. Signed-out visitors see only `/login` and `/forgot-password` (`PUBLIC_PATHS`, `middleware.ts`); everything else redirects to `/login?next=…`. UI talks to `authProvider` (`lib/auth`), never `fetch` (mock by default, `NEXT_PUBLIC_AUTH_PROVIDER=api` for the backend; contract: docs/API-CONTRACT.md, "Auth").
- **The mock sign-in is a simulation: the cookie is written by the browser and the demo account gets in.** Keep the login page's demo notice and never call it security.
- The `next` parameter goes through `safeNext()` (same-site paths only). Microsoft sign-in is Entra ID SSO: don't copy Microsoft's logo or look (Simple Icons has no Microsoft logo; use the lucide icon and the name as text).

## Text box and images
- Widget type `text` has no data source (`source` is optional; use `widgetRegistry[type].hasData` before touching it). Its content is `Widget.content` (`TextContent`, lib/schema/dashboard.ts); defaults and font lists are in `lib/text-widget.ts`.
- Images: a block keeps only an `assetId`. Go through `processImage()` (type, size, shrink, SVG check) and `assetRepository` (lib/assets). Never store image bytes in a dashboard, and never read files straight into state.
- **User SVG is drawn only with `<img>`.** Never inline it, never use `dangerouslySetInnerHTML` for user content, and don't loosen `isSafeSvg()` without a reason. The server must validate again (docs/API-CONTRACT.md, Assets).
- Fonts: the brand font (IBM Plex Sans Thai, bundled) is the default. A workspace may choose a Google font (`branding.font`, loaded at runtime by `BrandingEffects` through `lib/branding/google-fonts.ts`, applied as `--app-font`); validate the family name with `FONT_FAMILY_PATTERN` before it goes into a URL or CSS, and don't add other web fonts without checking the bundle cost. Text-box families other than "workspace font" are system fonts.

## Performance rules
- Viewers must not download edit-only or rarely used code. Heavy libraries (charts, grid editor,
  calendar, export) load through `next/dynamic` / `import()` — see "Loading performance" in docs/ARCHITECTURE.md.
- Check the First Load JS of the dashboard route in `npm run build` output after adding dependencies.
- Schema uses `zod/mini` (functional API: `z.optional(x)`, `z._default(x, v)`, `.check(z.minLength(1))`), not full `zod`.

## UI rules
- **The widget settings panel is any width from 300px to 720px (the user drags it) and 375-448px when it overlays on small screens.** Everything inside it must work at every width, in Thai and English: no `grid-cols-2`, no viewport breakpoints (`sm:`, `md:`) for layout inside the panel. Put side-by-side fields in `<FieldRow min={rem}>` (auto-wraps from the room available), give every field `min-w-0`, `truncate` dropdown values, and give toggle buttons `WRAP_ITEM` so labels wrap instead of being cut. A toggle group is `className="w-full"` (never `w-fit`), its buttons are `cn(WRAP_ITEM, "flex-1")` so they are the same width and `WRAP_ITEM` stretches them to the same height; grids of toggles use `auto-rows-fr`. Four or more toggle choices go in a 2 x 2 grid. Check with the overflow/overlap test in docs/ARCHITECTURE.md before merging panel changes.
- **Icons: two sources only, never mixed.** UI icons (buttons, menus, status, arrows) come from
  `lucide-react`. Third-party **brand logos** (GitHub, Line, Google, a customer's brand…) come from
  **Simple Icons** through `<BrandIcon icon={siGithub} />` (`components/brand/brand-icon.tsx`).
  Import brand icons by name (`import { siGithub } from "simple-icons"`); never `import *` or look one up by
  a slug string at runtime (that bundles all ~3,500). Brand missing from Simple Icons → show its name as
  text; don't hand-draw or recolour a logo. Ai-BOX's own logo is not a Simple Icon: use `ProductLogo` / `BoxMark`.
  Don't add other icon packages (react-icons, heroicons, inline SVG icons). Details: docs/DESIGN-SYSTEM.md → Icons.
- shadcn components are Base UI: use `render={<Link …/>}` (with `nativeButton={false}` on `Button`), not `asChild`.
  `Select` needs `items` for `SelectValue` to show labels; `ToggleGroup` value is an array.
- Add components with `npx shadcn@latest add <name>`; don't hand-edit `components/ui/*` except to add a documented prop.
- Every user-visible string goes through `useI18n().t()` with keys in `lib/i18n/dictionaries.ts` (both `en` and `th`).
  Stored text (widget titles, notes) is `{ th, en }` and read with `l()`.
- Colours: only theme tokens (`bg-primary`, `text-muted-foreground`, `--tile-*`, `--chart-*`, `brand-*`). No raw hex in components.
- **Themes** (light, dark, neon, glass-light, glass-dark; `lib/theme/themes.ts`): never branch on the theme in a component. Use tokens and `dark:`; look differences live in `app/globals.css`. A dark theme must be in `@custom-variant dark`. Page background is `AppBackground` (`<img>` for a photo, JPG/PNG only), accent/strength are `data-accent` / `--fx`. Chart colours of a new theme go through the palette validator. Details: docs/DESIGN-SYSTEM.md → Themes.
- Chart series use `--chart-1..4` in fixed order; max 4 series per chart. Re-validate the palette if you change it (docs/DESIGN-SYSTEM.md).
- Logo: `ProductLogo` only (it already handles a workspace's own light/dark logos from `/p/{id}/settings/brand`; branding is read through `useBranding`, saved through `brandingRepository`, images through `assetRepository`, SVG only via `<img>`). Never recolour, stretch, or rebuild the Ai-BOX wordmark.
- Base UI triggers rendered on the server (Select, Tooltip in `AppHeader`) get a fixed `id` prop: auto ids (`useId`) mismatch between server and client in dev and raise a hydration warning (Next dev overlay "Issues").
- **Docs (`/docs`, the "Docs" link in `AppHeader`)**: a how-to for managers, outside any workspace (`app/docs/[[...slug]]`, `components/docs/`). Page text is data in `lib/docs/content.ts` (blocks of `{ th, en }`, read with `l()`; `**bold**` marks on-screen labels, nothing else is parsed). When a screen, button label or step changes, change its docs page in the same commit, using the label as it appears in `dictionaries.ts`. The user-flow diagrams are inline SVG in `components/docs/flow-diagrams.tsx`, drawn by the diagram-design skill rules (shape = node type, right-angle connectors with r = 8, label masks 6-10px off the line, 4px grid, at most 2 accent items) but coloured with theme tokens only. Docs pages find their way back to the last workspace through `useLastProductId()` (`lib/products/last-product.ts`); don't pass a workspace in the docs URL.
- Keep the quality floor: keyboard focus visible, aria-labels on icon buttons, colour never the only signal (arrows on change badges).

## Don't
- Don't put secrets in `NEXT_PUBLIC_*` variables. Server-only calls go in `app/api/**/route.ts`.
- Don't upgrade Tailwind past 4.1.x without checking Node ≥ 20.19 on every dev machine (see HANDOFF.md).
- Don't commit `.env*.local`.
