# Data connections

How a product's numbers get into the dashboards, and how a manager chooses that.
Screen: `/p/{productId}/settings/data` (button "Data source" on the dashboard list).

## Status: settings are real, calls are not

| Part | State |
|---|---|
| Settings screen, validation, saving | Done. Saved per product in localStorage (`ConnectionRepository`) |
| Dashboards read the numbers from the saved source | **Not connected.** They always use mock data (`lib/data/mock`) |
| "Test connection" | **Simulated.** Checks the settings, builds the request, prints a sample answer. No network call |
| "Try the mapping with a real answer" (REST, GraphQL) | Real, runs in the browser on pasted JSON. Catches a wrong path or field name |
| CSV upload | Reads only the header row in the browser. The file is not stored or sent |
| Webhook endpoint | Shown to the user but **does not exist yet** |

A developer makes the calls real. Everything needed to do so is in this folder of code, and the rest of this file says how.

## Choices (one setting per product)

`lib/schema/connection.ts` → `ProductConnection`: `active` is one of

| `active` | Direction | What the manager fills in |
|---|---|---|
| `mock` | – | nothing (default) |
| `rest` | we call them | URL, GET/POST, query, headers, body, auth, where the numbers are in the JSON, source name per metric |
| `graphql` | we call them | endpoint, query, variables, headers, auth, where the numbers are, source name per metric |
| `file` | we read a file | CSV upload **or** a Google Sheet published as CSV; month column; column per metric |
| `webhook` | they call us | signature header name and the name of the signing secret |

The configs of the other types are kept, so switching the choice back loses nothing. Validation (`lib/connections/validate.ts`) applies only to the active type.

Placeholders usable in the URL, query values, header values, body and GraphQL variables:
`{productId}` `{metric}` (the source's name for the metric, else our metric id) `{from}` `{to}` (YYYY-MM-DD) `{fromMonth}` `{toMonth}` (YYYY-MM).

## Secrets: names only, never values

Auth fields hold `secretRef`, the **name** of a server environment variable (`ETAX_API_KEY`).

- The form rejects anything that is not `[A-Z][A-Z0-9_]{1,63}`, so a pasted key is refused.
- Headers typed in plain (`Authorization`, `token`, `api-key`, `cookie` …) get a warning: secrets go under Authentication.
- The real value lives in Vercel → Environment Variables (or the backend's secret store) and is read **on the server only**.
- The browser must never see a secret. That is why the real calls run server-side (below), not in the browser. It also avoids CORS.
- `NEXT_PUBLIC_*` variables are shipped to every visitor. Never put a secret in one.

## The pieces already written (pure functions, no network)

`lib/connections/execute.ts`

```ts
buildRequest(kind, cfg, ctx, secret) // -> { method, url, headers, body }   secret(ref) returns the value, or null to print ‹REF›
extractSeries(json, mapping)         // -> { points: [{period, value}], skipped, error? }
sampleResponse(mapping, points)      // JSON in the shape the mapping describes (used by the test preview)
```

## Making the calls real (REST and GraphQL)

Target flow. The browser keeps calling our own API (docs/API-CONTRACT.md); the server uses the saved connection:

```
browser ─ GET /api/products/{id}/metrics/{metric}/series ─▶ route handler (server)
                                                            1. load ProductConnection for {id}
                                                            2. buildRequest(..., ref => process.env[ref] ?? null)
                                                            3. fetch upstream (https, timeout, allowlist)
                                                            4. extractSeries(json, cfg.mapping)
browser ◀──────────── { points: [...] } ──────────────────  5. respond in the contract's shape
```

Sketch (`app/api/products/[productId]/metrics/[metricId]/series/route.ts`):

```ts
import { buildRequest, extractSeries } from "@/lib/connections/execute";

export async function GET(req: Request, { params }: { params: Promise<{ productId: string; metricId: string }> }) {
  const { productId, metricId } = await params;
  const { searchParams } = new URL(req.url);
  const conn = await loadConnection(productId);                       // your DB / store
  if (conn.active !== "rest" && conn.active !== "graphql") return Response.json({ points: [] });

  const cfg = conn.active === "rest" ? conn.rest : conn.graphql;
  const metric = cfg.mapping.metricKeys[metricId]?.trim() || metricId;
  const ctx = { productId, metric, from: searchParams.get("from")!, to: searchParams.get("to")! };

  const built = buildRequest(conn.active, cfg, ctx, (ref) => process.env[ref] ?? null);
  const res = await fetch(built.url, {
    method: built.method, headers: built.headers, body: built.body,
    redirect: "error", signal: AbortSignal.timeout(10_000), cache: "no-store",
  });
  if (!res.ok) return Response.json({ error: "upstream" }, { status: 502 });
  return Response.json({ points: extractSeries(await res.json(), cfg.mapping).points });
}
```

Then set `NEXT_PUBLIC_DATA_MODE=api` (see HANDOFF.md). `lib/data/api/provider.ts` already calls that path.

**Server-side request safety (required, not optional).** The URL comes from a form, so a route that fetches it is an SSRF risk:
- allow only `https`; keep an allowlist of upstream hosts (env or config) and reject others;
- resolve the host and refuse private, loopback and link-local addresses (10/8, 172.16/12, 192.168/16, 127/8, 169.254.169.254 …);
- `redirect: "error"` (or re-check every hop), a timeout, and a cap on the response size;
- never echo upstream error bodies or request headers to the browser (they can contain secrets);
- only logged-in managers may change a connection (it decides where the server sends requests and with which secret name). The local build has no auth, so add it with the backend.

Missing a secret in `process.env` → respond 500 with a message naming the variable, not its value.

## CSV and Google Sheets

- Sheet: the manager publishes it (File → Share → Publish to web → CSV) and pastes the link; the server fetches that public URL (same SSRF rules, host `docs.google.com` only).
- Upload: the real version must send the file to the backend and store it; this build only reads the header row.
- Parse on the server, take `periodColumn` and `metricColumns[metricId]`, produce `[{period, value}]`. `lib/connections/csv.ts` has a minimal parser for headers only; use a real CSV library for data (quoted newlines etc.).

## Webhook (they push to us)

Endpoint to build: `POST /api/ingest/{productId}` (the form shows it with copy buttons).

```
Header  {signatureHeader}: sha256=<hex HMAC-SHA256 of the RAW body, key = process.env[secretRef]>
Body    { "metric": "etax.transactions", "period": "2025-04", "value": 322000 }
```
- Verify the signature on the raw bytes with a constant-time compare **before** parsing. Reject otherwise (401).
- Accept only metric ids of that product; `period` is `YYYY-MM`; `value` a finite number or `null`.
- Upsert by `(productId, metricId, period)` so retries are harmless. Prefer a timestamp header and reject old requests to stop replays.
- The series endpoint then reads what was stored instead of calling upstream.

## Where the saved setting lives

`ConnectionRepository` (`lib/repositories/connection-repository.ts`): `local` (default) or `api`. For `api`:

```
GET /products/{productId}/connection   -> ProductConnection (404 = none yet, UI uses defaults)
PUT /products/{productId}/connection   <- ProductConnection (returns the saved one)
```
It has the same switch as dashboards (`NEXT_PUBLIC_DASHBOARD_STORE`). The server needs this record to make the calls above, so store it server-side; it contains no secrets.
Writes must be authorised (see safety list).

## Checklist for the developer

1. Store `ProductConnection` server-side (`GET/PUT /products/{id}/connection`) and switch `NEXT_PUBLIC_DASHBOARD_STORE=api`.
2. Build the series (and KPI) route handlers as sketched; set the secrets in Vercel; add the host allowlist and private-address check.
3. Replace the simulated step in `lib/connections/test-connection.ts` with a call to a server route (`POST /api/products/{id}/connection/test`) that performs one real request and returns the status, the first rows and the extraction result. Keep the secret out of the response.
4. Build `/api/ingest/{productId}` if the Webhook option is used; file storage + parser if CSV is used.
5. Add login and role checks for changing a connection.
6. Add tests for `execute.ts` (pure): placeholders, auth headers, bad paths, date → month, null values.

## Not decided yet

- A product with several sources (for example E-TAX from REST and Doc2Sign from a sheet): today a product has one source. To split it, allow one connection per metric group and add `connectionId` to `MetricDef`.
- Refresh and caching of upstream data (server cache, revalidate time, "refresh now").
- Per-dashboard overrides: settings are per product by decision.
