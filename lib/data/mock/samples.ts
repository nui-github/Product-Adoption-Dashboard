/**
 * The stand-ins for the real systems, used while no backend exists (docs/DATA-CONNECTIONS.md):
 *   mockWorkbook(productId)    - the Excel file a connection would open
 *   mockApiResponse(productId) - the JSON a REST connection would answer with
 *
 * Both are built from the product's built-in sample numbers, so a metric that adds two columns shows
 * exactly what adding those two metrics would. A workspace created in the app has no built-in numbers:
 * it gets a small generic file (Users, Usage) with seeded numbers. Same months, same values on every load.
 *
 * Only the mock uses this. Real data comes from the connections, read on the server.
 */
import { builtInProducts } from "@/lib/products/registry";
import { MOCK_DATA_END, generatedSeries, mockData } from "./data";

type Cell = string | number | null;

export interface Workbook {
  fileName: string;
  sheets: Array<{ name: string; /** First row = headers, then one row per month. */ rows: Cell[][] }>;
}

interface Column {
  header: string;
  /** Value of month `period` ("YYYY-MM"), null when there is none. */
  at(period: string): number | null;
}

interface SheetDef {
  name: string;
  columns: Column[];
}

const FIRST_YEAR = 2024;

/** Every month from January 2024 to the current month. */
const MONTHS: string[] = (() => {
  const endYear = Number(MOCK_DATA_END.slice(0, 4));
  const endMonth = Number(MOCK_DATA_END.slice(5, 7));
  const out: string[] = [];
  for (let y = FIRST_YEAR; y <= endYear; y++) {
    for (let m = 1; m <= (y === endYear ? endMonth : 12); m++) out.push(`${y}-${String(m).padStart(2, "0")}`);
  }
  return out;
})();

const fromSeries = (header: string, byYear: Record<string, number[]> | undefined): Column => ({
  header,
  at: (period) => byYear?.[period.slice(0, 4)]?.[Number(period.slice(5, 7)) - 1] ?? null,
});

/** The sheet that holds every column, so a metric can combine numbers from different groups. */
export const ALL_DATA_SHEET = "All data";

/** A built-in product: "All data" plus one sheet per metric group, one column per metric that has sample numbers (named in English). */
function builtInSheets(productId: string): SheetDef[] | null {
  const product = builtInProducts.find((p) => p.id === productId);
  if (!product || !mockData[productId]) return null;
  const sheets = new Map<string, Column[]>();
  for (const m of product.metrics) {
    if (m.source && m.source.type !== "mock") continue; // a metric that reads the file is not a column of it
    const byYear = mockData[productId]?.[m.id];
    if (!byYear) continue;
    sheets.set(m.group, [...(sheets.get(m.group) ?? []), fromSeries(m.label.en, byYear)]);
  }
  return [{ name: ALL_DATA_SHEET, columns: [...sheets.values()].flat() }, ...[...sheets].map(([name, columns]) => ({ name, columns }))];
}

/** Any other workspace: a small generic file, so there is something to pick columns from. */
function genericSheets(): SheetDef[] {
  const col = (header: string, kind: "flow" | "stock") => fromSeries(header, generatedSeries("sample-file", header, kind));
  const users = [col("Total users", "stock"), col("Active users", "stock"), col("New users", "flow")];
  const usage = [col("Transactions", "flow"), col("Sessions", "flow")];
  return [
    { name: ALL_DATA_SHEET, columns: [...users, ...usage] },
    { name: "Users", columns: users },
    { name: "Usage", columns: usage },
  ];
}

const sheetsOf = (productId: string): SheetDef[] => builtInSheets(productId) ?? genericSheets();

const workbooks = new Map<string, Workbook>();

/** The simulated Excel file of a product. */
export function mockWorkbook(productId: string): Workbook {
  const hit = workbooks.get(productId);
  if (hit) return hit;
  const book: Workbook = {
    fileName: "Adoption data.xlsx",
    sheets: sheetsOf(productId).map((s) => ({
      name: s.name,
      rows: [["Month", ...s.columns.map((c) => c.header)], ...MONTHS.map((p) => [p, ...s.columns.map((c) => c.at(p))])],
    })),
  };
  workbooks.set(productId, book);
  return book;
}

const snake = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "value";

const answers = new Map<string, unknown>();

/** The simulated answer of a REST connection: `{ status, data: { items: [ { month, <one field per number> } ] } }`. */
export function mockApiResponse(productId: string): unknown {
  const hit = answers.get(productId);
  if (hit) return hit;
  const columns = sheetsOf(productId)[0].columns; // "All data": every number once
  const used = new Set<string>(["month"]);
  const names = columns.map((c) => {
    let name = snake(c.header);
    for (let n = 2; used.has(name); n++) name = `${snake(c.header)}_${n}`;
    used.add(name);
    return name;
  });
  const items = MONTHS.map((period) => ({
    month: period,
    ...Object.fromEntries(columns.map((c, i) => [names[i], c.at(period)])),
  }));
  const answer = { status: "ok", data: { items } };
  answers.set(productId, answer);
  return answer;
}
