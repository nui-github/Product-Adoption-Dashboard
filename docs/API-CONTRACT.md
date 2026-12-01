# API contract

What the frontend expects when `NEXT_PUBLIC_DATA_MODE=api` and
`NEXT_PUBLIC_DASHBOARD_STORE=api`. Paths are relative to `NEXT_PUBLIC_API_BASE_URL`.
Code: `lib/data/api/provider.ts`, `lib/repositories/api.ts`. Types: `lib/data/types.ts`,
`lib/schema/dashboard.ts`.

Conventions: JSON, dates `YYYY-MM-DD` (inclusive), months `YYYY-MM`, numbers as numbers,
missing data as `null` (never `0`). Errors: non-2xx status; the UI shows "Couldn't load data" with a retry.
Requests send cookies (`credentials: "include"`).

## Metrics

### `GET /products/{productId}/metrics/{metricId}/series`

Query: `from`, `to`, `interval=month`

```json
{
  "points": [
    { "period": "2025-01", "value": 321000 },
    { "period": "2025-02", "value": 401000 },
    { "period": "2025-05", "value": null }
  ]
}
```
Return one point per month from `from` to `to`, in order, including months with no data (`null`).

### `GET /products/{productId}/kpi`

Query: `metrics` (comma-separated ids, summed month by month), `aggregation` (`sum` | `latest` | `avg`), `from`, `to`

```json
{ "value": 1395000, "yoy": 1.228, "mom": -0.0826, "asOf": "2025-04" }
```

| Field | Rule |
|---|---|
| `value` | aggregate of the months in range |
| `yoy` | `value / (same range one year earlier) − 1`; `null` if no data or divisor 0 |
| `mom` | `last month with data / the month before − 1`; `null` if not computable |
| `asOf` | last month in range that has data |

If the backend only offers series, implement this endpoint in a Next.js route handler with
`computeKpi()` from `lib/data/kpi.ts`.

### Metric ids (Ai-BOX)

Defined in `lib/products/ai-box.ts`. `kind: stock` → default aggregation `latest`; `kind: flow` → `sum`.

| id | kind | meaning |
|---|---|---|
| `clients.total` | stock | all clients |
| `clients.golive` | flow | clients that went live in the month |
| `clients.pending` | stock | signed, not live yet |
| `etax.clients.live` / `.waiting` | stock | E-TAX live / waiting on-board |
| `etax.clients.new` | flow | new E-TAX clients |
| `etax.transactions` | flow | E-TAX transactions |
| `vrt.clients.live` / `.waiting` / `.new`, `vrt.transactions` | | same for VRT |
| `doc2sign.clients.live` / `.waiting` / `.new` | | same for Doc2Sign |
| `doc2sign.users` | stock | Doc2Sign users |
| `doc2sign.envelopes` | flow | envelopes sent |
| `doc2sign.files` | flow | Drive files |

## Dashboards

Body shape = `Dashboard` in `lib/schema/dashboard.ts`. Example:

```json
{
  "id": "7539b5a8",
  "productId": "ai-box",
  "name": { "th": "ภาพรวมการใช้งาน", "en": "Adoption overview" },
  "templateId": "executive",
  "dateRange": { "from": "2025-01-01", "to": "2025-04-30" },
  "footer": "CONFIDENTIAL : NETBAY PUBLIC COMPANY LIMITED",
  "widgets": [
    {
      "id": "a1b2c3d4",
      "type": "kpi",
      "title": { "th": "ลูกค้าทั้งหมด", "en": "Total clients" },
      "source": { "productId": "ai-box", "metricIds": ["clients.total"], "aggregation": "latest" },
      "display": { "variant": "navy", "format": "full", "compare": ["yoy"], "showPlan": false, "showValues": true, "smooth": true,
                   "caption": { "th": "สิ้นปี 2024 = 50", "en": "End of 2024 = 50" } },
      "layout": { "x": 0, "y": 0, "w": 2, "h": 6 }
    }
  ],
  "createdAt": "2026-11-30T03:00:00.000Z",
  "updatedAt": "2026-11-30T03:00:00.000Z"
}
```

| Method | Path | Body | Response |
|---|---|---|---|
| `GET` | `/dashboards?productId=ai-box` | – | `{ "items": Dashboard[] }` newest first |
| `GET` | `/dashboards/{id}` | – | `Dashboard` or 404 |
| `PUT` | `/dashboards/{id}` | `Dashboard` | saved `Dashboard` (create or replace; server may set `updatedAt`) |
| `DELETE` | `/dashboards/{id}` | – | 204 |

Widget types: `kpi`, `line`, `area`, `bar` (columns per month), `hbar` (horizontal bars comparing metrics) and `donut` (each metric's share of the total) are data widgets (they have `source`); `text` is a text box (has `content`, no `source`).
`line`, `area` and `bar` plot one series per metric over the months; `kpi`, `hbar` and `donut` reduce the date range to one number per metric with `source.aggregation` (`sum` | `latest` | `avg`). Charts take at most 4 metrics. `display.stacked` (bar only) stacks the columns; `display.smooth` (line, area) draws curves.
A text box's `content` is `{ direction, align, justify, gap, padding, blocks[] }`; each block is a text item (text + font, size,
weight, colour, alignment; colour is `"auto"`, a name (`primary` | `success` | `warning` | `danger` | `muted`) or `"#rrggbb"`, and a `"#rrggbb"` is the light-theme colour, with `colorDark` the dark-theme one; without `colorDark` it is used on every theme) or an image item (`assetId`, `alt`, `fit`, `width`, `align`). The exact shape is `Widget` /
`TextContent` / `ContentBlock` in `lib/schema/dashboard.ts`. Images are referenced by `assetId` only, never embedded.

Store the widget list as opaque JSON if you like; the frontend validates it with zod on read.
`layout` is in grid units (12 columns).

## Data-source setting (per product)

Shape = `ProductConnection` in `lib/schema/connection.ts`. It holds **no secret values or tokens**: REST keeps only `secretRef` (a server env variable name), Excel keeps only the signed-in account's name/email/organisation and granted scopes. Explained in docs/DATA-CONNECTIONS.md.

| Method | Path | Body | Response |
|---|---|---|---|
| `GET` | `/products/{productId}/connection` | – | `ProductConnection`, or 404 when nothing is saved yet (the UI then shows defaults) |
| `PUT` | `/products/{productId}/connection` | `ProductConnection` | the saved `ProductConnection` (server sets `updatedAt`) |

Only authorised managers may `PUT` it: it decides which URL the server calls and with which secret name.

## Workspaces (created in the app)

Built-in products are code (`lib/products`). A **workspace** is a product a person creates in the app (product switcher, "New workspace"):
`Workspace` in `lib/schema/workspace.ts` = `{ id, name, tagline?, metrics: MetricDef[], createdAt, updatedAt }`. The app merges both kinds into one list
(`lib/products/registry.ts`), so dashboards, data source and branding work the same for each.

| Method | Path | Body | Response |
|---|---|---|---|
| `GET` | `/workspaces` | – | `Workspace[]` (custom ones only) |
| `PUT` | `/workspaces/{id}` | `Workspace` | the saved `Workspace` (create or update; server sets `updatedAt`) |
| `DELETE` | `/workspaces/{id}` | – | 204 (404 is fine). The app also deletes its dashboards (`DELETE /dashboards/{id}`), `DELETE /products/{id}/connection` and `DELETE /products/{id}/branding` |

- `id` is URL-safe (`^[a-z0-9][a-z0-9-]{0,39}$`), permanent, and must not equal a built-in product id. A **metric id never changes** once created: dashboards and
  API calls refer to it. The app refuses to delete a metric that a dashboard box still uses.
- The metric ids a workspace defines are the ids the series/kpi endpoints (above) must accept for that `productId`.
- Only authorised managers may create, change or delete workspaces. Real data for a custom workspace comes from its data source (`/products/{id}/connection`);
  in mock mode the app generates sample numbers from the metric kind (`generatedSeries` in `lib/data/mock/data.ts`).

## Branding (per workspace)

Each workspace (product) can have its own logo for light and dark mode and its own favicon, set on `/p/{productId}/settings/brand`.
Shape = `ProductBranding` in `lib/schema/branding.ts`: `{ productId, logoLight?, logoDark?, favicon?, font?, updatedAt? }`. `font` is `{ family }`: a Google Fonts family name that must match `^[A-Za-z0-9][A-Za-z0-9 ]{1,38}[A-Za-z0-9]$` (the server must enforce the same: it ends up in a URL and a CSS value). Missing = IBM Plex Sans Thai. Each image field is an
**asset id** (see Assets below), never image bytes. Missing fields fall back to the product's built-in logo (`lib/products`) and the app icon.
If only one logo is set it is used for both modes.

| Method | Path | Body | Response |
|---|---|---|---|
| `GET` | `/products/{productId}/branding` | – | `ProductBranding`, or 404 when nothing is saved (the UI then uses the built-ins) |
| `PUT` | `/products/{productId}/branding` | `ProductBranding` | the saved `ProductBranding` (server sets `updatedAt`) |

Only authorised managers may `PUT` it. The same asset rules apply (validate type by content, size, SVG safety, serve SVG only as an image).
The browser shrinks logos to 800 px and favicons to 256 px on their longest edge (a PNG stays a PNG, so transparency is kept) before upload.
A favicon is given to the browser as an icon URL; user SVG is still never inlined in a page.
In this build both the branding and its images are in localStorage (`lib/repositories/branding-repository.ts`), so they do not reach other browsers.

## Assets (images in text boxes, backgrounds, logos)

A text box image block keeps only an `assetId`. In this build the bytes live in the browser (`lib/assets/repository.ts`,
localStorage), so images **do not follow a dashboard to another browser or to Vercel visitors**. For the real backend:

| Method | Path | Body | Response |
|---|---|---|---|
| `POST` | `/assets` | `{ "name", "type", "dataUrl", "width", "height" }` (or multipart) | `StoredAsset`: `{ "id", "name", "type", "dataUrl", "width", "height" }`; `dataUrl` may be a normal URL |
| `GET` | `/assets/{id}` | – | `StoredAsset` or 404 |

Allowed: `image/jpeg`, `image/png`, `image/svg+xml`. The browser already refuses other types, files over 5 MB and unsafe SVG,
and shrinks big photos to 1600 px, but **the server must validate again** (these checks can be bypassed):
- type by content (magic bytes), not by name or the sent `type`; size limits; decode raster images and re-encode them;
- SVG: reject `<script>`, `<foreignObject>`, `on*=` attributes, `javascript:`, external `href`/`url()`, entities; or sanitise with a
  maintained library. Serve SVG only as an image (`Content-Type: image/svg+xml`, plus `Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'`
  and `X-Content-Type-Options: nosniff`), never inline in a page;
- only authorised users upload; delete assets nobody references any more (the frontend never deletes them).

## Auth (sign-in to the dashboard)

The first screen is `/login`: one button, **Sign in with Microsoft** (company SSO, Entra ID). There is no password in this app. The
"Forgot password?" link opens `/forgot-password`, which only tells people to reset the password on Microsoft's page
(`https://passwordreset.microsoftonline.com/`) and come back. Code: `lib/auth/` (`authProvider`), `components/auth/`, `middleware.ts`.

In this build sign-in is **simulated** (`NEXT_PUBLIC_AUTH_PROVIDER` unset or `mock`): the button opens a demo account picker, nothing contacts
Microsoft, and the "session" is a cookie the browser writes, so it protects nothing and anyone can forge it. The login page says so.
Set `NEXT_PUBLIC_AUTH_PROVIDER=api` to use these endpoints (`lib/auth/index.ts`, `apiProvider`):

| Method | Path | Body | Response |
|---|---|---|---|
| `GET` | `/auth/session` | – | `{ "name", "email" }`, or 401 when signed out |
| `GET` | `/auth/microsoft/login?next=/path` | – | 302 to Microsoft (authorization code + PKCE, `state`, `nonce`) |
| `GET` | `/auth/microsoft/callback` | (from Microsoft) | checks `state`/`nonce` and that the token's tenant (`tid`) is the company's, sets the session cookie and 302 to `next`. On a problem 302 to `/login?error=denied` (account not allowed) or `/login?error=failed` (cancelled, expired, bad state) |
| `POST` | `/auth/logout` | – | 204 and the cookie cleared |

Rules for the server:
- **The session cookie** is named `aibox_session` (`SESSION_COOKIE` in `lib/auth/constants.ts`), `HttpOnly; Secure; SameSite=Lax; Path=/`, signed or
  an opaque id. The middleware only checks that it exists (to redirect before a page renders). **Every `/api` route must verify the session itself** and answer 401;
  the middleware is not protection. Re-check `next` on the server: only a path on this site (the same rule as `safeNext`), never a full URL.
- **Microsoft**: the same Entra app as the Excel connection can be used (docs/DATA-CONNECTIONS.md); sign-in needs only `openid profile email`.
  Single tenant. Map the user by the `oid`/email claim; decide who may sign in (everyone in the tenant, or one group: otherwise `error=denied`) and record it.
- Log every sign-in and sign-out. Show errors by code (`AuthErrorCode`), never by server text.
- If password sign-in is ever added, it needs its own design (slow hashes, rate limits, a reset email and a `/reset-password` page); none of that exists.
