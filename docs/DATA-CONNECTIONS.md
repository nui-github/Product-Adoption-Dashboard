# Data connections

How a product's numbers get into the dashboards. Two screens, one job each:

- **Data source** (`/p/{productId}/settings/data`): **connecting only.** An API (REST) and/or an Excel Online file. One `ProductConnection` per product; both can be set up and each metric says which one it reads.
- **Metrics** (`/p/{productId}/settings/metrics`): **what to read.** Each metric names its source and its columns/fields (one or several, combined by add / subtract / average / percent), with a plain-language test. See docs/API-CONTRACT.md "Metrics".

A metric on the built-in sample numbers (`source` missing or `mock`) needs no connection.

## Connections

| | What it is |
|---|---|
| `rest` | We call a REST API (JSON): URL, GET/POST, query, headers, body, auth. The request may use `{metric}`; each metric then supplies its name in the source system |
| `excel` | A workbook on **Excel Online (OneDrive / SharePoint)**. The manager **signs in with Microsoft**, **agrees to read access** and pastes the workbook link. Which sheet and columns is the metric's job |

GraphQL, CSV/Google Sheets and Webhook were built first and then removed on request (see git history, commit 760f68b, if they come back).

## Status: settings are real, calls are not

| Part | State |
|---|---|
| Data source and Metrics screens, validation, saving (`ConnectionRepository`, `CatalogRepository`/`workspaceRepository`; localStorage now) | Done |
| Dashboards read the saved sources | **Not connected.** Always sample data: a metric on the sample file / answer reads it with the real `readTable()` / `readJson()` (so its columns really add up); any other metric shows seeded sample numbers |
| Microsoft sign-in and consent dialog | **Simulated.** Our own neutral dialog, never contacts Microsoft, no tokens exist |
| "Test connection" (Data source), the metric test and its column / field pickers | **Simulated.** They read the stand-ins in `lib/data/mock/samples.ts` (a sample workbook with sheets "All data", one per metric group, and a sample JSON answer) through `lib/metrics/sample.ts` |
| Pasting a real API answer in the metric editor | **Real**, in the browser, no network: the fields come from what was pasted and the test reads it |
| Pure helpers `lib/connections/execute.ts` | Real: month/number parsing incl. Excel date serials, Graph request building, host allowlist, `readJson` / `readTable` / `combineValues` |

## Secrets and tokens: never in the browser or the saved setting

- REST auth stores only `secretRef`, the NAME of a server env variable (`ETAX_API_KEY`). The form rejects anything else.
- Excel stores only who signed in (name, email, organisation) and the permissions agreed (`account` in `ExcelConfig`). **Microsoft access and refresh tokens live on the server** (encrypted at rest), never in this object, localStorage, a cookie readable by JS, or any `NEXT_PUBLIC_*` variable.

## Excel Online with Microsoft SSO (to build)

### What the manager sees (already in the UI)
1. Data source tab: "Sign in with Microsoft" → Microsoft's own sign-in page → consent screen listing the permissions. Paste the workbook link (Excel Online: Share, Copy link) → "Check file".
2. Metrics tab, new Excel metric: pick the sheet and the month column, then click the columns that make the number (one, or several combined). A test says which columns were found and what number they make.

### Entra app registration
- Microsoft Entra ID → App registrations → new, **single tenant** (the company only). Redirect URI e.g. `https://<domain>/api/auth/callback/microsoft`.
- **Delegated** Graph permissions: `Files.Read` (read the files the signed-in user can open), `User.Read`, `offline_access` (refresh token). Keep it read-only: never `Files.ReadWrite`. For files only reachable through a SharePoint site the user is not the owner of, `Files.Read.All` / `Sites.Read.All` may be needed; those need **admin consent**. Check the Graph docs for the exact endpoint you use.
- Secrets: `AZURE_AD_CLIENT_ID`, `AZURE_AD_CLIENT_SECRET`, `AZURE_AD_TENANT_ID` in Vercel env (server only).

### Flow (recommended: server-side authorization code + PKCE)
```
Browser ─ click Sign in ─▶ /api/auth/microsoft (server)  ─redirect─▶ Microsoft sign-in + consent
Microsoft ─ code ─▶ /api/auth/callback/microsoft (server): exchange code for tokens
                    store access+refresh token encrypted, keyed by product (the "connection owner")
                    return only { name, email, tenant, scopes } to the browser
Series request ─▶ route handler: load token (refresh if expired) → buildExcelRequests() → 2 Graph calls
               ─▶ readTable(values, metric.source) → months, each with the chosen columns and their combined number
```
Use Auth.js (Microsoft Entra ID provider) or `@azure/msal-node`. `@azure/msal-browser` (token in the browser) is possible because Graph allows CORS, but then every viewer signs in and the token is exposed to page scripts; not recommended here.

### Open decision: whose permission is used when the dashboard is viewed?
- **Connection owner (recommended to start):** the manager who connected the file; their token is used for all viewers. Simple for presenting to C-level. Anyone who can open the dashboard can see what the owner can read, so protect the dashboard itself with company SSO (same Entra app) and keep an audit log of who connected what.
- **Per viewer:** each viewer signs in and sees data only if they can read the file. Stricter, more work, awkward for presentations.
Decide with the data owner and record it here.

### Graph calls (built by `buildExcelRequests(connection.excel, metric.source, token)`)
```
GET /v1.0/shares/{u!base64url(link)}/driveItem?$select=id,name,parentReference     → driveId, itemId
GET /v1.0/drives/{driveId}/items/{itemId}/workbook/worksheets/{sheet}/usedRange(valuesOnly=true)?$select=values
    (with a range: …/range(address='A1:N40')?$select=values)
```
`values` = rows of cells, first row = headers → `readTable()` (the metric's `periodColumn`, `valueColumns`, `combine`). Date cells arrive as Excel serial numbers (45748 = 2025-04-01); `parseMonth()` converts them, and also reads `2025-04`, `Apr 2025`, `Apr-25`. Thai month names and Buddhist-era years are **not** read: use real dates or ISO text.

Errors to show people: **403** → "this account can't open the file; ask the owner for Can view"; **404** → wrong link or file moved; **401** → token expired and refresh failed, ask to sign in again; **429** → wait `Retry-After`. Only OneDrive/SharePoint `.xlsx` works (not local files, not `.xls`).

Safety: the link is never fetched by us; Graph resolves it, so there is no SSRF through this source. `isExcelFileUrl()` still allows only `https` on `onedrive.live.com`, `1drv.ms`, `*.sharepoint.com` (lookalikes such as `sharepoint.com.evil.com` are refused). On disconnect, delete the stored tokens. Only authorised managers may connect or change a source.

## REST (to build)
Server route handler, sketch (`app/api/products/[productId]/metrics/[metricId]/series/route.ts`):
```ts
// ctx.metric = metric.source.metricKey || metric.id
const built = buildRequest(cfg, ctx, (ref) => process.env[ref] ?? null);
const res = await fetch(built.url, { method: built.method, headers: built.headers, body: built.body,
  redirect: "error", signal: AbortSignal.timeout(10_000), cache: "no-store" });
return Response.json({ points: toPoints(readJson(await res.json(), metric.source)) });
```
**SSRF rules (required):** https only; host allowlist; refuse private, loopback and link-local addresses (10/8, 172.16/12, 192.168/16, 127/8, 169.254.169.254); no redirects; timeout; response size cap; never return upstream errors or headers to the browser; a missing env variable gives a 500 that names the variable, not its value.

## Where the saved setting lives
`ConnectionRepository` (`lib/repositories/connection-repository.ts`): `local` or `api` (`NEXT_PUBLIC_DASHBOARD_STORE`).
`GET/PUT /products/{id}/connection` ↔ `ProductConnection` (no secrets, no tokens). The server needs it to make the calls. Writes need authorisation.

## Checklist for the developer
1. Store `ProductConnection` server-side; switch `NEXT_PUBLIC_DASHBOARD_STORE=api`.
2. Register the Entra app; implement sign-in/callback; encrypted token store; refresh; disconnect.
3. Route handlers for series/KPI: find the metric (`GET /products/{id}/metrics` or the workspace), then use `buildExcelRequests` / `buildRequest` and `readTable` / `readJson` with its `source`; allowlist for REST.
4. Replace the simulated dialog (`microsoft-sign-in-dialog.tsx`) with the redirect; replace the simulated "Check file" and "Test connection" with server calls that return status, file name, header cells and first rows (never tokens). Replace `readWorkbook()` and `readApiAnswer()` in `lib/metrics/sample.ts` with calls to routes that return the file's sheets (header + rows) and the API's answer, so the Metrics editor lists the real sheets, columns and fields. Nothing else in the editor or its test changes.
5. Company SSO for the whole dashboard: the login page and the session already exist in the UI (simulated); build the server side from docs/API-CONTRACT.md, "Auth" (the same Entra app can serve both, add the sign-in redirect URI). Roles for who may change a source; audit log.
6. Tests for `execute.ts`: parsing, headers, Graph URLs.

## Not decided
- Several sources per product; refresh/caching of fetched data; per-dashboard overrides (settings are per product by decision).
