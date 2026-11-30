/**
 * A workspace a person created in the app (a product that is not built into the code).
 * Built-in products live in lib/products/*.ts; custom ones live here and are merged into the registry
 * (lib/products/registry.ts) as Products. Same shape as a Product's metric catalogue, so every page works for both.
 *
 * Metric ids are saved inside dashboards and in API calls: once created, an id never changes (only the
 * label, group, unit and aggregation can be edited). Docs: docs/API-CONTRACT.md, "Workspaces".
 */
import * as z from "zod/mini";
import { Aggregation, LocalizedText } from "./dashboard";

export const MetricDefSchema = z.object({
  id: z.string().check(z.minLength(1)),
  label: LocalizedText,
  group: z.string(),
  kind: z.enum(["flow", "stock"]),
  defaultAggregation: Aggregation,
  unit: z.optional(LocalizedText),
});
export type MetricDefInput = z.infer<typeof MetricDefSchema>;

export const Workspace = z.object({
  /** URL-safe and permanent: /p/{id}. */
  id: z.string().check(z.minLength(1)),
  name: z.string().check(z.minLength(1)),
  tagline: z.optional(LocalizedText),
  metrics: z.array(MetricDefSchema),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Workspace = z.infer<typeof Workspace>;

export const WorkspaceList = z.array(Workspace);

/** URL-safe id from a name: lower-case latin letters and digits joined by "-". Thai-only names give "". */
export function slugify(text: string): string {
  return text
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}
