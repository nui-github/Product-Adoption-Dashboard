/**
 * Defaults and option lists for the text box widget (type "text").
 * The schema is in lib/schema/dashboard.ts; the renderer in components/widgets/text.
 */
import { newId } from "@/lib/id";
import type { ContentBlock, FontFamily, TextContent, TextStyle } from "@/lib/schema/dashboard";

/**
 * CSS font stacks. "brand" is IBM Plex Sans Thai (Brand CI 2025) and is the default; the others are
 * system fonts, offered because some text boxes (a quote, a code snippet) want a different voice.
 * Every stack lists a Thai-capable fallback.
 */
export const FONT_STACK: Record<FontFamily, string> = {
  // The workspace's font (Brand settings) when it has one, otherwise IBM Plex Sans Thai.
  brand: 'var(--app-font, var(--font-plex)), "IBM Plex Sans Thai", system-ui, sans-serif',
  sans: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", "Noto Sans Thai", sans-serif',
  serif: 'ui-serif, Georgia, "Noto Serif Thai", "Times New Roman", serif',
  mono: 'ui-monospace, SFMono-Regular, Menlo, "Noto Sans Thai", monospace',
};

/** Weights of IBM Plex Sans Thai loaded in app/layout.tsx. */
export const WEIGHTS = [400, 500, 600, 700] as const;

export const SIZE_MIN = 10;
export const SIZE_MAX = 160;

/**
 * Named text colours. Each draws in a shade that suits the current theme (CSS variables in app/globals.css), so a text
 * box set to "danger" stays readable when the theme changes. A fixed hex colour can't do that: it stays the same on every
 * theme, so a fixed colour carries one colour per theme family: `color` for light themes and `colorDark` for dark ones.
 */
export const COLOR_TOKENS = ["primary", "success", "warning", "danger", "muted"] as const;
export type ColorToken = (typeof COLOR_TOKENS)[number];
export const isColorToken = (v: string): v is ColorToken => (COLOR_TOKENS as readonly string[]).includes(v);

const TOKEN_VAR: Record<ColorToken, string> = {
  primary: "var(--primary)",
  success: "var(--text-success)",
  warning: "var(--text-warning)",
  danger: "var(--text-danger)",
  muted: "var(--muted-foreground)",
};

export const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

/** What a stored colour is: follow the box, a named colour, or a fixed hex. Anything else (old or damaged data) follows the box. */
export const colorKind = (color: string): "auto" | "token" | "hex" =>
  isColorToken(color) ? "token" : HEX_COLOR.test(color) ? "hex" : "auto";

/**
 * How to paint a text style's colour: a class and inline style for the element. A fixed colour with a dark-theme colour uses
 * two CSS variables and Tailwind's `dark:` variant (every dark theme), so it switches with the theme without any JavaScript.
 */
export function textColorProps(style: Pick<TextStyle, "color" | "colorDark">): { className?: string; style: React.CSSProperties } {
  switch (colorKind(style.color)) {
    case "token":
      return { style: { color: TOKEN_VAR[style.color as ColorToken] } };
    case "hex": {
      const dark = style.colorDark && HEX_COLOR.test(style.colorDark) ? style.colorDark : null;
      if (!dark) return { style: { color: style.color } };
      return {
        className: "text-(color:--tc) dark:text-(color:--tcd)",
        style: { "--tc": style.color, "--tcd": dark } as React.CSSProperties,
      };
    }
    default:
      return { style: { color: "inherit" } };
  }
}

/** The card colour a text box sits on, per theme family (see --card in app/globals.css). */
const SURFACE = { light: "#ffffff", dark: "#0c0f3a" } as const;
export type ThemeFamily = keyof typeof SURFACE;

const rgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const luminance = (hex: string) => {
  const [r, g, b] = rgb(hex).map((c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
/** WCAG contrast ratio of a colour on a theme family's card (1 to 21). */
export function contrastOn(hex: string, family: ThemeFamily): number {
  const a = luminance(hex) + 0.05;
  const b = luminance(SURFACE[family]) + 0.05;
  return Math.max(a, b) / Math.min(a, b);
}
/** Below this a text box colour is hard to read on that theme family (WCAG large text). */
export const MIN_READABLE = 3;

const toHex = (c: [number, number, number]) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("").toUpperCase()}`;

/**
 * The same colour made readable on a theme family: mixed toward black (light themes) or white (dark themes) until it reaches
 * 7:1, keeping its hue. Used to fill the other theme's colour when the user picks one, so white on a dark theme becomes a dark
 * grey on the light one. A colour that already reads well on that family is returned as it is.
 */
export function adaptTo(hex: string, family: ThemeFamily, target = 7): string {
  if (contrastOn(hex, family) >= target) return hex.toUpperCase();
  const toward = family === "light" ? 0 : 255;
  const [r, g, b] = rgb(hex);
  for (let step = 1; step <= 20; step++) {
    const t = step / 20;
    const mixed = toHex([r + (toward - r) * t, g + (toward - g) * t, b + (toward - b) * t]);
    if (contrastOn(mixed, family) >= target) return mixed;
  }
  return toHex([toward, toward, toward]);
}

export const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(n)));

export const defaultTextStyle = (): TextStyle => ({ font: "brand", size: 24, weight: 600, color: "auto", align: "left" });

export function newTextBlock(text = "ข้อความ"): ContentBlock {
  return {
    id: newId(),
    kind: "text",
    text,
    style: defaultTextStyle(),
    assetId: "",
    alt: "",
    fit: "contain",
    width: 60,
    align: "left",
  };
}

export function newImageBlock(assetId: string, alt: string): ContentBlock {
  return { ...newTextBlock(""), kind: "image", assetId, alt, width: 60 };
}

export function defaultTextContent(): TextContent {
  return { direction: "column", align: "stretch", justify: "start", gap: 12, padding: 16, blocks: [newTextBlock()] };
}
