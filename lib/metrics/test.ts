/**
 * Tries a metric the way a person would check it: "can it reach the data, does it find my columns, and
 * what number does it make?". The answer is a short list of plain-language lines (✓ / ✗ / !) plus the months
 * it read, each with the numbers of the chosen columns and the result. No jargon: messages say "column",
 * "sheet", "month", not "path", "field mapping" or "payload".
 *
 * Pure apart from the mock series of a sample-number metric. The data it reads (`sample`) is whatever the
 * editor loaded from the connection (simulated in this build, lib/metrics/sample.ts) or the person pasted.
 */
import { readJson, readTable, sliceRange, type ReadRow, type Reading } from "@/lib/connections/execute";
import { dataAsOf } from "@/lib/data";
import type { Workbook } from "@/lib/data/mock/samples";
import { mockProvider } from "@/lib/data/mock/provider";
import type { MessageKey } from "@/lib/i18n/dictionaries";
import type { LocalizedText } from "@/lib/schema/dashboard";
import type { Combine, MetricSource } from "@/lib/schema/metric";
import { findLists } from "./inspect";
import { validateMetric } from "./validate";

/** A value in a message: text, a number, or something the screen formats for the language. */
export type Param = string | number | { period: string } | { number: number };

export interface TestLine {
  state: "ok" | "fail" | "warn";
  key: MessageKey;
  params?: Record<string, Param>;
  /** The line is fixed somewhere else: the Data source tab. */
  fix?: "connection";
}

export interface MetricTestReport {
  /** Nothing failed. Warnings don't count. */
  ok: boolean;
  lines: TestLine[];
  /** The chosen columns/fields, in order, as table headings. */
  parts: string[];
  combine: Combine | null;
  rows: ReadRow[];
}

export type TestSample = { kind: "table"; workbook: Workbook; origin: "connection" | "pasted" } | { kind: "json"; json: unknown; origin: "connection" | "pasted" };

export interface TestInput {
  productId: string;
  /** The metric as it is in the form now (not yet saved). */
  metric: { id: string; label: LocalizedText; source: MetricSource };
  /** The connection the metric reads is set up (always true for sample numbers). */
  connectionReady: boolean;
  sample: TestSample | null;
}

const ok = (key: MessageKey, params?: TestLine["params"]): TestLine => ({ state: "ok", key, params });
const fail = (key: MessageKey, params?: TestLine["params"], fix?: TestLine["fix"]): TestLine => ({ state: "fail", key, params, fix });
const warn = (key: MessageKey, params?: TestLine["params"]): TestLine => ({ state: "warn", key, params });

const list = (names: string[]) => (names.length ? names.slice(0, 12).join(", ") + (names.length > 12 ? ", …" : "") : "–");

function report(lines: TestLine[], parts: string[] = [], combine: Combine | null = null, rows: ReadRow[] = []): MetricTestReport {
  return { ok: !lines.some((l) => l.state === "fail"), lines, parts, combine, rows };
}

/** The lines that tell what was read: months, empty months, skipped rows, the latest number. */
function outcome(reading: Reading, noMonthKey: MessageKey): TestLine[] {
  const lines: TestLine[] = [];
  if (reading.rows.length === 0) return [fail(noMonthKey)];
  const first = reading.rows[0].period;
  const last = reading.rows[reading.rows.length - 1].period;
  lines.push(ok("metric.test.months", { n: reading.rows.length, from: { period: first }, to: { period: last } }));
  if (reading.skipped > 0) lines.push(warn("conn.test.skipped", { n: reading.skipped }));
  const empty = reading.rows.filter((r) => r.value === null).length;
  if (empty > 0) lines.push(warn("metric.test.empty", { n: empty }));
  const latest = [...reading.rows].reverse().find((r) => r.value !== null);
  if (latest) lines.push(ok("metric.test.latest", { month: { period: latest.period }, value: { number: latest.value as number } }));
  return lines;
}

export async function testMetric(input: TestInput): Promise<MetricTestReport> {
  const { metric, sample } = input;
  const source = metric.source;

  if (source.type === "mock") {
    const asOf = dataAsOf();
    const series = await mockProvider.getSeries({ productId: input.productId, metricId: metric.id, range: { from: `${Number(asOf.slice(0, 4)) - 1}-01-01`, to: asOf } });
    const rows = series.filter((p) => p.value !== null).map((p) => ({ period: p.period, parts: [p.value], value: p.value }));
    return report([ok("metric.test.mock"), ...outcome({ rows, skipped: 0, missing: [], available: [] }, "metric.test.norows")], [], null, rows);
  }

  const errors = validateMetric({ label: metric.label, source });
  const settings = Object.entries(errors).filter(([field]) => field !== "label").map(([, key]) => fail(key));
  if (settings.length > 0) return report(settings);

  const excel = source.type === "excel";
  if (!input.connectionReady) return report([fail(excel ? "metric.test.conn.excel.no" : "metric.test.conn.rest.no", undefined, "connection")]);
  const lines: TestLine[] = [ok("metric.test.settings.ok"), ok(excel ? "metric.test.conn.excel.ok" : "metric.test.conn.rest.ok")];
  const parts = excel ? source.valueColumns : source.valueFields;

  if (source.type === "excel") {
    if (!sample || sample.kind !== "table") return report([...lines, fail("metric.test.nodata")], parts, source.combine);
    lines.push(sample.origin === "pasted" ? ok("metric.test.sample.pasted") : ok("metric.test.file.ok", { name: sample.workbook.fileName }));
    const sheet = sample.workbook.sheets.find((s) => s.name.trim().toLowerCase() === source.sheet.trim().toLowerCase());
    if (!sheet) return report([...lines, fail("metric.test.sheet.no", { sheet: source.sheet, list: list(sample.workbook.sheets.map((s) => s.name)) })], parts, source.combine);
    lines.push(ok("metric.test.sheet.ok", { sheet: sheet.name }));
    const reading = readTable(sliceRange(sheet.rows, source.range), source);
    if (reading.missingPeriod) return report([...lines, fail("metric.test.month.noCol", { name: source.periodColumn, list: list(reading.available) })], parts, source.combine);
    if (reading.missing.length > 0) return report([...lines, fail("metric.test.value.noCol", { name: list(reading.missing), list: list(reading.available) })], parts, source.combine);
    return report([...lines, ...outcome(reading, "metric.test.norows")], parts, source.combine, reading.rows);
  }

  if (!sample || sample.kind !== "json") return report([...lines, fail("metric.test.nodata")], parts, source.combine);
  lines.push(ok(sample.origin === "pasted" ? "metric.test.sample.pasted" : "metric.test.sample.rest"));
  const reading = readJson(sample.json, source);
  if (reading.notList) {
    const lists = findLists(sample.json).map((l) => l.path || "–");
    return report([...lines, fail("metric.test.list.no", { path: source.dataPath || "–", list: list(lists) })], parts, source.combine);
  }
  lines.push(ok("metric.test.list.ok", { n: reading.rows.length + reading.skipped }));
  if (reading.missingPeriod) return report([...lines, fail("metric.test.month.noField", { name: source.periodField, list: list(reading.available) })], parts, source.combine);
  if (reading.missing.length > 0) return report([...lines, fail("metric.test.value.noField", { name: list(reading.missing), list: list(reading.available) })], parts, source.combine);
  return report([...lines, ...outcome(reading, "metric.test.norows")], parts, source.combine, reading.rows);
}
