import type { MessageKey } from "@/lib/i18n/dictionaries";
import type { LocalizedText } from "@/lib/schema/dashboard";
import type { MetricSource } from "@/lib/schema/metric";

export type MetricErrorField = "label" | "sheet" | "periodColumn" | "valueColumns" | "range" | "periodField" | "valueFields";
export type MetricErrors = Partial<Record<MetricErrorField, MessageKey>>;

const RANGE = /^[A-Za-z]{1,3}\d{1,7}(:[A-Za-z]{1,3}\d{1,7})?$/;

/** What is missing before a metric can be saved. Empty = fine. A name in one language is enough. */
export function validateMetric(draft: { label: LocalizedText; source: MetricSource }): MetricErrors {
  const e: MetricErrors = {};
  if (!draft.label.th.trim() && !draft.label.en.trim()) e.label = "ws.metric.err.label";
  const s = draft.source;
  if (s.type === "mock") return e;

  const count = s.type === "excel" ? s.valueColumns.length : s.valueFields.length;
  const field: MetricErrorField = s.type === "excel" ? "valueColumns" : "valueFields";
  if (count === 0) e[field] = "metric.err.noValue";
  else if (s.combine === "percent" && count !== 2) e[field] = "metric.err.percent";
  else if (s.combine === "subtract" && count < 2) e[field] = "metric.err.subtract";

  if (s.type === "excel") {
    if (!s.sheet.trim()) e.sheet = "metric.err.sheet";
    if (!s.periodColumn.trim()) e.periodColumn = "metric.err.month";
    if (s.range.trim() && !RANGE.test(s.range.trim())) e.range = "conn.err.range";
  } else if (!s.periodField.trim()) {
    e.periodField = "metric.err.month";
  }
  return e;
}
