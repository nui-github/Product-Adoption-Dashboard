"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronLeft, Info, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { AppHeader } from "@/components/app/app-header";
import { SettingsNav } from "@/components/app/settings-nav";
import { Button } from "@/components/ui/button";
import { isConnectionReady, validateConnection } from "@/lib/connections/validate";
import { useI18n } from "@/lib/i18n/provider";
import { getProduct } from "@/lib/products/registry";
import { connectionRepository } from "@/lib/repositories/connection-repository";
import type { ConnectionType, ProductConnection } from "@/lib/schema/connection";
import { ExcelForm } from "./excel-form";
import { RestForm } from "./rest-form";
import { SourcePicker } from "./source-picker";
import { TestPanel } from "./test-panel";

/**
 * Per-product connections: set up how we reach an API and/or an Excel file, test, save. Connecting only:
 * which columns make each metric is on the Metrics tab.
 */
export function DataSourceSettings({ productId }: { productId: string }) {
  const { t } = useI18n();
  const product = getProduct(productId)!;
  const [saved, setSaved] = useState<ProductConnection | null>(null);
  const [draft, setDraft] = useState<ProductConnection | null>(null);
  // Field errors stay quiet until the first save or test, so a fresh form isn't red.
  const [attempted, setAttempted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [selected, setSelected] = useState<ConnectionType>("rest");

  useEffect(() => {
    connectionRepository.get(productId).then((c) => {
      setSaved(c);
      setDraft(c);
    });
  }, [productId]);

  const dirty = saved !== null && JSON.stringify(saved) !== JSON.stringify(draft);
  const errors = useMemo(() => (draft ? validateConnection(draft, selected) : {}), [draft, selected]);
  const shown = attempted ? errors : {};

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  if (!draft || !saved) {
    return (
      <>
        <AppHeader productId={productId} />
        <div className="flex h-[50vh] items-center justify-center text-muted-foreground" aria-busy>
          <Loader2 className="size-6 animate-spin" />
        </div>
      </>
    );
  }

  const ready = { rest: isConnectionReady(saved, "rest"), excel: isConnectionReady(saved, "excel") };
  const used = {
    rest: product.metrics.filter((m) => m.source?.type === "rest").length,
    excel: product.metrics.filter((m) => m.source?.type === "excel").length,
  };

  const set = <K extends keyof ProductConnection>(key: K, value: ProductConnection[K]) => setDraft({ ...draft, [key]: value });

  const save = async () => {
    setAttempted(true);
    if (Object.keys(errors).length > 0) {
      toast.error(t("conn.saveBlocked"));
      return;
    }
    setSaving(true);
    try {
      const stored = await connectionRepository.save(draft);
      setSaved(stored);
      setDraft(stored);
      toast.success(t("conn.saved"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <AppHeader productId={productId} />
      <main className="mx-auto max-w-5xl px-4 py-8 pb-28 sm:px-6">
        <Button variant="ghost" size="sm" className="-ml-2 mb-4" nativeButton={false} render={<Link href={`/p/${productId}`} />}>
          <ChevronLeft /> {t("nav.dashboards")}
        </Button>
        <SettingsNav productId={productId} current="data" />
        <h1 className="text-2xl font-semibold">
          {t("conn.title")} · {product.name}
        </h1>
        <p className="mt-1 max-w-prose text-muted-foreground">{t("conn.subtitle", { product: product.name })}</p>

        <div role="note" className="mt-5 flex gap-3 rounded-xl border border-primary/30 bg-primary/5 p-4">
          <Info className="mt-0.5 size-5 shrink-0 text-primary" />
          <div className="grid gap-1">
            <p className="text-sm font-semibold">{t("conn.notice.title")}</p>
            <p className="text-sm text-muted-foreground">{t("conn.notice.body")}</p>
          </div>
        </div>

        <p className="mt-3 max-w-prose text-sm text-muted-foreground">
          {t("conn.metricsHint")}{" "}
          <Link href={`/p/${productId}/settings/metrics`} className="font-medium text-primary underline-offset-4 hover:underline">
            {t("metric.nav")}
          </Link>
        </p>

        <h2 className="mt-8 mb-3 text-sm font-semibold">{t("conn.pick")}</h2>
        <SourcePicker value={selected} ready={ready} used={used} onChange={setSelected} />

        <div className="mt-6 grid gap-4">
          {selected === "rest" && <RestForm value={draft.rest} onChange={(v) => set("rest", v)} errors={shown} />}
          {selected === "excel" && <ExcelForm value={draft.excel} onChange={(v) => set("excel", v)} errors={shown} />}

          <TestPanel key={selected} productId={productId} connection={draft} type={selected} onAttempt={() => setAttempted(true)} />
        </div>
      </main>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3 sm:px-6">
          <p className="mr-auto text-sm text-muted-foreground" aria-live="polite">
            {dirty ? t("conn.unsaved") : ""}
          </p>
          {dirty && (
            <Button variant="ghost" onClick={() => { setDraft(saved); setAttempted(false); }}>
              {t("conn.discard")}
            </Button>
          )}
          <Button onClick={save} disabled={saving || !dirty}>
            {saving && <Loader2 className="animate-spin" />} {t("conn.save")}
          </Button>
        </div>
      </div>
    </>
  );
}
