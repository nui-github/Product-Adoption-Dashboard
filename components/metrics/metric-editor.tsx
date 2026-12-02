"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Loader2, Trash2 } from "lucide-react";
import { NOT_SET_UP_BADGE } from "@/components/connections/status-badge";
import { sourceIcon } from "@/components/connections/source-types";
import { Field } from "@/components/connections/field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { FieldRow, WRAP_ITEM } from "@/components/widgets/settings/field-row";
import { isConnectionReady, usesMetricPlaceholder } from "@/lib/connections/validate";
import type { Workbook } from "@/lib/data/mock/samples";
import { useI18n } from "@/lib/i18n/provider";
import { findLists, inspectTable } from "@/lib/metrics/inspect";
import { NotConnectedError, readApiAnswer, readWorkbook } from "@/lib/metrics/sample";
import { testMetric, type MetricTestReport, type TestSample } from "@/lib/metrics/test";
import { validateMetric } from "@/lib/metrics/validate";
import type { MetricDef } from "@/lib/products/registry";
import { connectionRepository } from "@/lib/repositories/connection-repository";
import type { ConnectionType, ProductConnection } from "@/lib/schema/connection";
import type { ExcelSource, MetricSourceType, RestSource } from "@/lib/schema/metric";
import { newMetricId } from "@/lib/workspaces/starter";
import { cn } from "@/lib/utils";
import { ExcelSourceForm } from "./excel-source-form";
import { MetricTest } from "./metric-test";
import { RestSourceForm } from "./rest-source-form";

const blankRest = (): RestSource => ({ type: "rest", dataPath: "", periodField: "", valueFields: [], combine: "sum", metricKey: "" });
const blankExcel = (): ExcelSource => ({ type: "excel", sheet: "", range: "", periodColumn: "", valueColumns: [], combine: "sum" });

type Step = "choose" | "form";

/**
 * Create or edit one metric. A new one starts by choosing where its numbers come from (API or Excel Online); then
 * the name, the columns/fields, and a test that explains in plain words what was found. Editing keeps the id (dashboards
 * and API calls refer to it); a metric that still uses the built-in sample numbers can be switched to API or Excel.
 */
export function MetricEditor({
  productId,
  metric,
  existingIds,
  groups,
  usedBy,
  onClose,
  onSave,
  onDelete,
}: {
  productId: string;
  /** null = a new metric. */
  metric: MetricDef | null;
  existingIds: string[];
  groups: string[];
  /** Names of the dashboards whose boxes use this metric. */
  usedBy: string[];
  onClose(): void;
  onSave(metric: MetricDef): Promise<void>;
  onDelete(id: string): Promise<void>;
}) {
  const { t } = useI18n();
  const [step, setStep] = useState<Step>(metric ? "form" : "choose");
  const [type, setType] = useState<MetricSourceType>(metric?.source?.type ?? "mock");
  const [rest, setRest] = useState<RestSource>(metric?.source?.type === "rest" ? metric.source : blankRest());
  const [excel, setExcel] = useState<ExcelSource>(metric?.source?.type === "excel" ? metric.source : blankExcel());
  const [labelTh, setLabelTh] = useState(metric?.label.th ?? "");
  const [labelEn, setLabelEn] = useState(metric?.label.en ?? "");
  const [group, setGroup] = useState(metric?.group ?? groups[0] ?? "General");
  const [kind, setKind] = useState<MetricDef["kind"]>(metric?.kind ?? "flow");
  const [unitTh, setUnitTh] = useState(metric?.unit?.th ?? "");
  const [unitEn, setUnitEn] = useState(metric?.unit?.en ?? "");
  const [attempted, setAttempted] = useState(false);
  const [busy, setBusy] = useState(false);

  const [connection, setConnection] = useState<ProductConnection | null>(null);
  const [workbook, setWorkbook] = useState<Workbook | null>(null);
  const [answerText, setAnswerText] = useState("");
  const [answerOrigin, setAnswerOrigin] = useState<"connection" | "pasted">("connection");
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<{ value: MetricTestReport; key: string } | null>(null);
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    void connectionRepository.get(productId).then(setConnection);
  }, [productId]);

  const ready: Record<ConnectionType, boolean> = {
    rest: connection ? isConnectionReady(connection, "rest") : false,
    excel: connection ? isConnectionReady(connection, "excel") : false,
  };

  /** The pasted/fetched answer, parsed. */
  const parsed = useMemo(() => {
    if (!answerText.trim()) return { answer: null as unknown, problem: false };
    try {
      return { answer: JSON.parse(answerText) as unknown, problem: false };
    } catch {
      return { answer: null as unknown, problem: true };
    }
  }, [answerText]);

  const loadWorkbook = useCallback(async () => {
    if (!connection) return null;
    setLoading(true);
    try {
      const book = await readWorkbook(productId, connection);
      setWorkbook(book);
      return book;
    } catch (err) {
      if (!(err instanceof NotConnectedError)) throw err;
      return null;
    } finally {
      setLoading(false);
    }
  }, [connection, productId]);

  const loadAnswer = useCallback(async () => {
    if (!connection) return null;
    setLoading(true);
    try {
      const answer = await readApiAnswer(productId, connection);
      setAnswerText(JSON.stringify(answer));
      setAnswerOrigin("connection");
      return answer;
    } catch (err) {
      if (!(err instanceof NotConnectedError)) throw err;
      return null;
    } finally {
      setLoading(false);
    }
  }, [connection, productId]);

  // Read the connection once when its form opens, so the choices are there without another click.
  const asked = useRef<Record<string, boolean>>({});
  useEffect(() => {
    if (step !== "form" || !connection) return;
    if (type === "excel" && ready.excel && !asked.current.excel) {
      asked.current.excel = true;
      void loadWorkbook();
    }
    if (type === "rest" && ready.rest && !asked.current.rest) {
      asked.current.rest = true;
      void loadAnswer();
    }
  }, [step, type, connection, ready.excel, ready.rest, loadWorkbook, loadAnswer]);

  // A new metric: start on the first sheet / the list of rows that looks right, so there is something to pick from.
  useEffect(() => {
    if (excel.sheet === "" && workbook && workbook.sheets[0]) {
      const first = workbook.sheets[0];
      setExcel((e) => ({ ...e, sheet: first.name, periodColumn: inspectTable(first.rows).month ?? "" }));
    }
  }, [workbook, excel.sheet]);
  useEffect(() => {
    if (rest.periodField === "" && rest.valueFields.length === 0 && parsed.answer !== null) {
      const first = findLists(parsed.answer)[0];
      if (first) setRest((r) => ({ ...r, dataPath: first.path, periodField: first.fields.find((f) => f.month)?.name ?? "" }));
    }
  }, [parsed.answer, rest.periodField, rest.valueFields.length]);

  const source = type === "excel" ? excel : type === "rest" ? rest : ({ type: "mock" } as const);
  const label = { th: labelTh.trim() || labelEn.trim(), en: labelEn.trim() || labelTh.trim() };
  const errors = validateMetric({ label: { th: labelTh, en: labelEn }, source });
  const key = JSON.stringify({ source, label, answerOrigin });
  const stale = report !== null && report.key !== key;

  const choose = (next: "rest" | "excel") => {
    setType(next);
    setStep("form");
  };

  const run = async () => {
    setTesting(true);
    try {
      let sample: TestSample | null = null;
      if (type === "excel") {
        const book = workbook ?? (await loadWorkbook());
        if (book) sample = { kind: "table", workbook: book, origin: "connection" };
      } else if (type === "rest") {
        const answer = parsed.answer ?? (await loadAnswer());
        if (answer !== null) sample = { kind: "json", json: answer, origin: answerOrigin };
      }
      const value = await testMetric({
        productId,
        metric: { id: metric?.id ?? "new", label, source },
        connectionReady: type === "mock" ? true : ready[type],
        sample,
      });
      setReport({ value, key });
    } finally {
      setTesting(false);
    }
  };

  const save = async () => {
    setAttempted(true);
    if (Object.keys(errors).length > 0) return;
    const unit = unitTh.trim() || unitEn.trim() ? { th: unitTh.trim() || unitEn.trim(), en: unitEn.trim() || unitTh.trim() } : undefined;
    const next: MetricDef = {
      id: metric?.id ?? newMetricId(label, existingIds),
      label,
      group: group.trim() || "General",
      kind,
      defaultAggregation: kind === "flow" ? "sum" : "latest",
      ...(unit ? { unit } : {}),
      ...(source.type === "mock" ? {} : { source }),
    };
    setBusy(true);
    try {
      await onSave(next);
    } finally {
      setBusy(false);
    }
  };

  // Sample numbers can only be kept by a metric that already has them; a new one is API or Excel.
  const typeOptions: MetricSourceType[] = metric && (metric.source === undefined || metric.source.type === "mock") ? ["mock", "rest", "excel"] : ["rest", "excel"];
  const needsKey = connection ? usesMetricPlaceholder(connection) : false;

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-3xl">
        {step === "choose" ? (
          <>
            <DialogHeader>
              <DialogTitle>{t("metric.new")}</DialogTitle>
              <DialogDescription>{t("metric.choose.body")}</DialogDescription>
            </DialogHeader>
            <FieldRow min={15}>
              {(["rest", "excel"] as const).map((s) => {
                const Icon = sourceIcon[s];
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => choose(s)}
                    className="relative grid content-start gap-2 rounded-xl border bg-card p-4 text-left outline-none transition-colors hover:border-primary/60 focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    <span className="flex size-9 items-center justify-center rounded-lg bg-muted">
                      <Icon className="size-5" />
                    </span>
                    <span className="text-sm font-semibold">{t(`metric.source.${s}`)}</span>
                    <span className="text-xs leading-snug text-muted-foreground">{t(`metric.source.${s}.desc`)}</span>
                    {connection && !ready[s] && (
                      <Badge variant="outline" className={cn("justify-self-start", NOT_SET_UP_BADGE)}>
                        {t("conn.status.todo")}
                      </Badge>
                    )}
                  </button>
                );
              })}
            </FieldRow>
            <DialogFooter>
              <Button variant="ghost" onClick={onClose}>
                {t("common.cancel")}
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>{metric ? t("ws.metric.edit") : t("metric.new")}</DialogTitle>
              {metric && <DialogDescription>{t("ws.metric.id", { id: metric.id })}</DialogDescription>}
            </DialogHeader>

            <FieldRow min={12}>
              <Field label={t("ws.metric.labelTh")} htmlFor="m-th">
                <Input id="m-th" className="min-w-0" value={labelTh} maxLength={80} aria-invalid={attempted && Boolean(errors.label)} onChange={(e) => setLabelTh(e.target.value)} />
              </Field>
              <Field label={t("ws.metric.labelEn")} htmlFor="m-en">
                <Input id="m-en" className="min-w-0" value={labelEn} maxLength={80} aria-invalid={attempted && Boolean(errors.label)} onChange={(e) => setLabelEn(e.target.value)} />
              </Field>
            </FieldRow>
            {attempted && errors.label && (
              <p role="alert" className="-mt-2 text-xs text-destructive">
                {t(errors.label)}
              </p>
            )}

            <FieldRow min={12}>
              <Field label={t("ws.metric.group")} htmlFor="m-group" hint={t("ws.metric.groupHint")}>
                <Input id="m-group" className="min-w-0" value={group} maxLength={40} list="m-groups" onChange={(e) => setGroup(e.target.value)} />
                <datalist id="m-groups">
                  {groups.map((g) => (
                    <option key={g} value={g} />
                  ))}
                </datalist>
              </Field>
              <div className="grid min-w-0 content-start gap-1.5">
                <p className="text-sm leading-none font-medium">{t("ws.metric.kind")}</p>
                <ToggleGroup variant="outline" spacing={0} className="w-full" aria-label={t("ws.metric.kind")} value={[kind]} onValueChange={(v) => v[0] && setKind(v[0] as MetricDef["kind"])}>
                  {(["flow", "stock"] as const).map((k) => (
                    <ToggleGroupItem key={k} value={k} className={cn(WRAP_ITEM, "flex-1")}>
                      {t(k === "flow" ? "ws.metric.flow" : "ws.metric.stock")}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
                <p className="text-xs text-muted-foreground">
                  {t(kind === "flow" ? "ws.metric.flow.hint" : "ws.metric.stock.hint")}
                  {source.type !== "mock" && source.combine === "percent" && kind === "flow" ? ` ${t("metric.percentKind")}` : ""}
                </p>
              </div>
            </FieldRow>

            <FieldRow min={12}>
              <Field label={t("ws.metric.unitTh")} htmlFor="m-uth">
                <Input id="m-uth" className="min-w-0" value={unitTh} maxLength={20} onChange={(e) => setUnitTh(e.target.value)} />
              </Field>
              <Field label={t("ws.metric.unitEn")} htmlFor="m-uen">
                <Input id="m-uen" className="min-w-0" value={unitEn} maxLength={20} onChange={(e) => setUnitEn(e.target.value)} />
              </Field>
            </FieldRow>

            <section className="grid gap-4 rounded-xl border p-4" aria-labelledby="m-src">
              <div className="flex flex-wrap items-center gap-3">
                <h3 id="m-src" className="mr-auto text-sm font-semibold">
                  {t("metric.source.title")}
                </h3>
                {!metric && (
                  <Button variant="ghost" size="sm" onClick={() => setStep("choose")}>
                    <ArrowLeft /> {t("metric.source.change")}
                  </Button>
                )}
              </div>
              {metric && (
                <ToggleGroup variant="outline" spacing={0} className="w-full" aria-label={t("metric.source.title")} value={[type]} onValueChange={(v) => v[0] && setType(v[0] as MetricSourceType)}>
                  {typeOptions.map((s) => (
                    <ToggleGroupItem key={s} value={s} className={cn(WRAP_ITEM, "flex-1")}>
                      {t(`metric.source.${s}`)}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
              )}

              {type === "mock" && <p className="rounded-lg border border-dashed p-3 text-sm text-muted-foreground">{t("metric.source.mock.body")}</p>}
              {type === "excel" && (
                <ExcelSourceForm productId={productId} value={excel} onChange={setExcel} workbook={workbook} loading={loading} ready={ready.excel} errors={attempted ? errors : {}} />
              )}
              {type === "rest" && (
                <RestSourceForm
                  productId={productId}
                  value={rest}
                  onChange={setRest}
                  answer={parsed.answer}
                  answerText={answerText}
                  onAnswerText={(text) => {
                    setAnswerText(text);
                    setAnswerOrigin("pasted");
                  }}
                  answerProblem={parsed.problem}
                  loading={loading}
                  ready={ready.rest}
                  onFetch={() => void loadAnswer()}
                  needsKey={needsKey}
                  errors={attempted ? errors : {}}
                />
              )}
            </section>

            <MetricTest productId={productId} report={report?.value ?? null} running={testing} stale={stale} onRun={() => void run()} />

            {usedBy.length > 0 && <p className="text-xs text-muted-foreground">{t("ws.metric.inUse", { names: usedBy.join(", ") })}</p>}

            <DialogFooter>
              {metric && (
                <Button variant="ghost" className="mr-auto text-destructive hover:text-destructive" disabled={usedBy.length > 0 || busy} onClick={() => void onDelete(metric.id)}>
                  <Trash2 /> {t("ws.metric.delete")}
                </Button>
              )}
              <Button variant="ghost" onClick={onClose}>
                {t("common.cancel")}
              </Button>
              <Button onClick={() => void save()} disabled={busy}>
                {busy && <Loader2 className="animate-spin" />} {t("ws.metric.save")}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
