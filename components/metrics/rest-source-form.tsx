"use client";

import { useMemo } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import { Field } from "@/components/connections/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { FieldRow } from "@/components/widgets/settings/field-row";
import { useI18n } from "@/lib/i18n/provider";
import { findLists, listAt } from "@/lib/metrics/inspect";
import type { MetricErrors } from "@/lib/metrics/validate";
import type { RestSource } from "@/lib/schema/metric";
import { FormulaPicker } from "./formula-picker";
import { SourceStatus } from "./source-status";

const unique = (names: string[]) => [...new Set(names.filter(Boolean))];

/**
 * API metric: pick where the rows are, which field is the month and which fields make the number, from a sample
 * answer (fetched from the connection, or pasted by the person). The JSON is behind a "paste your own" fold; the
 * choices are plain names.
 */
export function RestSourceForm({
  productId,
  value,
  onChange,
  answer,
  answerText,
  onAnswerText,
  answerProblem,
  loading,
  ready,
  onFetch,
  needsKey,
  errors,
}: {
  productId: string;
  value: RestSource;
  onChange(next: RestSource): void;
  /** The sample answer, parsed. null = none yet. */
  answer: unknown | null;
  answerText: string;
  onAnswerText(text: string): void;
  /** The pasted text is not valid JSON. */
  answerProblem: boolean;
  loading: boolean;
  ready: boolean;
  onFetch(): void;
  /** The connection's request contains {metric}: this metric needs its name in the source system. */
  needsKey: boolean;
  errors: MetricErrors;
}) {
  const { t } = useI18n();
  const lists = useMemo(() => (answer === null ? [] : findLists(answer)), [answer]);
  const current = useMemo(() => (answer === null ? null : listAt(answer, value.dataPath)), [answer, value.dataPath]);

  const listItems = unique([...lists.map((l) => l.path), value.dataPath]).map((path) => {
    const rows = lists.find((l) => l.path === path)?.rows;
    return { value: path, label: `${path || t("metric.rest.wholeAnswer")}${rows ? ` · ${t("metric.rest.rows", { n: rows })}` : ""}` };
  });
  const fields = current?.fields ?? [];
  const monthItems = unique([...fields.filter((f) => f.month).map((f) => f.name), ...fields.map((f) => f.name), value.periodField]).map((n) => ({ value: n, label: n }));
  const numeric = fields.filter((f) => f.numeric && f.name !== value.periodField).map((f) => f.name);

  const pickList = (path: string) => {
    const next = listAt(answer, path);
    onChange({
      ...value,
      dataPath: path,
      periodField: next?.fields.find((f) => f.month)?.name ?? "",
      valueFields: value.valueFields.filter((f) => next?.fields.some((x) => x.name === f)),
    });
  };

  return (
    <div className="grid gap-4">
      <SourceStatus
        productId={productId}
        ready={ready}
        loading={loading}
        doneText={answer !== null ? t("metric.rest.got") : t("metric.rest.readyToFetch")}
        notReadyText={t("metric.rest.notReady")}
      />

      <div className="flex flex-wrap items-center gap-3">
        <Button variant="outline" onClick={onFetch} disabled={!ready || loading}>
          {loading ? <Loader2 className="animate-spin" /> : <RefreshCw />} {t("metric.rest.fetch")}
        </Button>
        <p className="min-w-0 flex-1 text-xs text-muted-foreground">{t("metric.rest.fetchHint")}</p>
      </div>

      <details className="rounded-lg border p-3" open={answerProblem || undefined}>
        <summary className="cursor-pointer text-sm font-medium">{t("metric.rest.paste")}</summary>
        <div className="mt-3 grid gap-2">
          <p className="text-xs text-muted-foreground">{t("metric.rest.pasteHint")}</p>
          <Textarea
            aria-label={t("metric.rest.paste")}
            rows={6}
            value={answerText}
            onChange={(e) => onAnswerText(e.target.value)}
            placeholder={t("conn.try.placeholder")}
            spellCheck={false}
            aria-invalid={answerProblem}
            className="min-w-0 font-mono text-xs"
          />
          {answerProblem && (
            <p role="alert" className="text-xs text-destructive">
              {t("conn.err.json")}
            </p>
          )}
        </div>
      </details>

      {answer !== null && lists.length === 0 && (
        <p role="alert" className="rounded-lg border border-dashed p-3 text-sm text-destructive">
          {t("metric.rest.noList")}
        </p>
      )}

      {(lists.length > 0 || value.periodField || value.valueFields.length > 0) && (
        <>
          <FieldRow min={13}>
            <Field label={t("metric.rest.list")} htmlFor="mr-list" hint={t("metric.rest.listHint")}>
              <Select items={listItems} value={listItems.some((i) => i.value === value.dataPath) ? value.dataPath : null} onValueChange={(v) => v !== null && pickList(v as string)}>
                <SelectTrigger id="mr-list" className="w-full min-w-0">
                  <SelectValue placeholder={t("metric.choose")} />
                </SelectTrigger>
                <SelectContent alignItemWithTrigger={false} className="max-h-72">
                  {listItems.map((i) => (
                    <SelectItem key={i.value} value={i.value}>
                      {i.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label={t("metric.rest.month")} htmlFor="mr-month" hint={t("metric.rest.monthHint")} error={errors.periodField}>
              <Select items={monthItems} value={value.periodField || null} onValueChange={(v) => v && onChange({ ...value, periodField: v as string })}>
                <SelectTrigger id="mr-month" className="w-full min-w-0" aria-invalid={Boolean(errors.periodField)}>
                  <SelectValue placeholder={t("metric.choose")} />
                </SelectTrigger>
                <SelectContent alignItemWithTrigger={false} className="max-h-72">
                  {monthItems.map((i) => (
                    <SelectItem key={i.value} value={i.value}>
                      {i.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </FieldRow>

          <FormulaPicker
            noun="field"
            options={numeric}
            selected={value.valueFields}
            onSelected={(valueFields) => onChange({ ...value, valueFields })}
            combine={value.combine}
            onCombine={(combine) => onChange({ ...value, combine })}
            error={errors.valueFields}
            emptyHint={t("metric.rest.pickList")}
          />
        </>
      )}

      {answer === null && lists.length === 0 && !value.periodField && value.valueFields.length === 0 && (
        <p className="rounded-lg border border-dashed p-3 text-sm text-muted-foreground">{t("metric.rest.firstFetch")}</p>
      )}

      {needsKey && (
        <Field label={t("metric.rest.key")} htmlFor="mr-key" hint={t("metric.rest.keyHint")}>
          <Input
            id="mr-key"
            value={value.metricKey}
            onChange={(e) => onChange({ ...value, metricKey: e.target.value.trim() })}
            spellCheck={false}
            className="min-w-0 font-mono sm:max-w-72"
          />
        </Field>
      )}
    </div>
  );
}
