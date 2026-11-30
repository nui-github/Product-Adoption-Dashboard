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

IBM Plex Sans Thai (300–700) via `next/font/google`, variable `--font-plex`. One family for
everything. KPI numbers: bold, tabular figures, tight tracking, size from the tile
(`clamp(2rem, min(40cqh, 30cqw), 9rem)`). Titles are sentence case, not all caps.

## Radius and spacing

`--radius: 12px` (= `--aibox-radius-4`). Tiles use `rounded-xl`. Grid gap 12px.

## Logo

- Use `<ProductLogo product={…} />`. Light theme: navy wordmark (`/brand/logo-ai-box.svg`);
  dark theme: white wordmark with the gradient box (`/brand/logo-ai-box-white.svg`), as on CI page 4.
- Size by height only. Don't recolour, outline, stretch, split, or place it on a busy background (CI page 5).
- `BoxMark` (the two interlocking squares) is the only decorative element: a faint outline on navy tiles and the app icon.
