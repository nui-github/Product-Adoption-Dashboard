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
 * theme, so give it a `colorDark` for dark themes.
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

/** A lighter version of a colour, as the starting point for its dark-theme colour. */
export function lighten(hex: string, amount = 0.55): string {
  const n = parseInt(hex.slice(1), 16);
  const mix = (c: number) => Math.round(c + (255 - c) * amount);
  const out = (mix((n >> 16) & 255) << 16) | (mix((n >> 8) & 255) << 8) | mix(n & 255);
  return `#${out.toString(16).padStart(6, "0").toUpperCase()}`;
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
