import type { MetricCatalog } from "@/lib/schema/metric";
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
  return { id: w.id, name: w.name, tagline: w.tagline ?? { th: "", en: "" }, metrics: w.metrics, groups: w.groups, custom: true };
}

/** A built-in product with the metrics people edited on the Metrics tab (if any) in place of the code's starting set. */
export function withCatalog(p: Product, catalogs: Record<string, MetricCatalog>): Product {
  const c = catalogs[p.id];
  return c ? { ...p, metrics: c.metrics, groups: c.groups } : p;
}

/** Built-in products first, then custom workspaces in the order they were created. */
export function allProducts(): Product[] {
  const { custom, catalogs } = useWorkspaceStore.getState();
  return [...builtInProducts.map((p) => withCatalog(p, catalogs)), ...custom.map(workspaceToProduct)];
}

export function getProduct(id: string): Product | undefined {
  return allProducts().find((p) => p.id === id);
}

export function getMetric(productId: string, metricId: string): MetricDef | undefined {
  return getProduct(productId)?.metrics.find((m) => m.id === metricId);
}

/** True when `id` is already used by a built-in product or a custom workspace. */
export const isProductIdTaken = (id: string) => allProducts().some((p) => p.id === id);

export type { Product, MetricDef } from "./types";
