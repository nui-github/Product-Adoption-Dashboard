/**
 * A product's metric catalogue: reading its groups and saving changes.
 * Saving goes to the workspace itself for a workspace created in the app, and to the catalogue repository for a built-in
 * product (docs/API-CONTRACT.md "Metrics"). Components call these and don't touch the store.
 */
import type { Product } from "@/lib/products/types";
import type { MetricCatalog } from "@/lib/schema/metric";
import { useWorkspaceStore } from "@/lib/workspaces/store";

/** Groups in display order: the saved order first, then any group a metric uses that isn't listed. */
export function groupsOf(product: Pick<Product, "groups" | "metrics">): string[] {
  const out = [...(product.groups ?? [])];
  for (const m of product.metrics) if (!out.includes(m.group)) out.push(m.group);
  return out;
}

export async function saveCatalog(productId: string, catalog: MetricCatalog): Promise<void> {
  const store = useWorkspaceStore.getState();
  const workspace = store.custom.find((w) => w.id === productId);
  if (workspace) await store.save({ ...workspace, metrics: catalog.metrics, groups: catalog.groups });
  else await store.saveCatalog(productId, catalog);
}
