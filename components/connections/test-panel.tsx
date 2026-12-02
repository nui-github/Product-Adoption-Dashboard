"use client";

import { useState } from "react";
import { CircleAlert, CircleCheck, Loader2, Minus, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { testConnection, type TestResult } from "@/lib/connections/test-connection";
import { useI18n } from "@/lib/i18n/provider";
import type { ConnectionType, ProductConnection } from "@/lib/schema/connection";
import { Section } from "./field";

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

/**
 * Simulated test of one connection (lib/connections/test-connection.ts): checks the settings, then says in plain words what
 * it reached. The request and the sample answer are tucked away for the developer. Which columns make a metric is tested
 * on the Metrics tab, not here.
 */
export function TestPanel({
  productId,
  connection,
  type,
  onAttempt,
}: {
  productId: string;
  connection: ProductConnection;
  type: ConnectionType;
  /** Called when a test starts, so the form can start showing field errors. */
  onAttempt(): void;
}) {
  const { t } = useI18n();
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<TestResult | null>(null);
  const [crash, setCrash] = useState<string | null>(null);

  const run = async () => {
    onAttempt();
    setRunning(true);
    setCrash(null);
    try {
      setResult(await testConnection({ productId, connection, type }));
    } catch (err) {
      // e.g. a URL template that only fails once its placeholders are filled
      setResult(null);
      setCrash(err instanceof Error ? err.message : String(err));
    } finally {
      setRunning(false);
    }
  };

  const steps: Array<[StepState, string]> = [
    [result ? (result.validate.ok ? "ok" : "fail") : "idle", t("conn.test.step.validate")],
    ...(type === "excel"
      ? ([
          [result?.excel?.signedIn ? "ok" : "idle", t("conn.test.step.signin")],
          [result?.excel?.fileAccess ? "ok" : "idle", t("conn.test.step.access")],
        ] as Array<[StepState, string]>)
      : []),
    [result?.summary ? "ok" : "idle", t(type === "excel" ? "conn.test.step.file" : "conn.test.step.answer")],
  ];

  const summary = result?.summary;

  return (
    <Section title={t("conn.test")}>
      <p className="-mt-2 text-xs text-muted-foreground">{t("conn.test.note")}</p>

      <div>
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

      {summary?.type === "rest" && (
        <div className="grid gap-1 rounded-lg bg-muted/50 p-3 text-sm" aria-live="polite">
          <p>{t("conn.test.rest.found", { n: summary.rows })}</p>
          {summary.fields.length > 0 && <p className="text-xs text-muted-foreground">{t("conn.test.rest.fields", { list: summary.fields.join(", ") })}</p>}
          <p className="text-xs text-muted-foreground">{t("conn.test.next")}</p>
        </div>
      )}
      {summary?.type === "excel" && (
        <div className="grid gap-1 rounded-lg bg-muted/50 p-3 text-sm" aria-live="polite">
          <p>{t("conn.test.excel.found", { name: summary.fileName, n: summary.sheets.length })}</p>
          <p className="text-xs text-muted-foreground">{t("conn.test.excel.sheets", { list: summary.sheets.join(", ") })}</p>
          <p className="text-xs text-muted-foreground">{t("conn.test.next")}</p>
        </div>
      )}

      {result?.request && result.response && (
        <details className="grid gap-3 rounded-lg border p-3">
          <summary className="cursor-pointer text-sm font-medium">{t("conn.test.dev")}</summary>
          <div className="mt-3 grid gap-3">
            <Code label={t("conn.test.request")} text={result.request} />
            <Code label={t("conn.test.response")} text={result.response} />
          </div>
        </details>
      )}
    </Section>
  );
}
