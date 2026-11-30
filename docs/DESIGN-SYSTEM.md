# Design system

Source: **Ai-BOX Brand CI Guideline 2025 v1.0** and the `aibox-design-system` token repo
(`--aibox-*` tokens, radius scale). Tokens for this app live in `app/globals.css`.

## Colour

| Role | Hex | Token |
|---|---|---|
| Navy (ink, KPI tiles) | `#010136` | `brand-navy`, `--foreground` (light) |
| Blue (primary actions) | `#1F5DF9` | `brand-blue`, `--primary` |
| Green (accent, "up") | `#16EA9E` | `brand-green`, `trend-up` |
| Gray | `#666666` | `brand-gray` |
| White | `#FFFFFF` | `--card` (light) |
| Gradient | `#1F5DF9 → #16EA9E` | logo box, `BoxMark` |

shadcn variables (`--primary`, `--background`, `--muted`, …) are mapped to these in `:root`
(light) and `.dark`. Dark mode is its own palette, not an inversion.

### Tiles (`--tile-*`)

| Variant | Use |
|---|---|
| `navy` | headline numbers (blue→navy gradient, white text, faint box watermark) |
| `sky` | secondary numbers |
| `mint` | a third group (Doc2Sign in the default layout) |
| `plain` | charts |

### Change badges

Up = green background, down = orange (`#F47B20`), both with navy text and an arrow icon so
colour is never the only cue. Format: `+75%`, `−8.26%` (two decimals under 10%).

### Chart palette (`--chart-1..4`)

| | Light (on `#FFFFFF`) | Dark (on `#0C0F3A`) |
|---|---|---|
| 1 | `#1F5DF9` | `#4F7FFF` |
| 2 | `#0B8F62` | `#0C9E6D` |
| 3 | `#CF5D0C` | `#D46A17` |
| 4 | `#9B3FC9` | `#CC55C8` |

Both sets pass the dataviz palette validator (lightness band, chroma, colour-blind separation,
≥ 3:1 contrast with the card). Brand green `#16EA9E` is too light for lines on white, which is
why series 2 is a deeper green. Series are assigned in this fixed order; a chart shows at most four.
If you change these, re-run the validator for both modes.

Charts: 2px lines, 4px dots with a card-coloured ring, horizontal grid only, y-axis from 0,
months after the selected range shaded as **Plan** when "show plan" is on.

## Type

IBM Plex Sans Thai (400–700) via `next/font/google`, variable `--font-plex`. One family for
everything. KPI numbers: bold, tabular figures, tight tracking, size from the tile
(`clamp(2rem, min(40cqh, 30cqw), 9rem)`). Titles are sentence case, not all caps.

Text boxes let the user pick another family (system sans-serif, serif, monospace), size 10-160px, weight 400-700 (the loaded
weights of IBM Plex Sans Thai) and a colour. The default is the brand font and "auto" colour, which follows the box (white on navy,
ink on white). Keep the brand font for anything that represents the company.

## Radius and spacing

`--radius: 12px` (= `--aibox-radius-4`). Tiles use `rounded-xl`. Grid gap 12px.

## Scrollbars

Inner scroll areas (the widget settings panel) hide their scrollbar until the area is used: add the class `scroll-hover`
(`app/globals.css`). The thumb appears while the pointer is over the area or keyboard focus is inside it; a thin track is always
reserved so nothing shifts when it appears. The page's own scrollbar is left as the browser draws it.

## Icons

Two sources, each for one job. Don't mix them and don't add a third.

| What | Source | How |
|---|---|---|
| UI icons: buttons, menus, status, arrows, widget types | **lucide-react** | `import { Download } from "lucide-react"` (shadcn is configured with `iconLibrary: lucide`) |
| Third-party brand logos: GitHub, Line, Google, a customer's brand | **Simple Icons** (`simple-icons`, CC0) | `import { siGithub } from "simple-icons"` then `<BrandIcon icon={siGithub} />` |
| Ai-BOX's own logo and box mark | Brand CI SVGs in `public/brand/` | `ProductLogo`, `BoxMark` — not in Simple Icons |

`BrandIcon` (`components/brand/brand-icon.tsx`):
- `color="current"` (default) follows the text colour, so it works in light and dark. `color="brand"` uses the
  brand's official hex; some brands are near-black or near-white and disappear on one theme, so use it only on a surface you control.
- It sets an accessible name from the brand title; pass `title=""` when a visible label sits next to it.
- Size with `className` (`size-5` default).
- Always import by name. Importing everything or resolving a slug at runtime bundles ~3,500 icons
  (checked: four named icons add about 2 kB to a route; no other icon reaches the client bundle).
- A brand that isn't in Simple Icons (or was removed for legal reasons): show its name as text. Don't draw or recolour a logo.
  Simple Icons are only the logos' shapes; each brand's trademark rules still apply, so check a brand's guidelines
  before putting its logo in a customer-facing or exported report (`icon.guidelines` links to them when known).

## Logo

- Use `<ProductLogo product={…} />`. Light theme: navy wordmark (`/brand/logo-ai-box.svg`);
  dark theme: white wordmark with the gradient box (`/brand/logo-ai-box-white.svg`), as on CI page 4.
- Size by height only. Don't recolour, outline, stretch, split, or place it on a busy background (CI page 5).
- `BoxMark` (the two interlocking squares) is Ai-BOX's own graphic: a faint outline on navy tiles and the browser tab icon
  (`public/brand/icon.svg`). It is not the system's mark.
- The app header's mark is the lucide `ChartNoAxesCombined` icon (bars + trend line) in a `bg-primary` tile. The dashboard serves
  many products, so the header doesn't wear one product's logo; each product's logo (`ProductLogo`) sits in the page content.
