"use client";

import { useState } from "react";
import { LogIn, LogOut, SearchCheck, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EXCEL_SCOPES } from "@/lib/connections/defaults";
import { fileNameFromUrl, isExcelFileUrl } from "@/lib/connections/execute";
import type { ConnectionErrors } from "@/lib/connections/validate";
import { useI18n } from "@/lib/i18n/provider";
import type { Product } from "@/lib/products/registry";
import type { ExcelConfig } from "@/lib/schema/connection";
import { Field, Section } from "./field";
import { MicrosoftSignInDialog } from "./microsoft-sign-in-dialog";

/**
 * Excel Online source: (1) sign in with Microsoft and agree to read access, (2) point at a workbook
 * on OneDrive/SharePoint, (3) say which header cell holds the month and which holds each metric.
 * Sign-in and file check are SIMULATED here; see docs/DATA-CONNECTIONS.md for the real flow.
 */
export function ExcelForm({
  value,
  onChange,
  errors,
  product,
}: {
  value: ExcelConfig;
  onChange(next: ExcelConfig): void;
  errors: ConnectionErrors;
  product: Product;
}) {
  const { t, l } = useI18n();
  const [dialog, setDialog] = useState(false);
  const [found, setFound] = useState<string | null>(null);
  const patch = (p: Partial<ExcelConfig>) => onChange({ ...value, ...p });
  const account = value.account;
  const listId = "excel-columns";

  /** Simulated: pretend the sheet's header row was read. The real flow reads it through Microsoft Graph. */
  const checkFile = () => {
    if (!isExcelFileUrl(value.fileUrl)) return;
    const columns = [value.periodColumn || "Month", ...product.metrics.map((m) => m.label.en)];
    const metricColumns = { ...value.metricColumns };
    for (const m of product.metrics) if (!(metricColumns[m.id] ?? "").trim()) metricColumns[m.id] = m.label.en;
    const fileName = fileNameFromUrl(value.fileUrl);
    patch({ fileName, columns, metricColumns });
    setFound(t("conn.excel.file.found", { name: fileName, n: columns.length }));
  };

  return (
    <div className="grid gap-4">
      <Section title={t("conn.excel.signin.title")}>
        {account ? (
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
              {account.name.slice(0, 1).toUpperCase()}
            </span>
            <div className="grid min-w-0 flex-1">
              <span className="truncate text-sm font-semibold">{t("conn.excel.signin.connected", { email: account.email })}</span>
              <span className="text-xs text-muted-foreground">{t("conn.excel.signin.tenant", { tenant: account.tenant })}</span>
              <span className="mt-1 flex flex-wrap gap-1">
                {account.scopes.map((s) => (
                  <Badge key={s} variant="secondary" className="font-mono">
                    {s}
                  </Badge>
                ))}
              </span>
            </div>
            <Button variant="outline" size="sm" onClick={() => patch({ account: null })}>
              <LogOut /> {t("conn.excel.signin.disconnect")}
            </Button>
          </div>
        ) : (
          <div className="grid gap-3">
            <p className="max-w-prose text-sm text-muted-foreground">{t("conn.excel.signin.intro")}</p>
            <div className="flex flex-wrap items-center gap-3">
              <Button onClick={() => setDialog(true)}>
                <LogIn /> {t("conn.excel.signin.button")}
              </Button>
              {errors["excel.account"] && (
                <p role="alert" className="text-sm text-destructive">
                  {t(errors["excel.account"])}
                </p>
              )}
            </div>
          </div>
        )}

        <div className="grid gap-2 rounded-lg bg-muted/50 p-3">
          <p className="text-xs font-semibold">{t("conn.excel.perm.title")}</p>
          <ul className="grid gap-1">
            {EXCEL_SCOPES.map((scope) => (
              <li key={scope} className="flex items-start gap-2 text-xs">
                <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-chart-2" />
                {t(`conn.excel.perm.${scope}`)}
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted-foreground">{t("conn.excel.perm.noWrite")}</p>
        </div>
        <p className="text-xs text-muted-foreground">{t("conn.excel.signin.simNote")}</p>
      </Section>

      <Section title={t("conn.excel.file.title")}>
        <Field label={t("conn.excel.file.url")} htmlFor="excel-url" hint={t("conn.excel.file.urlHint")} error={errors["excel.fileUrl"]}>
          <div className="flex items-center gap-2">
            <Input
              id="excel-url"
              value={value.fileUrl}
              placeholder="https://contoso.sharepoint.com/:x:/r/…"
              onChange={(e) => {
                setFound(null);
                patch({ fileUrl: e.target.value.trim() });
              }}
              aria-invalid={Boolean(errors["excel.fileUrl"])}
              spellCheck={false}
              className="flex-1 font-mono text-xs"
            />
            <Button variant="outline" onClick={checkFile} disabled={!account || !value.fileUrl}>
              <SearchCheck /> {t("conn.excel.file.check")}
            </Button>
          </div>
        </Field>
        {(found || value.fileName) && (
          <p className="text-sm" aria-live="polite">
            {found ?? t("conn.excel.file.found", { name: value.fileName, n: value.columns.length })}
          </p>
        )}
        <p className="-mt-2 text-xs text-muted-foreground">{t("conn.excel.file.access")}</p>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("conn.excel.sheet")} htmlFor="excel-sheet" error={errors["excel.sheet"]}>
            <Input
              id="excel-sheet"
              value={value.sheet}
              onChange={(e) => patch({ sheet: e.target.value })}
              aria-invalid={Boolean(errors["excel.sheet"])}
            />
          </Field>
          <Field label={t("conn.excel.range")} htmlFor="excel-range" hint={t("conn.excel.rangeHint")} error={errors["excel.range"]}>
            <Input
              id="excel-range"
              value={value.range}
              placeholder="A1:N40"
              onChange={(e) => patch({ range: e.target.value.trim() })}
              aria-invalid={Boolean(errors["excel.range"])}
              className="font-mono"
            />
          </Field>
        </div>
      </Section>

      <Section title={t("conn.section.mapping")}>
        <datalist id={listId}>
          {value.columns.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
        <Field label={t("conn.excel.period")} htmlFor="excel-period" hint={t("conn.excel.periodHint")} error={errors["excel.periodColumn"]}>
          <Input
            id="excel-period"
            list={listId}
            value={value.periodColumn}
            onChange={(e) => patch({ periodColumn: e.target.value })}
            aria-invalid={Boolean(errors["excel.periodColumn"])}
            className="sm:max-w-72"
          />
        </Field>
        <div className="grid gap-2">
          <p className="text-sm leading-none font-medium">{t("conn.excel.metricCols")}</p>
          <div className="grid max-h-72 gap-1.5 overflow-y-auto rounded-lg border p-2">
            {product.metrics.map((m) => (
              <div key={m.id} className="grid grid-cols-2 items-center gap-2 px-1">
                <span className="truncate text-sm" title={m.id}>
                  {l(m.label)}
                </span>
                <Input
                  aria-label={`${l(m.label)}: ${t("conn.excel.metricCols")}`}
                  list={listId}
                  value={value.metricColumns[m.id] ?? ""}
                  onChange={(e) => patch({ metricColumns: { ...value.metricColumns, [m.id]: e.target.value } })}
                  className="h-7 text-xs"
                />
              </div>
            ))}
          </div>
          {errors["excel.metricColumns"] && (
            <p role="alert" className="text-xs text-destructive">
              {t(errors["excel.metricColumns"])}
            </p>
          )}
        </div>
      </Section>

      <MicrosoftSignInDialog open={dialog} onOpenChange={setDialog} onAllow={(a) => patch({ account: a })} />
    </div>
  );
}
