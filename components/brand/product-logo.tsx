"use client";

/* eslint-disable @next/next/no-img-element -- plain <img> keeps the SVG crisp in PNG/PDF export, and user images are data: URLs */
import { useBranding } from "@/lib/branding/use-branding";
import { useAsset } from "@/lib/assets/use-asset";
import type { Product } from "@/lib/products/registry";
import { cn } from "@/lib/utils";

/**
 * Workspace logo that follows the theme: the light logo on light themes, the dark logo (a white or light
 * version) on dark themes. A workspace's own logos (settings, "Brand") win; without them the product's
 * built-in logo is used, and without that its name as text. If only one custom logo is set it serves both
 * themes. Images are always drawn with <img> (user SVG is never inlined). Never recolour or stretch a logo;
 * size it by height only. Ai-BOX: navy wordmark on light, white wordmark on dark (Brand CI p.4).
 */
export function ProductLogo({ product, className }: { product: Product; className?: string }) {
  const branding = useBranding(product.id);
  const lightId = branding?.logoLight ?? branding?.logoDark ?? "";
  const darkId = branding?.logoDark ?? branding?.logoLight ?? "";
  const light = useAsset(lightId);
  const dark = useAsset(darkId);
  const box = cn("inline-flex h-7 shrink-0", className);

  // Don't flash the built-in logo before the workspace's own is known.
  if (branding === undefined) return <span aria-hidden className={cn(box, "w-24")} />;

  const custom = lightId || darkId;
  if (custom) {
    if (light.status === "loading" || dark.status === "loading") return <span aria-hidden className={cn(box, "w-24")} />;
    // Missing = the image was uploaded in another browser: fall through to the built-in logo.
    if (light.status === "ready" && dark.status === "ready") {
      return (
        <span className={box}>
          <img
            src={light.asset.dataUrl}
            alt={product.name}
            width={light.asset.width}
            height={light.asset.height}
            className="h-full w-auto object-contain dark:hidden"
          />
          <img
            src={dark.asset.dataUrl}
            alt={product.name}
            width={dark.asset.width}
            height={dark.asset.height}
            className="hidden h-full w-auto object-contain dark:block"
          />
        </span>
      );
    }
  }

  if (!product.logo) {
    return <span className={cn("text-xl font-bold tracking-tight", className)}>{product.name}</span>;
  }
  const { light: lightSrc, dark: darkSrc, width, height } = product.logo;
  return (
    <span className={box}>
      <img src={lightSrc} alt={product.name} width={width} height={height} className="h-full w-auto dark:hidden" />
      <img src={darkSrc} alt={product.name} width={width} height={height} className="hidden h-full w-auto dark:block" />
    </span>
  );
}
