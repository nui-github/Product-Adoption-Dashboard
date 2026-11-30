"use client";

import { useMemo, useState } from "react";
import { CircleAlert, CircleCheck, Loader2, Minus, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { extractFromTable, extractSeries, parseTsv } from "@/lib/connections/execute";
import { testConnection, type TestResult } from "@/lib/connections/test-connection";
import type { SeriesPoint } from "@/lib/data/types";
import { formatNumber, formatPeriod } from "@/lib/format";
import { useI18n } from "@/lib/i18n/provider";
import type { Product } from "@/lib/products/registry";
import type { ProductConnection } from "@/lib/schema/connection";
import { Field, Section } from "./field";

type StepState = "ok" | "fail" | "idle";

function Step({ state, label }: { state: StepState; label: string }) {
  const Icon = state === "ok" ? CircleCheck : state === "fail" ? CircleAlert : Minus;
  const color = state === "ok" ? "text-chart-2" : state === "fail" ? "text-destructive" : "text-muted-foreground";
  return (
    <li className="flex items-center gap-2 text-sm">
      <Icon className={`size-4 ${color}`} />
      <span className={state === "idle" ? "text-muted-foreground" : undefined}>{label}</span>
    </li>
  );
}

function Code({ label, text }: { label: string; text: string }) {
  return (
    <div className="grid gap-1.5">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <pre className="max-h-72 overflow-auto rounded-lg border bg-muted/50 p-3 font-mono text-xs leading-relaxed">{text}</pre>
    </div>
  );
}

function SeriesTable({ points }: { points: SeriesPoint[] }) {
  const { t, locale } = useI18n();
  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="tabular w-full text-sm">
        <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
          <tr>
            <th className="px-3 py-1.5 font-medium">{t("conn.test.period")}</th>
            <th className="px-3 py-1.5 text-right font-medium">{t("conn.test.value")}</th>
          </tr>
        </thead>
        <tbody>
          {points.map((p) => (
            <tr key={p.period} className="border-t">
              <td className="px-3 py-1.5">{formatPeriod(p.period, locale, true)}</td>
              <td className="px-3 py-1.5 text-right">{formatNumber(p.value, "full", locale)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Paste what the API really returns; the SAVED mapping reads it right here in the browser.
 * This is the check that catches a wrong path or field name (the simulated sample cannot,
 * because it is generated from the mapping).
 */
function TryMapping({ connection }: { connection: ProductConnection }) {
  const { t } = useI18n();
  const [text, setText] = useState("");
  const mapping = connection.rest.mapping;

  const outcome = useMemo(() => {
    if (!text.trim()) return null;
    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch {
      return { kind: "json" as const };
    }
    const r = extractSeries(json, mapping);
    if (r.error === "notList") return { kind: "path" as const };
    if (r.points.length === 0) return { kind: "none" as const, skipped: r.skipped };
    return { kind: "ok" as const, points: r.points, skipped: r.skipped };
  }, [text, mapping]);

  return (
    <div className="grid gap-2 border-t pt-4">
      <p className="text-sm font-semibold">{t("conn.try.title")}</p>
      <p className="text-xs text-muted-foreground">{t("conn.try.hint")}</p>
      <Textarea
        aria-label={t("conn.try.title")}
        rows={6}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={t("conn.try.placeholder")}
        spellCheck={false}
        className="font-mono text-xs"
      />
      {outcome?.kind === "json" && (
        <p role="alert" className="text-sm text-destructive">
          {t("conn.err.json")}
        </p>
      )}
      {outcome?.kind === "path" && (
        <p role="alert" className="text-sm text-destructive">
          {t("conn.test.mapWrong")}
        </p>
      )}
      {outcome?.kind === "none" && (
        <p role="alert" className="text-sm text-destructive">
          {t("conn.try.none")}
        </p>
      )}
      {outcome?.kind === "ok" && (
        <div className="grid gap-2" aria-live="polite">
          <p className="flex items-center gap-2 text-sm">
            <CircleCheck className="size-4 text-chart-2" /> {t("conn.try.read", { n: outcome.points.length })}
          </p>
          {outcome.skipped > 0 && <p className="text-xs text-muted-foreground">{t("conn.test.skipped", { n: outcome.skipped })}</p>}
          <SeriesTable points={outcome.points} />
        </div>
      )}
    </div>
  );
}

/**
 * Copy cells from Excel (header row + some rows) and paste: the SAVED column mapping reads them
 * right here in the browser. Catches a wrong header name or an unreadable month format.
 */
function TryExcel({ connection, metricId }: { connection: ProductConnection; metricId: string }) {
  const { t } = useI18n();
  const [text, setText] = useState("");
  const x = connection.excel;
  const valueHeader = (x.metricColumns[metricId] ?? "").trim();

  const outcome = useMemo(() => {
    if (!text.trim()) return null;
    if (!valueHeader) return { kind: "noMetric" as const };
    const r = extractFromTable(parseTsv(text), x.periodColumn, valueHeader);
    if (r.missing) return { kind: "missing" as const, name: r.missing === "period" ? x.periodColumn : valueHeader };
    if (r.points.length === 0) return { kind: "none" as const };
    return { kind: "ok" as const, points: r.points, skipped: r.skipped };
  }, [text, x.periodColumn, valueHeader]);

  return (
    <div className="grid gap-2 border-t pt-4">
      <p className="text-sm font-semibold">{t("conn.excel.paste.title")}</p>
      <p className="text-xs text-muted-foreground">{t("conn.excel.paste.hint")}</p>
      <Textarea
        aria-label={t("conn.excel.paste.title")}
        rows={6}
        value={text}
        onChange={(e) => setText(e.target.value)}
        spellCheck={false}
        className="font-mono text-xs"
      />
      {outcome?.kind === "noMetric" && (
        <p role="alert" className="text-sm text-destructive">
          {t("conn.excel.paste.noMetric")}
        </p>
      )}
      {outcome?.kind === "missing" && (
        <p role="alert" className="text-sm text-destructive">
          {t("conn.excel.paste.noColumn", { name: outcome.name })}
        </p>
      )}
      {outcome?.kind === "none" && (
        <p role="alert" className="text-sm text-destructive">
          {t("conn.try.none")}
        </p>
      )}
      {outcome?.kind === "ok" && (
        <div className="grid gap-2" aria-live="polite">
          <p className="flex items-center gap-2 text-sm">
            <CircleCheck className="size-4 text-chart-2" /> {t("conn.try.read", { n: outcome.points.length })}
          </p>
          {outcome.skipped > 0 && <p className="text-xs text-muted-foreground">{t("conn.test.skipped", { n: outcome.skipped })}</p>}
          <SeriesTable points={outcome.points} />
        </div>
      )}
    </div>
  );
}

/**
 * Simulated test (lib/connections/test-connection.ts): checks the settings, shows the request a
 * real call would send and the sample answer the source should return. It also lets the user try the
 * mapping on a real pasted answer (REST: JSON, Excel: cells copied from the workbook).
 */
export function TestPanel({
  product,
  connection,
  onAttempt,
}: {
  product: Product;
  connection: ProductConnection;
  /** Called when a test starts, so the form can start showing field errors. */
  onAttempt(): void;
}) {
  const { t, l } = useI18n();
  const [metricId, setMetricId] = useState(product.metrics.find((m) => m.kind === "flow")?.id ?? product.metrics[0].id);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<TestResult | null>(null);
  const [crash, setCrash] = useState<string | null>(null);

  const metricItems = product.metrics.map((m) => ({ value: m.id, label: l(m.label) }));
  const isMock = connection.active === "mock";
  const isRest = connection.active === "rest";
  const isExcel = connection.active === "excel";

  const run = async () => {
    onAttempt();
    setRunning(true);
    setCrash(null);
    try {
      setResult(await testConnection({ product, connection, metricId, }));
    } catch (err) {
      // e.g. a URL or JSON template that only fails once its placeholders are filled
      setResult(null);
      setCrash(err instanceof Error ? err.message : String(err));
    } finally {
      setRunning(false);
    }
  };

  const steps: Array<[StepState, string]> = [
    [result ? (result.validate.ok ? "ok" : "fail") : "idle", t("conn.test.step.validate")],
    ...(isExcel
      ? ([
          [result?.excel?.signedIn ? "ok" : "idle", t("conn.test.step.signin")],
          [result?.excel?.fileAccess ? "ok" : "idle", t("conn.test.step.access")],
        ] as Array<[StepState, string]>)
      : []),
    [result?.request ? "ok" : "idle", t("conn.test.step.request")],
    [result?.response ? "ok" : "idle", t("conn.test.step.response")],
  ];

  return (
    <Section title={t("conn.test")}>
      <p className="-mt-2 text-xs text-muted-foreground">{t("conn.test.note")}</p>

      {isMock ? (
        <p className="text-sm text-muted-foreground">{t("conn.test.mockOk")}</p>
      ) : (
        <>
          <div className="flex flex-wrap items-end gap-3">
            <Field label={t("conn.test.metric")} className="min-w-64">
              <Select items={metricItems} value={metricId} onValueChange={(v) => v && setMetricId(v as string)}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent alignItemWithTrigger={false} className="max-h-72">
                  {metricItems.map((m) => (
                    <SelectItem key={m.value} value={m.value}>
                      {m.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Button onClick={run} disabled={running}>
              {running ? <Loader2 className="animate-spin" /> : <Play />} {running ? t("conn.testing") : t("conn.test")}
            </Button>
          </div>

          <ul className="grid gap-1.5" aria-live="polite">
            {steps.map(([state, label]) => (
              <Step key={label} state={state} label={label} />
            ))}
          </ul>

          {crash && (
            <p role="alert" className="text-sm text-destructive">
              {crash}
            </p>
          )}
          {result && !result.validate.ok && <p className="text-sm text-destructive">{t("conn.test.fix")}</p>}

          {result?.request && <Code label={t("conn.test.request")} text={result.request} />}
          {result?.response && <Code label={t("conn.test.response")} text={result.response} />}

          {isRest && <TryMapping connection={connection} />}
          {isExcel && <TryExcel connection={connection} metricId={metricId} />}
        </>
      )}
    </Section>
  );
}
