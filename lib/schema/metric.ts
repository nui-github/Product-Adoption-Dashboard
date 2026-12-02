/**
 * Where a metric's monthly numbers come from, and how several columns/fields become one number.
 *
 * A metric belongs to a product (workspace). Its `source` says which of the product's connections
 * (lib/schema/connection.ts) it reads and which columns/fields it uses:
 *   mock  - the built-in sample numbers (no connection)
 *   rest  - a list of rows in a JSON answer: a month field + one or more number fields
 *   excel - a worksheet of a workbook on Excel Online: a month column + one or more number columns
 * More than one column/field are combined with `combine` (add, subtract, average, percent).
 *
 * A metric with no `source` is a mock one (older saved workspaces). Nothing secret is stored here.
 */
import * as z from "zod/mini";
import { Aggregation, LocalizedText } from "./dashboard";

/**
 * How the chosen columns make one number for a month.
 *  sum      - add them all up
 *  subtract - the first minus all the others
 *  average  - the mean of the ones that have a value
 *  percent  - the first divided by the second, times 100 (exactly two columns)
 */
export const COMBINE_OPS = ["sum", "subtract", "average", "percent"] as const;
export const Combine = z.enum(COMBINE_OPS);
export type Combine = z.infer<typeof Combine>;

export const MockSource = z.object({ type: z.literal("mock") });
export type MockSource = z.infer<typeof MockSource>;

export const RestSource = z.object({
  type: z.literal("rest"),
  /** Dot path to the list of rows in the answer, e.g. "data.items". Empty = the answer itself is the list. */
  dataPath: z.string(),
  /** Field of each row with the month ("2025-04", "2025-04-30"). */
  periodField: z.string(),
  /** Fields of each row that make the number (at least one). */
  valueFields: z.array(z.string()),
  combine: z._default(Combine, "sum"),
  /** The metric's name in the source system; fills the {metric} placeholder of the connection. Empty = our id. */
  metricKey: z._default(z.string(), ""),
});
export type RestSource = z.infer<typeof RestSource>;

export const ExcelSource = z.object({
  type: z.literal("excel"),
  /** Worksheet name. */
  sheet: z.string(),
  /** Optional A1 range such as "A1:N40". Empty = the whole used area. The first row must be the headers. */
  range: z._default(z.string(), ""),
  /** Header text of the month column. */
  periodColumn: z.string(),
  /** Header text of the columns that make the number (at least one). */
  valueColumns: z.array(z.string()),
  combine: z._default(Combine, "sum"),
});
export type ExcelSource = z.infer<typeof ExcelSource>;

export const MetricSource = z.discriminatedUnion("type", [MockSource, RestSource, ExcelSource]);
export type MetricSource = z.infer<typeof MetricSource>;
export type MetricSourceType = MetricSource["type"];

export const MetricDefSchema = z.object({
  id: z.string().check(z.minLength(1)),
  label: LocalizedText,
  group: z.string(),
  kind: z.enum(["flow", "stock"]),
  defaultAggregation: Aggregation,
  unit: z.optional(LocalizedText),
  /** Where the numbers come from. Missing = mock (the built-in sample numbers). */
  source: z.optional(MetricSource),
});
export type MetricDefInput = z.infer<typeof MetricDefSchema>;

/** A product's metrics and the groups that hold them (a group can be empty). */
export const MetricCatalog = z.object({
  groups: z.array(z.string()),
  metrics: z.array(MetricDefSchema),
});
export type MetricCatalog = z.infer<typeof MetricCatalog>;

export const MetricCatalogMap = z.record(z.string(), MetricCatalog);

/** The sample numbers are used when a metric has no source. */
export const sourceTypeOf = (m: { source?: MetricSource }): MetricSourceType => m.source?.type ?? "mock";
