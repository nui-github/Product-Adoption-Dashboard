/**
 * Data-source settings of a product: HOW its numbers reach the dashboards.
 * One ProductConnection per product; every dashboard of that product uses it.
 *
 * SECRETS ARE NEVER STORED HERE. Auth fields hold only the NAME of a server-side
 * environment variable (`secretRef`, e.g. "ETAX_API_KEY"). The value lives in the
 * backend / Vercel environment and is read on the server when a call is made.
 * See docs/DATA-CONNECTIONS.md.
 */
import * as z from "zod/mini";

export const SOURCE_TYPES = ["mock", "rest", "graphql", "file", "webhook"] as const;
export const SourceType = z.enum(SOURCE_TYPES);
export type SourceType = z.infer<typeof SourceType>;

export const KeyValue = z.object({ key: z.string(), value: z.string() });
export type KeyValue = z.infer<typeof KeyValue>;

export const AUTH_TYPES = ["none", "apiKey", "bearer", "basic"] as const;
export const Auth = z.object({
  type: z.enum(AUTH_TYPES),
  /** apiKey: the header that carries the key, e.g. "X-API-Key". */
  headerName: z.string(),
  /** basic: the user name (not secret). The password is the secret. */
  username: z.string(),
  /** NAME of the server-side environment variable that holds the secret. Never the secret itself. */
  secretRef: z.string(),
});
export type Auth = z.infer<typeof Auth>;

/** Where, in a JSON answer, the monthly numbers are. */
export const Mapping = z.object({
  /** Dot path to the list of rows, e.g. "data.points". Empty = the answer itself is the list. */
  dataPath: z.string(),
  /** Field of each row with the month: "2025-04" or "2025-04-30" (first 7 characters are used). */
  periodField: z.string(),
  /** Field of each row with the number. */
  valueField: z.string(),
  /** Our metric id -> the metric's name in the source system (used for the {metric} placeholder). */
  metricKeys: z.record(z.string(), z.string()),
});
export type Mapping = z.infer<typeof Mapping>;

export const RestConfig = z.object({
  url: z.string(),
  method: z.enum(["GET", "POST"]),
  query: z.array(KeyValue),
  headers: z.array(KeyValue),
  /** POST body template (JSON text). */
  body: z.string(),
  auth: Auth,
  mapping: Mapping,
});
export type RestConfig = z.infer<typeof RestConfig>;

export const GraphqlConfig = z.object({
  url: z.string(),
  query: z.string(),
  /** JSON text; placeholders allowed. */
  variables: z.string(),
  headers: z.array(KeyValue),
  auth: Auth,
  mapping: Mapping,
});
export type GraphqlConfig = z.infer<typeof GraphqlConfig>;

export const FileConfig = z.object({
  kind: z.enum(["upload", "sheets"]),
  /** upload: name of the chosen CSV (the file itself is not kept in this build). */
  fileName: z.string(),
  /** sheets: link of a sheet published to the web as CSV. */
  sheetUrl: z.string(),
  /** Column names found in the CSV header. */
  columns: z.array(z.string()),
  rowCount: z.number(),
  periodColumn: z.string(),
  /** Our metric id -> the column that holds it. */
  metricColumns: z.record(z.string(), z.string()),
});
export type FileConfig = z.infer<typeof FileConfig>;

export const WebhookConfig = z.object({
  /** Header that carries the HMAC signature of the body. */
  signatureHeader: z.string(),
  /** NAME of the environment variable that holds the signing secret. */
  secretRef: z.string(),
});
export type WebhookConfig = z.infer<typeof WebhookConfig>;

export const ProductConnection = z.object({
  productId: z.string(),
  /** Which source the product uses. The other configs are kept so switching back loses nothing. */
  active: SourceType,
  rest: RestConfig,
  graphql: GraphqlConfig,
  file: FileConfig,
  webhook: WebhookConfig,
  updatedAt: z.string(),
});
export type ProductConnection = z.infer<typeof ProductConnection>;
