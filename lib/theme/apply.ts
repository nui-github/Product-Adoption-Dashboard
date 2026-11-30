import {
  STRENGTH_VALUES,
  THEMES,
  DEFAULT_STRENGTH,
  presetFor,
  type ThemeId,
  type ThemeOverride,
} from "./themes";

/** How the custom background image is doing: not used, still being read, readable, or gone (stored in another browser). */
export type ImageState = "none" | "loading" | "ready" | "missing";

/**
 * Puts a theme's customisation on the page as plain attributes and CSS variables, which app/globals.css reads:
 *  data-accent        replaces the primary colour
 *  --fx               strength of glow / frost (a multiplier)
 *  --app-bg-image     the page background (a preset from --bgp-*, or `none` when an <img> layer shows an image)
 *  data-bg-on         a background was chosen, so the page canvas turns transparent to let it show
 * Missing values remove the attribute/variable, which gives the theme's own look back.
 */
export function applyAppearance(root: HTMLElement, theme: ThemeId, override: ThemeOverride | undefined, image: ImageState) {
  const meta = THEMES[theme];

  if (override?.accent) root.dataset.accent = override.accent;
  else delete root.dataset.accent;

  if (meta.fx) root.style.setProperty("--fx", String(STRENGTH_VALUES[override?.strength ?? DEFAULT_STRENGTH]));
  else root.style.removeProperty("--fx");

  const useImage = override?.bg?.kind === "image" && image !== "missing";
  const preset = presetFor(theme, override);
  const isDefault = preset === meta.backgrounds[0];
  if (useImage) root.style.setProperty("--app-bg-image", "none");
  else if (!isDefault) root.style.setProperty("--app-bg-image", `var(--bgp-${preset})`);
  else root.style.removeProperty("--app-bg-image");

  // Light and dark keep an opaque page unless a background was chosen (the other themes are always see-through, in CSS).
  if (useImage || !isDefault) root.dataset.bgOn = "";
  else delete root.dataset.bgOn;
}
