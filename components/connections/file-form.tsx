"use client";

import { useRef } from "react";
import { FileSpreadsheet, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { readCsvShape } from "@/lib/connections/csv";
import type { ConnectionErrors } from "@/lib/connections/validate";
import { useI18n } from "@/lib/i18n/provider";
import type { Product } from "@/lib/products/registry";
import type { FileConfig } from "@/lib/schema/connection";
import { Field, Section } from "./field";

export function FileForm({
  value,
  onChange,
  errors,
  product,
}: {
  value: FileConfig;
  onChange(next: FileConfig): void;
  errors: ConnectionErrors;
  product: Product;
}) {
  const { t, l } = useI18n();
  const input = useRef<HTMLInputElement>(null);
  const patch = (p: Partial<FileConfig>) => onChange({ ...value, ...p });

  /** Reads only the header row, in the browser. The file is not kept or sent anywhere in this build. */
  const readFile = async (file: File) => {
    try {
      const { columns, rowCount } = readCsvShape(await file.text());
      if (columns.length === 0) throw new Error("empty");
      const guess = columns.find((c) => /month|period|date|เดือน/i.test(c)) ?? columns[0];
      patch({
        fileName: file.name,
        columns,
        rowCount,
        periodColumn: columns.includes(value.periodColumn) ? value.periodColumn : guess,
      });
    } catch {
      toast.error(t("conn.err.readFile"));
    }
  };

  const listId = "csv-columns";

  return (
    <div className="grid gap-4">
      <Section title={t("conn.section.request")}>
        <Field label={t("conn.file.kind")}>
          <ToggleGroup
            variant="outline"
            spacing={0}
            value={[value.kind]}
            onValueChange={(v) => v[0] && patch({ kind: v[0] as FileConfig["kind"] })}
          >
            <ToggleGroupItem value="upload" className="gap-1.5 px-3">
              <Upload /> {t("conn.file.upload")}
            </ToggleGroupItem>
            <ToggleGroupItem value="sheets" className="gap-1.5 px-3">
              <FileSpreadsheet /> {t("conn.file.sheets")}
            </ToggleGroupItem>
          </ToggleGroup>
        </Field>

        {value.kind === "upload" ? (
          <Field label={t("conn.file.upload")} hint={t("conn.file.local")} error={errors["file.fileName"]}>
            <div className="flex flex-wrap items-center gap-3">
              <input
                ref={input}
                type="file"
                accept=".csv,text/csv"
                className="sr-only"
                aria-label={t("conn.file.choose")}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void readFile(f);
                  e.target.value = "";
                }}
              />
              <Button variant="outline" size="sm" onClick={() => input.current?.click()}>
                <Upload /> {value.fileName ? t("conn.file.change") : t("conn.file.choose")}
              </Button>
              {value.fileName && (
                <span className="text-sm text-muted-foreground">
                  {t("conn.file.summary", { name: value.fileName, rows: value.rowCount, cols: value.columns.length })}
                </span>
              )}
            </div>
          </Field>
        ) : (
          <Field label={t("conn.file.sheetUrl")} htmlFor="sheet-url" hint={t("conn.file.sheetHint")} error={errors["file.sheetUrl"]}>
            <Input
              id="sheet-url"
              value={value.sheetUrl}
              placeholder="https://docs.google.com/spreadsheets/d/e/…/pub?output=csv"
              onChange={(e) => patch({ sheetUrl: e.target.value.trim() })}
              aria-invalid={Boolean(errors["file.sheetUrl"])}
              spellCheck={false}
              className="font-mono text-xs"
            />
          </Field>
        )}
      </Section>

      <Section title={t("conn.section.mapping")}>
        <datalist id={listId}>
          {value.columns.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
        <Field label={t("conn.file.period")} htmlFor="csv-period" hint={t("conn.map.periodHint")} error={errors["file.periodColumn"]}>
          <Input
            id="csv-period"
            list={listId}
            value={value.periodColumn}
            onChange={(e) => patch({ periodColumn: e.target.value.trim() })}
            aria-invalid={Boolean(errors["file.periodColumn"])}
            className="font-mono sm:max-w-72"
          />
        </Field>
        <div className="grid gap-2">
          <p className="text-sm leading-none font-medium">{t("conn.file.metricCols")}</p>
          <div className="grid max-h-72 gap-1.5 overflow-y-auto rounded-lg border p-2">
            {product.metrics.map((m) => (
              <div key={m.id} className="grid grid-cols-2 items-center gap-2 px-1">
                <span className="truncate text-sm" title={m.id}>
                  {l(m.label)}
                </span>
                <Input
                  aria-label={`${l(m.label)}: ${t("conn.file.metricCols")}`}
                  list={listId}
                  value={value.metricColumns[m.id] ?? ""}
                  onChange={(e) => patch({ metricColumns: { ...value.metricColumns, [m.id]: e.target.value.trim() } })}
                  className="h-7 font-mono text-xs"
                />
              </div>
            ))}
          </div>
          {errors["file.metricColumns"] && (
            <p role="alert" className="text-xs text-destructive">
              {t(errors["file.metricColumns"])}
            </p>
          )}
        </div>
      </Section>
    </div>
  );
}
