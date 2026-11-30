/* eslint-disable @next/next/no-img-element -- plain <img> keeps the SVG crisp in PNG/PDF export */
import type { Product } from "@/lib/products/registry";
import { cn } from "@/lib/utils";

/**
 * Product logo that follows the theme. Ai-BOX: navy wordmark on light, white
 * wordmark on dark — the box icon keeps its gradient (Brand CI p.4). Never
 * recolour or stretch the logo; size it by height only.
 */
export function ProductLogo({ product, className }: { product: Product; className?: string }) {
  if (!product.logo) {
    return <span className={cn("text-xl font-bold tracking-tight", className)}>{product.name}</span>;
  }
  const { light, dark, width, height } = product.logo;
  return (
    <span className={cn("inline-flex h-7 shrink-0", className)}>
      <img src={light} alt={product.name} width={width} height={height} className="h-full w-auto dark:hidden" />
      <img src={dark} alt={product.name} width={width} height={height} className="hidden h-full w-auto dark:block" />
    </span>
  );
}
