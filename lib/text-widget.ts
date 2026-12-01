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

/** Brand colours offered as swatches ("auto" first). A custom hex is also allowed. */
export const COLOR_SWATCHES = ["auto", "#010136", "#1F5DF9", "#16EA9E", "#666666", "#FFFFFF"] as const;

export const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

/** CSS colour for a stored colour value. */
export const colorCss = (color: string) => (color === "auto" || !HEX_COLOR.test(color) ? "inherit" : color);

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
