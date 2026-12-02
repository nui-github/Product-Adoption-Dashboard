"use client";

import { useState } from "react";
import Link from "next/link";
import { CircleAlert, CircleCheck, Loader2, Play, TriangleAlert } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { formatNumber, formatPeriod } from "@/lib/format";
import { useI18n } from "@/lib/i18n/provider";
import type { MetricTestReport, TestLine } from "@/lib/metrics/test";
import { cn } from "@/lib/utils";

const SHOWN = 6;

/**
 * "Try this metric": a run button, then plain-language lines (✓ found, ✗ what is wrong and how to fix it) and the
 * months it read: each chosen column's number and the result. Written for the person who sets up the metric,
 * not for a developer. In this build the numbers come from the sample file/answer, and it says so.
 */
export function MetricTest({
  productId,
  report,
  running,
  stale,
  onRun,
}: {
  productId: string;
  report: MetricTestReport | null;
  running: boolean;
  /** The form changed after this report. */
  stale: boolean;
  onRun(): void;
}) {
  const { t, locale } = useI18n();
  const [all, setAll] = useState(false);

  const say = (line: TestLine) => {
    const vars: Record<string, string | number> = {};
    for (const [k, v] of Object.entries(line.params ?? {})) {
      vars[k] = typeof v === "object" ? ("period" in v ? formatPeriod(v.period, locale, true) : formatNumber(v.number, "full", locale)) : v;
    }
    return t(line.key, vars);
  };

  const rows = report ? [...report.rows].reverse() : [];
  const visible = all ? rows : rows.slice(0, SHOWN);
  const parts = report?.parts ?? [];

  return (
    <section className="grid gap-3 rounded-xl border bg-card p-4" aria-labelledby="mt-title">
      <div className="flex flex-wrap items-center gap-3">
        <h3 id="mt-title" className="mr-auto text-sm font-semibold">
          {t("metric.test.title")}
        </h3>
        <Button onClick={onRun} disabled={running}>
          {running ? <Loader2 className="animate-spin" /> : <Play />} {running ? t("conn.testing") : t("metric.test.run")}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">{t("metric.test.note")}</p>

      {report && (
        <div className={cn("grid gap-3", stale && "opacity-60")} aria-live="polite">
          {stale && <p className="text-xs font-medium text-muted-foreground">{t("metric.test.stale")}</p>}
          <ul className="grid gap-2">
            {report.lines.map((line, i) => {
              const Icon = line.state === "ok" ? CircleCheck : line.state === "fail" ? CircleAlert : TriangleAlert;
              const color = line.state === "ok" ? "text-chart-2" : line.state === "fail" ? "text-destructive" : "text-(--text-warning)";
              return (
                <li key={i} className="flex items-start gap-2 text-sm">
                  <Icon className={cn("mt-0.5 size-4 shrink-0", color)} aria-hidden />
                  <span className="min-w-0 flex-1 break-words">
                    {say(line)}
                    {line.fix === "connection" && (
                      <>
                        {" "}
                        <Link href={`/p/${productId}/settings/data`} className={cn(buttonVariants({ variant: "link", size: "sm" }), "h-auto p-0")}>
                          {t("metric.goConnect")}
                        </Link>
                      </>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>

          {report.ok ? (
            <p className="flex items-center gap-2 text-sm font-medium">
              <CircleCheck className="size-4 text-chart-2" aria-hidden /> {t("metric.test.pass")}
            </p>
          ) : (
            <p className="text-sm font-medium text-destructive">{t("metric.test.fail")}</p>
          )}

          {rows.length > 0 && (
            <div className="grid gap-2">
              <div className="overflow-x-auto rounded-lg border">
                <table className="tabular w-full text-sm">
                  {/* On a narrow screen the columns scroll, but the month and the result stay in view. */}
                  <thead className="text-left text-xs text-muted-foreground">
                    <tr>
                      <th className="sticky left-0 bg-muted px-3 py-1.5 font-medium">{t("conn.test.period")}</th>
                      {parts.map((p) => (
                        <th key={p} className="bg-muted/50 px-3 py-1.5 text-right font-medium">
                          {p}
                        </th>
                      ))}
                      <th className="sticky right-0 border-l bg-muted px-3 py-1.5 text-right font-medium text-foreground">{t("metric.test.result")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visible.map((r) => (
                      <tr key={r.period} className="border-t">
                        <td className="sticky left-0 bg-card px-3 py-1.5 whitespace-nowrap">{formatPeriod(r.period, locale, true)}</td>
                        {parts.map((p, i) => (
                          <td key={p} className="px-3 py-1.5 text-right text-muted-foreground">
                            {r.parts[i] === null || r.parts[i] === undefined ? "–" : formatNumber(r.parts[i], "full", locale)}
                          </td>
                        ))}
                        <td className="sticky right-0 border-l bg-card px-3 py-1.5 text-right font-semibold">{r.value === null ? "–" : formatNumber(r.value, "full", locale)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {rows.length > SHOWN && (
                <Button variant="ghost" size="sm" className="justify-self-start" onClick={() => setAll((v) => !v)}>
                  {all ? t("metric.test.fewer") : t("metric.test.all", { n: rows.length })}
                </Button>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
