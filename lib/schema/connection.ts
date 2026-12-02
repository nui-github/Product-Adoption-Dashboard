/**
 * Connections of a product: HOW we reach the systems its numbers live in. Connecting only: which
 * columns/fields make a number is part of each metric (lib/schema/metric.ts, Metrics tab).
 * One ProductConnection per product; a product can have both a REST and an Excel connection, and each
 * metric says which one it reads.
 *
 * Connections: rest (we call an API) · excel (a workbook on OneDrive/SharePoint, read with the
 * signed-in Microsoft account). Metrics that use the built-in sample numbers need no connection.
 *
 * NO SECRET OR TOKEN IS STORED HERE.
 *  - REST auth holds only `secretRef`: the NAME of a server environment variable.
 *  - Excel holds only who signed in (name, email, organisation) and which permissions were granted.
 *    The Microsoft access/refresh tokens live on the server, never in this object or the browser.
 * See docs/DATA-CONNECTIONS.md.
 */
import * as z from "zod/mini";

export const CONNECTION_TYPES = ["rest", "excel"] as const;
export const ConnectionType = z.enum(CONNECTION_TYPES);
export type ConnectionType = z.infer<typeof ConnectionType>;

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

export const RestConfig = z.object({
  url: z.string(),
  method: z.enum(["GET", "POST"]),
  query: z.array(KeyValue),
  headers: z.array(KeyValue),
  /** POST body template (JSON text). */
  body: z.string(),
  auth: Auth,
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
});
export type ExcelConfig = z.infer<typeof ExcelConfig>;

export const ProductConnection = z.object({
  productId: z.string(),
  rest: RestConfig,
  excel: ExcelConfig,
  updatedAt: z.string(),
});
export type ProductConnection = z.infer<typeof ProductConnection>;
