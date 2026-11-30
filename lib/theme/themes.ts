/**
 * Themes and the few things a person may change on each one.
 *
 * A theme is a whole look (colours, surfaces, effects), chosen in the header. The html element gets the
 * theme id as its class (next-themes), and every colour comes from the tokens in app/globals.css.
 * The `dark:` Tailwind variant matches every theme whose mode is "dark" (see @custom-variant in globals.css).
 *
 * Keep the ids stable: they are saved in the browser. Changing a preset list here also means changing the
 * `--bgp-*` backgrounds and the default `--app-bg-image` of that theme in app/globals.css, and the strings
 * `theme.*` in lib/i18n/dictionaries.ts. Docs: docs/DESIGN-SYSTEM.md, "Themes".
 */
/** localStorage key of the saved customisation (read by the inline script too, so it lives in this server-safe module). */
export const APPEARANCE_KEY = "aibox-adoption:appearance:v1";

export const THEME_IDS = ["light", "dark", "neon", "glass-light", "glass-dark"] as const;
export type ThemeId = (typeof THEME_IDS)[number];
export const DEFAULT_THEME: ThemeId = "light";

/** The effect a theme has that its strength setting scales: neon glow, or the frosted-glass blur. */
export type ThemeFx = "glow" | "frost";

/** Every background preset id (the strings `theme.bg.<id>` and the CSS `--bgp-<id>` exist for each). */
export type BackgroundId =
  | "none"
  | "light-wash" | "light-dawn"
  | "dark-wash" | "dark-ember"
  | "neon-grid" | "neon-aurora" | "neon-sunset" | "neon-void"
  | "glass-lilac" | "glass-sky" | "glass-peach" | "glass-mint"
  | "glass-midnight" | "glass-ember" | "glass-ocean" | "glass-aurora";

export interface ThemeMeta {
  /** Decides the `dark:` variant, the product logo and the colour scheme of native controls. */
  mode: "light" | "dark";
  fx: ThemeFx | null;
  /** Background presets. The first one is the theme's own default ("none" = a plain page). */
  backgrounds: readonly BackgroundId[];
}

export const THEMES: Record<ThemeId, ThemeMeta> = {
  light: { mode: "light", fx: null, backgrounds: ["none", "light-wash", "light-dawn"] },
  dark: { mode: "dark", fx: null, backgrounds: ["none", "dark-wash", "dark-ember"] },
  neon: { mode: "dark", fx: "glow", backgrounds: ["neon-grid", "neon-aurora", "neon-sunset", "neon-void"] },
  "glass-light": { mode: "light", fx: "frost", backgrounds: ["glass-lilac", "glass-sky", "glass-peach", "glass-mint"] },
  "glass-dark": { mode: "dark", fx: "frost", backgrounds: ["glass-midnight", "glass-ember", "glass-ocean", "glass-aurora"] },
};

export const isThemeId = (v: unknown): v is ThemeId => typeof v === "string" && (THEME_IDS as readonly string[]).includes(v);

/** Accent colours: they replace the theme's primary colour (buttons, focus ring, the neon glow). Charts keep their validated palette. */
export const ACCENTS = ["blue", "violet", "green", "orange", "pink"] as const;
export type AccentId = (typeof ACCENTS)[number];

/** Effect strength: index into STRENGTH_VALUES, which is the multiplier (`--fx`) the CSS uses. */
export type Strength = 0 | 1 | 2;
export const STRENGTH_VALUES = [0.5, 1, 1.5] as const;
export const DEFAULT_STRENGTH: Strength = 1;

export type BackgroundChoice = { kind: "preset"; id: BackgroundId } | { kind: "image"; assetId: string };

/** What a person changed on one theme. Missing field = the theme's own value. */
export interface ThemeOverride {
  bg?: BackgroundChoice;
  accent?: AccentId;
  strength?: Strength;
}

/** The preset that is really shown: the saved one if this theme has it, otherwise the theme's default. */
export function presetFor(theme: ThemeId, override: ThemeOverride | undefined): BackgroundId {
  const list = THEMES[theme].backgrounds;
  const picked = override?.bg?.kind === "preset" ? override.bg.id : undefined;
  return picked && list.includes(picked) ? picked : list[0];
}
