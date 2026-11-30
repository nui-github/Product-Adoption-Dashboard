/**
 * Data-source settings of a product: HOW its numbers reach the dashboards.
 * One ProductConnection per product; every dashboard of that product uses it.
 *
 * Sources: mock (built in) · rest (we call an API) · excel (a workbook on OneDrive/SharePoint,
 * read with the signed-in Microsoft account).
 *
 * NO SECRET OR TOKEN IS STORED HERE.
 *  - REST auth holds only `secretRef`: the NAME of a server environment variable.
 *  - Excel holds only who signed in (name, email, organisation) and which permissions were granted.
 *    The Microsoft access/refresh tokens live on the server, never in this object or the browser.
 * See docs/DATA-CONNECTIONS.md.
 */
import * as z from "zod/mini";

export const SOURCE_TYPES = ["mock", "rest", "excel"] as const;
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

/** Who connected the workbook. Display only: the tokens stay on the server. */
export const MicrosoftAccount = z.object({
  name: z.string(),
  email: z.string(),
  /** Organisation (tenant) the account belongs to, e.g. "contoso.com". */
  tenant: z.string(),
  /** Delegated permissions the user agreed to, e.g. ["Files.Read", "User.Read", "offline_access"]. */
  scopes: z.array(z.string()),
  /** ISO time of consent. */
  connectedAt: z.string(),
});
export type MicrosoftAccount = z.infer<typeof MicrosoftAccount>;

export const ExcelConfig = z.object({
  /** null = nobody has signed in yet. */
  account: z.nullable(MicrosoftAccount),
  /** Link of the workbook on OneDrive / SharePoint (Excel Online: Share, Copy link). */
  fileUrl: z.string(),
  /** Name read from the file once it is found. */
  fileName: z.string(),
  sheet: z.string(),
  /** A1 address such as "A1:N40". Empty = the whole used range. */
  range: z.string(),
  /** Header cell text of the column with the month. */
  periodColumn: z.string(),
  /** Our metric id -> header cell text of the column that holds it. */
  metricColumns: z.record(z.string(), z.string()),
  /** Header cells found in the sheet (to suggest names). */
  columns: z.array(z.string()),
});
export type ExcelConfig = z.infer<typeof ExcelConfig>;

export const ProductConnection = z.object({
  productId: z.string(),
  /** Which source the product uses. The other configs are kept so switching back loses nothing. */
  active: SourceType,
  rest: RestConfig,
  excel: ExcelConfig,
  updatedAt: z.string(),
});
export type ProductConnection = z.infer<typeof ProductConnection>;
