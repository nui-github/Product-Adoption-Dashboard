import type { Workspace } from "@/lib/schema/workspace";
import { useWorkspaceStore } from "@/lib/workspaces/store";
import { aiBox } from "./ai-box";
import { sampleSaas } from "./sample-saas";
import type { MetricDef, Product } from "./types";

/**
 * Every product the dashboard knows about (use useProducts() from ./use-products in components that must update): the built-in ones below (code) plus the workspaces people
 * created in the app (lib/workspaces). Add a built-in product here; custom ones need no code.
 */
export const builtInProducts: Product[] = [aiBox, sampleSaas];

export { DEFAULT_PRODUCT_ID } from "./default";

/** A custom workspace seen as a Product (it has no built-in logo: branding or its name is shown). */
export function workspaceToProduct(w: Workspace): Product {
  return { id: w.id, name: w.name, tagline: w.tagline ?? { th: "", en: "" }, metrics: w.metrics, custom: true };
}

/** Built-in products first, then custom workspaces in the order they were created. */
export function allProducts(): Product[] {
  return [...builtInProducts, ...useWorkspaceStore.getState().custom.map(workspaceToProduct)];
}

export function getProduct(id: string): Product | undefined {
  return builtInProducts.find((p) => p.id === id) ?? allProducts().find((p) => p.id === id);
}

export function getMetric(productId: string, metricId: string): MetricDef | undefined {
  return getProduct(productId)?.metrics.find((m) => m.id === metricId);
}

/** True when `id` is already used by a built-in product or a custom workspace. */
export const isProductIdTaken = (id: string) => allProducts().some((p) => p.id === id);

export type { Product, MetricDef } from "./types";
