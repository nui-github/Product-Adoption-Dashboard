"use client";

import { useMemo } from "react";
import { Field } from "@/components/connections/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FieldRow } from "@/components/widgets/settings/field-row";
import { sliceRange } from "@/lib/connections/execute";
import type { Workbook } from "@/lib/data/mock/samples";
import { useI18n } from "@/lib/i18n/provider";
import { inspectTable } from "@/lib/metrics/inspect";
import type { MetricErrors } from "@/lib/metrics/validate";
import type { ExcelSource } from "@/lib/schema/metric";
import { FormulaPicker } from "./formula-picker";
import { SourceStatus } from "./source-status";

const unique = (names: string[]) => [...new Set(names.filter(Boolean))];

/**
 * Excel Online metric: pick the sheet, the month column and the columns that make the number, from the file the
 * connection opened. Everything is a choice from the file's own names; nothing to type.
 */
export function ExcelSourceForm({
  productId,
  value,
  onChange,
  workbook,
  loading,
  ready,
  errors,
}: {
  productId: string;
  value: ExcelSource;
  onChange(next: ExcelSource): void;
  workbook: Workbook | null;
  loading: boolean;
  ready: boolean;
  errors: MetricErrors;
}) {
  const { t } = useI18n();
  const sheet = workbook?.sheets.find((s) => s.name.trim().toLowerCase() === value.sheet.trim().toLowerCase());
  const found = useMemo(() => inspectTable(sheet ? sliceRange(sheet.rows, value.range) : []), [sheet, value.range]);

  const sheetItems = unique([...(workbook?.sheets.map((s) => s.name) ?? []), value.sheet]).map((n) => ({ value: n, label: n }));
  const monthItems = unique([...found.headers, value.periodColumn]).map((n) => ({ value: n, label: n }));
  const numeric = found.numeric.filter((h) => h.toLowerCase() !== value.periodColumn.trim().toLowerCase());
  // A column that holds numbers is the usual choice; fall back to every column when the sheet has none we can tell apart.
  const options = numeric.length > 0 ? numeric : found.headers.filter((h) => h !== value.periodColumn);

  const pickSheet = (name: string) => {
    const next = workbook?.sheets.find((s) => s.name === name);
    const cols = inspectTable(next ? sliceRange(next.rows, value.range) : []);
    onChange({
      ...value,
      sheet: name,
      periodColumn: cols.month ?? "",
      valueColumns: value.valueColumns.filter((c) => cols.headers.includes(c)),
    });
  };

  return (
    <div className="grid gap-4">
      <SourceStatus
        productId={productId}
        ready={ready}
        loading={loading}
        doneText={workbook ? t("metric.excel.opened", { name: workbook.fileName, n: workbook.sheets.length }) : null}
        notReadyText={t("metric.excel.notReady")}
      />

      <FieldRow min={13}>
        <Field label={t("metric.excel.sheet")} htmlFor="mx-sheet" error={errors.sheet}>
          <Select items={sheetItems} value={value.sheet || null} onValueChange={(v) => v && pickSheet(v as string)}>
            <SelectTrigger id="mx-sheet" className="w-full min-w-0" aria-invalid={Boolean(errors.sheet)}>
              <SelectValue placeholder={t("metric.choose")} />
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false} className="max-h-72">
              {sheetItems.map((s) => (
                <SelectItem key={s.value} value={s.value}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label={t("metric.excel.month")} htmlFor="mx-month" hint={t("metric.excel.monthHint")} error={errors.periodColumn}>
          <Select items={monthItems} value={value.periodColumn || null} onValueChange={(v) => v && onChange({ ...value, periodColumn: v as string })}>
            <SelectTrigger id="mx-month" className="w-full min-w-0" aria-invalid={Boolean(errors.periodColumn)}>
              <SelectValue placeholder={t("metric.choose")} />
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false} className="max-h-72">
              {monthItems.map((s) => (
                <SelectItem key={s.value} value={s.value}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </FieldRow>

      <FormulaPicker
        noun="column"
        options={options}
        selected={value.valueColumns}
        onSelected={(valueColumns) => onChange({ ...value, valueColumns })}
        combine={value.combine}
        onCombine={(combine) => onChange({ ...value, combine })}
        error={errors.valueColumns}
        emptyHint={ready ? t("metric.excel.pickSheet") : t("metric.excel.notReady")}
      />

      <details className="rounded-lg border p-3">
        <summary className="cursor-pointer text-sm font-medium">{t("metric.advanced")}</summary>
        <div className="mt-3">
          <Field label={t("metric.excel.range")} htmlFor="mx-range" hint={t("metric.excel.rangeHint")} error={errors.range}>
            <Input
              id="mx-range"
              value={value.range}
              placeholder="A1:N40"
              onChange={(e) => onChange({ ...value, range: e.target.value.trim() })}
              aria-invalid={Boolean(errors.range)}
              spellCheck={false}
              className="min-w-0 font-mono sm:max-w-48"
            />
          </Field>
        </div>
      </details>
    </div>
  );
}
