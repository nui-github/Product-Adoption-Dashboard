/**
 * Looks at a sample answer (JSON) or a sample sheet and says what could be picked from it: which lists of rows
 * there are, which field/column is the month, which hold numbers. Pure; the Metrics editor shows the result as
 * choices so nobody has to type a field name.
 */
import { getPath, parseMonth, parseValue } from "@/lib/connections/execute";

export interface FoundField {
  name: string;
  /** Looks like a month ("2025-04", "Apr 2025", or a date column of real Excel dates). */
  month: boolean;
  /** Holds numbers (and is not the month). */
  numeric: boolean;
  /** First non-empty value, to help people recognise the field. */
  example: string;
}

export interface FoundList {
  /** Dot path to the list ("" = the answer itself). */
  path: string;
  rows: number;
  fields: FoundField[];
}

const MONTH_NAME = /month|date|period|เดือน|วันที่|งวด/i;
const SHARE = 0.7;

/** Describes one column from its values. `strictMonth`: a number only counts as a month when the name says so (Excel dates are numbers). */
function describeColumn(name: string, values: unknown[]): FoundField {
  const filled = values.filter((v) => v !== null && v !== undefined && String(v).trim() !== "");
  const share = (test: (v: unknown) => boolean) => (filled.length === 0 ? 0 : filled.filter(test).length / filled.length);
  const asMonth = share((v) => parseMonth(v) !== null && (typeof v === "string" || MONTH_NAME.test(name)));
  const isMonth = asMonth >= SHARE;
  const isNumber = !isMonth && share((v) => typeof parseValue(v) === "number") >= SHARE;
  return { name, month: isMonth, numeric: isNumber, example: filled.length ? String(filled[0]) : "" };
}

function describeRows(rows: Record<string, unknown>[]): FoundField[] {
  const sample = rows.slice(0, 30);
  const names = [...new Set(sample.flatMap((r) => Object.keys(r)))];
  return names
    .filter((n) => sample.some((r) => r[n] !== null && typeof r[n] !== "object"))
    .map((n) => describeColumn(n, sample.map((r) => r[n])));
}

const isObjectRow = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === "object" && !Array.isArray(v);

/** Every list of rows (objects) in a JSON answer, down to three levels, the most promising first. */
export function findLists(json: unknown): FoundList[] {
  const out: FoundList[] = [];
  const visit = (value: unknown, path: string, depth: number) => {
    if (Array.isArray(value)) {
      const rows = value.filter(isObjectRow);
      if (rows.length > 0) out.push({ path, rows: rows.length, fields: describeRows(rows) });
      return;
    }
    if (depth >= 3 || !isObjectRow(value)) return;
    for (const [key, child] of Object.entries(value)) visit(child, path ? `${path}.${key}` : key, depth + 1);
  };
  visit(json, "", 0);
  // A list that has a month field and numbers is the one people want.
  const score = (l: FoundList) => (l.fields.some((f) => f.month) ? 2 : 0) + (l.fields.some((f) => f.numeric) ? 1 : 0);
  return out.sort((a, b) => score(b) - score(a));
}

export function listAt(json: unknown, path: string): FoundList | null {
  const value = getPath(json, path);
  if (!Array.isArray(value)) return null;
  const rows = value.filter(isObjectRow);
  return rows.length > 0 ? { path, rows: rows.length, fields: describeRows(rows) } : null;
}

export interface FoundColumns {
  headers: string[];
  /** The column that looks like the month, if one does. */
  month: string | null;
  /** Headers that hold numbers. */
  numeric: string[];
}

/** First row = headers. */
export function inspectTable(cells: unknown[][]): FoundColumns {
  const header = (cells[0] ?? []).map((c) => String(c ?? "").trim());
  const body = cells.slice(1, 31);
  const found = header.map((h, i) => (h ? describeColumn(h, body.map((r) => r[i])) : null)).filter((f): f is FoundField => f !== null);
  return {
    headers: found.map((f) => f.name),
    month: found.find((f) => f.month)?.name ?? null,
    numeric: found.filter((f) => f.numeric).map((f) => f.name),
  };
}
