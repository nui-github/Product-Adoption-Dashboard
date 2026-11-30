"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronLeft, Info, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { AppHeader } from "@/components/app/app-header";
import { Button } from "@/components/ui/button";
import { validateConnection } from "@/lib/connections/validate";
import { useI18n } from "@/lib/i18n/provider";
import { getProduct } from "@/lib/products/registry";
import { connectionRepository } from "@/lib/repositories/connection-repository";
import type { ProductConnection, SourceType } from "@/lib/schema/connection";
import { FileForm } from "./file-form";
import { GraphqlForm } from "./graphql-form";
import { RestForm } from "./rest-form";
import { SourcePicker } from "./source-picker";
import { TestPanel } from "./test-panel";
import { WebhookForm } from "./webhook-form";

/** Per-product data-source settings: choose how numbers arrive, fill the form, test, save. */
export function DataSourceSettings({ productId }: { productId: string }) {
  const { t } = useI18n();
  const product = getProduct(productId)!;
  const [saved, setSaved] = useState<ProductConnection | null>(null);
  const [draft, setDraft] = useState<ProductConnection | null>(null);
  // Field errors stay quiet until the first save or test, so a fresh form isn't red.
  const [attempted, setAttempted] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    connectionRepository.get(productId).then((c) => {
      setSaved(c);
      setDraft(c);
    });
  }, [productId]);

  const dirty = saved !== null && JSON.stringify(saved) !== JSON.stringify(draft);
  const errors = useMemo(() => (draft ? validateConnection(draft, product) : {}), [draft, product]);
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

        <h2 className="mt-8 mb-3 text-sm font-semibold">{t("conn.pick")}</h2>
        <SourcePicker value={draft.active} savedActive={saved.active} onChange={(active: SourceType) => set("active", active)} />

        <div className="mt-6 grid gap-4">
          {draft.active === "mock" && (
            <p className="rounded-xl border border-dashed p-5 text-sm text-muted-foreground">{t("conn.mockConfig")}</p>
          )}
          {draft.active === "rest" && (
            <RestForm value={draft.rest} onChange={(v) => set("rest", v)} errors={shown} product={product} />
          )}
          {draft.active === "graphql" && (
            <GraphqlForm value={draft.graphql} onChange={(v) => set("graphql", v)} errors={shown} product={product} />
          )}
          {draft.active === "file" && (
            <FileForm value={draft.file} onChange={(v) => set("file", v)} errors={shown} product={product} />
          )}
          {draft.active === "webhook" && (
            <WebhookForm value={draft.webhook} onChange={(v) => set("webhook", v)} errors={shown} product={product} />
          )}

          <TestPanel product={product} connection={draft} onAttempt={() => setAttempted(true)} />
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
