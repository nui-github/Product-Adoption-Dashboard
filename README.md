# Ai-BOX Product Adoption Dashboard

Frontend for product adoption dashboards that managers use in C-level reviews.
Managers pick a layout, choose what each box shows, resize and move boxes, then
present full screen or export to PNG/PDF. Built for Ai-BOX first, and works for
any product registered in `lib/products/`.

**Status:** frontend with mock data. Backend integration is described in
[HANDOFF.md](HANDOFF.md) and [docs/API-CONTRACT.md](docs/API-CONTRACT.md).

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
```

Node 20.9 or newer (`.nvmrc` pins 22, which matches Vercel).

| Script | What it does |
|---|---|
| `npm run dev` | Dev server (Turbopack) |
| `npm run build` | Production build — run before every push |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript, no emit |

## Environment

Copy `.env.example` to `.env.local`. Every variable is optional while you use mock data.

| Variable | Values | Default |
|---|---|---|
| `NEXT_PUBLIC_DATA_MODE` | `mock` \| `api` — where numbers come from | `mock` |
| `NEXT_PUBLIC_DASHBOARD_STORE` | `local` \| `api` — where saved dashboards live | `local` |
| `NEXT_PUBLIC_API_BASE_URL` | Backend base URL, e.g. `/api` or `https://api.example.com` | `/api` |

## Stack

Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · shadcn/ui (Base UI) ·
lucide-react (UI icons) · Simple Icons (brand logos) · react-grid-layout · Recharts · zustand · zod · next-themes · html-to-image + jsPDF.
Brand: Ai-BOX Brand CI 2025 (IBM Plex Sans Thai, navy/blue/green).

## Features

- Dashboards per product, with a product switcher
- Four layout templates (one recreates the existing report slide)
- Edit mode: drag, resize, add, duplicate and remove boxes; undo on remove
- Widget settings: data source (product + metric), display type (KPI, line, area, column, bar comparison, donut),
  number format, YoY/MoM comparison, colour, notes, plan shading
- One date range for the whole dashboard, with quick ranges
- Present mode (full screen, fits the screen), PNG and PDF export
- Data-source settings per product: mock, REST or Excel Online with Microsoft sign-in (saved; real calls and the real sign-in are for the developer)
- Thai/English UI, light/dark theme

## Docs

| File | For |
|---|---|
| [HANDOFF.md](HANDOFF.md) | Developer hand-off: what is mock, what to connect, in which order |
| [CLAUDE.md](CLAUDE.md) / [AGENTS.md](AGENTS.md) | Rules for AI coding assistants working on this repo |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Layers, data flow, folder map |
| [docs/API-CONTRACT.md](docs/API-CONTRACT.md) | Endpoints and JSON the frontend expects |
| [docs/DATA-CONNECTIONS.md](docs/DATA-CONNECTIONS.md) | Data-source settings: what exists, secrets, how to make the calls real, SSRF rules |
| [docs/DESIGN-SYSTEM.md](docs/DESIGN-SYSTEM.md) | Colours, type, tokens, logo rules, chart palette |
| [docs/ADD-WIDGET.md](docs/ADD-WIDGET.md) | Add a widget type |
| [docs/ADD-PRODUCT.md](docs/ADD-PRODUCT.md) | Add a product and its metrics |
| [docs/DEPLOY.md](docs/DEPLOY.md) | GitHub and Vercel |
| [PLAN.md](PLAN.md) | Original plan and decisions |
