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
(light) and `.dark`. Dark mode is its own palette, not an inversion. Three more themes (neon, glass light,
glass dark) use the same token names; see **Themes** below.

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

Chart types: line, area, column (grouped, or stacked with a 2px card-coloured gap, top ends rounded 4px on the baseline), bar comparison
(horizontal bars, one per metric, as long as its share of the largest) and donut (62% hole, 2px gaps, total in the middle, a legend with the
value and the percentage). Colour is never the only cue: the bar comparison and the donut always list the metric names and values.
Metrics of a bar comparison or a donut are reduced over the date range (sum, latest or average): mixing a total with a level is the
person's choice, so label the box accordingly.

## Themes

The header's palette button opens the theme picker (`components/app/theme-menu.tsx`, `theme-panel.tsx`).
Five themes; the `html` element gets the id as its class (next-themes, `enableSystem` off):

| id | mode | Look |
|---|---|---|
| `light` | light | Ai-BOX brand light (default) |
| `dark` | dark | Ai-BOX brand dark |
| `neon` | dark | Deep ink, electric cyan primary, violet/magenta light. Panels glow in the primary colour |
| `glass-light` | light | Frosted white panels (`backdrop-filter`) over a pastel wash |
| `glass-dark` | dark | Smoked glass over a deep blue night with a warm or cool glow |

- **Mode** (`lib/theme/themes.ts` `THEMES[id].mode`) decides the `dark:` variant (`@custom-variant dark` in
  globals.css lists `.dark`, `.neon`, `.glass-dark`), the product logo variant and the Sonner toast theme.
  A new dark theme must be added to that variant, to the dark base selector in globals.css and to `THEMES`.
- **Tokens only.** Components never branch on the theme; neon/glass differ through the same tokens
  (`--card` is translucent in the glass themes) plus a few effect rules at the end of the theme block in
  globals.css (`backdrop-filter` on `.bg-card`, `.bg-popover`, `[data-slot="widget"]`; glow `box-shadow`).
  `WidgetFrame` carries `data-slot="widget"` for this.
- **Charts.** Neon has its own series colours (`#0BA0D6 #E5601A #9645F5 #0BA56A`), validated with the dataviz
  validator on the neon card (dark band L 0.48–0.67, CVD ΔE >= 24 adjacent). Glass light/dark reuse the light/dark
  palettes. Accents never touch `--chart-*`.
- **What a person can change per theme** (saved in this browser: `lib/theme/appearance.ts`, key
  `aibox-adoption:appearance:v1`, overrides keyed by theme id; "Reset this theme" clears one):
  1. *Background*: one of 3–4 presets per theme (CSS gradients `--bgp-<id>`; the first is the theme's default) or
     the person's own **JPG/PNG** (no SVG here; up to 25 MB, shrunk automatically as JPEG until it fits the store,
     `processImage(file, { shrinkToFit: true })`). A photo is drawn with `<img>` under a dimming scrim
     (`--app-bg-scrim`), stored as an asset (`assetRepository`), only its id is saved.
  2. *Accent colour*: blue, violet, green, orange, pink (`data-accent` on html, `.acc-*` in globals.css). Replaces
     `--primary`, `--ring` and the sidebar primary. Button text contrast checked: white on the light variants (>= 4.6:1), ink
     on the dark variants (>= 5.4:1).
  3. *Glow* (neon) / *Frost* (glass): soft, medium, strong. Sets `--fx` (0.5 / 1 / 1.5), which scales glow size and
     opacity, glass blur and card opacity.
- **How it is applied.** `AppearanceProvider` (components/app/appearance-provider.tsx) calls `applyAppearance`
  (lib/theme/apply.ts), which sets `data-accent`, `--fx`, `--app-bg-image` and `data-bg-on` on `<html>`. A static inline
  script in `<head>` (lib/theme/init-script.ts) does the same before first paint, so there is no flash: keep the two in step.
  `--canvas` is the dashboard canvas colour: opaque on light/dark, transparent when a background shows
  (always on neon/glass, or `data-bg-on` on light/dark).
- **Export and present.** The background layer (`[data-app-bg]`) is outside the exported element, so
  `lib/export.ts` paints it onto the copy that is rendered. html-to-image can't capture `backdrop-filter`: in a PNG/PDF
  the glass panels are see-through without the blur. Present mode draws its own `AppBackground` inside the overlay.
- **Adding a preset or theme.** Add the id to `BackgroundId`/`THEMES`, the `--bgp-<id>` gradient (only gradients that
  scale, no fixed pixel images) and, for a theme, its tokens, default `--app-bg-image`, `.tswatch-<id>` and the `theme.t.*` and
  `theme.bg.*` strings (en + th). Run the palette validator if the chart colours change.
- Known limits: an uploaded background that is replaced stays in the asset store (no cleanup yet, same as text-box images);
  the photo lives only in this browser's storage (it doesn't follow the person to another browser).

## Type

IBM Plex Sans Thai (400–700) via `next/font/google`, variable `--font-plex`. One family for
everything. KPI numbers: bold, tabular figures, tight tracking, size from the tile
(`clamp(2rem, min(40cqh, 30cqw), 9rem)`). Titles are sentence case, not all caps.

Text boxes let the user pick another family (system sans-serif, serif, monospace), size 10-160px, weight 400-700 (the loaded
weights of IBM Plex Sans Thai) and a colour. The default is the brand font and "auto" colour, which follows the box (white on navy,
ink on white).

Text-box colours must survive a theme change, so a block's colour is one of three kinds (`colorKind` in `lib/text-widget.ts`):
**auto** (follows the box), a **named colour** (`primary`, `success`, `warning`, `danger`, `muted`: `--primary`, `--text-success|warning|danger`
and `--muted-foreground` in globals.css, with a shade per theme family, all >= 4.5:1 on that theme's card), or a **fixed hex**. A fixed hex
does not adapt, so it is a pair: `color` for light themes and `colorDark` for dark themes (dark, neon, glass dark), applied with Tailwind's
`dark:` variant through two CSS variables (`textColorProps`). The picker edits the colour of the theme type you are looking at and fills the
other with `adaptTo()` (same hue, mixed toward black or white until 7:1 on that card) unless the other one already reads at 3:1
(`MIN_READABLE`); a row under 3:1 shows a warning and a "fix from the other" button. Older boxes with no `colorDark` use `color` everywhere. Render and preview both use `textColorProps`. When you add a
theme, give it values for the `--text-*` variables. Named colours are meant for the default (plain/clear) box; on a navy tile use "auto". Keep the brand font for anything that represents the company.

### Workspace font

A workspace can use another font on `/p/{id}/settings/brand` ("Font"); the default stays IBM Plex Sans Thai. The setting is `branding.font.family`
(a Google Fonts name, validated by `FONT_FAMILY_PATTERN` in `lib/schema/branding.ts`). How it works:
- `components/app/branding-effects.tsx` reads the branding for `/p/{id}/...`, sets `--app-font` on `<html>` and loads the font's stylesheet
  (`lib/branding/google-fonts.ts`: one `<link rel="stylesheet" crossorigin="anonymous">` per family, weights 400-700 with a plain retry for
  single-weight fonts). Leaving the workspace removes `--app-font`, so other workspaces keep their own font.
- `--font-sans` and `--font-heading` in globals.css are `var(--app-font, var(--font-plex)), "IBM Plex Sans Thai", system-ui, sans-serif`, so every
  page, chart label and card title follows. Text-box blocks set to the "workspace font" (`FONT_STACK.brand`) follow too.
- The picker offers a hand-picked list (Thai, sans, serif, mono; all verified to serve weights 400-700) plus "another Google font": a typed name is
  accepted only after Google's stylesheet for it loads (unknown names get HTTP 400). No API key is used.
- Latin-only fonts have no Thai glyphs, so Thai text falls back to IBM Plex Sans Thai. The list marks fonts that draw Thai letters with a "Thai" tag (the Thai sans group and the Thai serif fonts); prefer those for Thai dashboards.
- PNG/PDF export embeds the font (the stylesheet and font files are CORS-enabled by Google), checked with Kanit.
- **Privacy and speed:** viewers download the font from Google (fonts.googleapis.com, fonts.gstatic.com), which sends their IP address to Google. If that is not
  acceptable, self-host the fonts (next/font/local or next/font/google at build time) instead of loading them at runtime. A font shows in IBM Plex Sans Thai for a
  moment on first load (`display=swap`) and the saved font is read in the browser, so the first paint of a workspace page can use the default font briefly.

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
- A workspace can replace it on `/p/<id>/settings/brand` with its own light-mode and dark-mode logo (JPG, PNG, SVG; one logo serves
  both modes if only one is set) and its own favicon. `ProductLogo` picks the custom image first, then the product's built-in logo,
  then the name as text. It draws images with `<img>` only (user SVG is never inlined) and shows an empty placeholder until the
  saved branding is read, so a custom workspace never flashes the built-in logo. The favicon is applied by
  `components/app/branding-effects.tsx` from the URL (`/p/{id}/...`) and restored when leaving the workspace.
- Size by height only. Don't recolour, outline, stretch, split, or place it on a busy background (CI page 5).
- `BoxMark` (the two interlocking squares) is Ai-BOX's own graphic: a faint outline on navy tiles and the browser tab icon
  (`public/brand/icon.svg`). It is not the system's mark.
- The app header's mark is the lucide `ChartNoAxesCombined` icon (bars + trend line) in a `bg-primary` tile. The dashboard serves
  many products, so the header doesn't wear one product's logo; each product's logo (`ProductLogo`) sits in the page content.
