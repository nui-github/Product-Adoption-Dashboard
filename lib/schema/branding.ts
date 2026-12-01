/**
 * Branding of a workspace (a product): its own logo and favicon, set on /p/{id}/settings/brand.
 * One ProductBranding per product; every page of that product uses it. Missing fields fall back to the
 * product's built-in logo (lib/products) and the app's icon.
 *
 * Images are not stored here: each field is the id of an asset (lib/assets), like images in text boxes.
 * JPG, PNG and SVG are accepted for logos; SVG is only ever drawn with <img> (a favicon is handed to the
 * browser as an image URL, never inlined). Docs: docs/API-CONTRACT.md, "Branding".
 */
import * as z from "zod/mini";

/** A Google Fonts family name: letters, digits and spaces only. It is put into a URL and a CSS value, so nothing else is allowed. */
export const FONT_FAMILY_PATTERN = /^[A-Za-z0-9][A-Za-z0-9 ]{1,38}[A-Za-z0-9]$/;

export const ProductBranding = z.object({
  productId: z.string().check(z.minLength(1)),
  /** Logo shown on light themes. If only one logo is set it is used on both. */
  logoLight: z.optional(z.string()),
  /** Logo shown on dark themes (a white or light version). */
  logoDark: z.optional(z.string()),
  favicon: z.optional(z.string()),
  /** Font family of the workspace's pages, from Google Fonts. Missing = IBM Plex Sans Thai (the brand font, bundled). */
  font: z.optional(z.object({ family: z.string().check(z.regex(FONT_FAMILY_PATTERN)) })),
  updatedAt: z.optional(z.string()),
});
export type ProductBranding = z.infer<typeof ProductBranding>;

export const emptyBranding = (productId: string): ProductBranding => ({ productId });

/** True when a workspace has any custom branding. */
export const hasBranding = (b: ProductBranding | null | undefined) =>
  Boolean(b && (b.logoLight || b.logoDark || b.favicon || b.font));
