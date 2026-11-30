# Add a product

1. Create `lib/products/<id>.ts` exporting a `Product` (see `lib/products/ai-box.ts`):
   - `id` — URL-safe, permanent (`/p/<id>`)
   - `logo` — optional `{ light, dark, width, height }` files in `public/brand/`; without it the name is shown as text
   - `metrics` — each with a permanent `id`, `{ th, en }` label, `group` (picker heading),
     `kind` (`flow` = per month, summed; `stock` = level, take latest), `defaultAggregation`
2. Add it to `products` in `lib/products/registry.ts`. It appears in the product switcher.
3. Mock data (until the API is ready): add `mockData["<id>"]` in `lib/data/mock/data.ts`,
   one array of 12 monthly values per metric and year.
4. Optional: a curated default layout, like `lib/templates/ai-box-executive.ts`, wired into
   the `executive` template's `build()`. Without it, templates fill boxes with the product's metrics in order.
5. Backend: the API must accept the new product id and metric ids (docs/API-CONTRACT.md).

The first visit to a product creates one starter dashboard in localStorage (`seed()` in
`lib/repositories/local-storage.ts`).
