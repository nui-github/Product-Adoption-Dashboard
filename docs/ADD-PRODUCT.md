# Add a product

**Without code:** pick "New workspace" in the product switcher (or `/p/<id>/settings/workspace` to change it later). A person names it, picks starter
metrics (basic set, copy another workspace, or empty) and edits name and logo afterwards; metrics, groups and where each metric's numbers come from are on the Metrics tab (`/p/<id>/settings/metrics`). It is stored through `workspaceRepository`
(localStorage in this build; `GET/PUT/DELETE /workspaces` for the backend, docs/API-CONTRACT.md "Workspaces"). Use the steps below when a product needs
hand-written mock data, a curated template, or a logo file that ships with the app.

1. Create `lib/products/<id>.ts` exporting a `Product` (see `lib/products/ai-box.ts`):
   - `id` — URL-safe, permanent (`/p/<id>`)
   - `logo` — optional `{ light, dark, width, height }` files in `public/brand/`; without it the name is shown as text
   - `metrics` — each with a permanent `id`, `{ th, en }` label, `group` (picker heading),
     `kind` (`flow` = per month, summed; `stock` = level, take latest), `defaultAggregation`, and optionally `source`
     (where the numbers come from; missing = the built-in sample numbers). This is only the starting set: people edit it on the Metrics tab
     and the edited catalogue is saved apart from the code (`lib/repositories/catalog-repository.ts`). `lib/products/ai-box.ts` also shows metrics that read the sample Excel file.
2. Add it to `products` in `lib/products/registry.ts`. It appears in the product switcher.
3. Mock data (until the API is ready): add `mockData["<id>"]` in `lib/data/mock/data.ts`,
   one array of 12 monthly values per metric and year. To make it reach the current month, add a base series
   (like `aiBoxBase`) and a rule per metric in `RULES` (walk / level / count / grow), then pass it through `extendToToday()`.
   The extension is seeded, so it is identical on every load.
4. Optional: a curated default layout, like `lib/templates/ai-box-executive.ts`, wired into
   the `executive` template's `build()`. Without it, templates fill boxes with the product's metrics in order.
5. Branding (optional): a person can replace the logo (light and dark mode) and the favicon of a workspace on
   `/p/<id>/settings/brand` (`lib/schema/branding.ts`, `lib/repositories/branding-repository.ts`). `logo` in step 1 is only the default.
6. Backend: the API must accept the new product id and metric ids (docs/API-CONTRACT.md).

The first visit to a product creates one starter dashboard in localStorage (`seed()` in
`lib/repositories/local-storage.ts`).
