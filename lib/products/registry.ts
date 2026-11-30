import { aiBox } from "./ai-box";
import { sampleSaas } from "./sample-saas";
import type { MetricDef, Product } from "./types";

/** Every product the dashboard knows about. Add new products here. */
export const products: Product[] = [aiBox, sampleSaas];

export const DEFAULT_PRODUCT_ID = aiBox.id;

export function getProduct(id: string): Product | undefined {
  return products.find((p) => p.id === id);
}

export function getMetric(productId: string, metricId: string): MetricDef | undefined {
  return getProduct(productId)?.metrics.find((m) => m.id === metricId);
}

export type { Product, MetricDef } from "./types";
