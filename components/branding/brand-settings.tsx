"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ImagePlus, Info, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AppHeader } from "@/components/app/app-header";
import { SettingsNav } from "@/components/app/settings-nav";
import { Section } from "@/components/connections/field";
import { Button } from "@/components/ui/button";
import { ACCEPT, processImage } from "@/lib/assets/process-image";
import { assetRepository } from "@/lib/assets/repository";
import { ImageError } from "@/lib/assets/types";
import { rememberAsset, useAsset } from "@/lib/assets/use-asset";
import { useBrandingStore } from "@/lib/branding/use-branding";
import { useI18n } from "@/lib/i18n/provider";
import { getProduct, type Product } from "@/lib/products/registry";
import { brandingRepository } from "@/lib/repositories/branding-repository";
import type { ProductBranding } from "@/lib/schema/branding";
import { cn } from "@/lib/utils";

type SlotKey = "logoLight" | "logoDark" | "favicon";

/** Per-workspace logo (light and dark mode) and favicon. Pick images, see them on a light and a dark page, save. */
export function BrandSettings({ productId }: { productId: string }) {
  const { t } = useI18n();
  const product = getProduct(productId)!;
  const [saved, setSaved] = useState<ProductBranding | null>(null);
  const [draft, setDraft] = useState<ProductBranding | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    brandingRepository.get(productId).then((b) => {
      setSaved(b);
      setDraft(b);
    });
  }, [productId]);

  const dirty = saved !== null && JSON.stringify(saved) !== JSON.stringify(draft);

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

  const setSlot = (key: SlotKey, id: string | undefined) => {
    const next = { ...draft };
    if (id) next[key] = id;
    else delete next[key];
    setDraft(next);
  };

  const save = async () => {
    setSaving(true);
    try {
      const stored = await brandingRepository.save(draft);
      setSaved(stored);
      setDraft(stored);
      useBrandingStore.getState().set(stored); // header logo and tab icon change now
      toast.success(t("brand.saved"));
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
        <SettingsNav productId={productId} current="brand" />
        <h1 className="text-2xl font-semibold">
          {t("brand.title")} · {product.name}
        </h1>
        <p className="mt-1 max-w-prose text-muted-foreground">{t("brand.subtitle", { product: product.name })}</p>

        <div role="note" className="mt-5 flex gap-3 rounded-xl border border-primary/30 bg-primary/5 p-4">
          <Info className="mt-0.5 size-5 shrink-0 text-primary" />
          <p className="text-sm text-muted-foreground">{t("brand.localNote")}</p>
        </div>

        <div className="mt-6 grid gap-4">
          <Section title={t("brand.logoLight")}>
            <ImageSlot
              kind="logo"
              product={product}
              assetId={draft.logoLight}
              surface="light"
              hint={t("brand.logoHint")}
              onChange={(id) => setSlot("logoLight", id)}
            />
          </Section>
          <Section title={t("brand.logoDark")}>
            <ImageSlot
              kind="logo"
              product={product}
              assetId={draft.logoDark}
              surface="dark"
              hint={t("brand.logoDarkHint")}
              onChange={(id) => setSlot("logoDark", id)}
            />
            {Boolean(draft.logoLight) !== Boolean(draft.logoDark) && (
              <p className="text-xs text-muted-foreground">{t("brand.onlyOne")}</p>
            )}
          </Section>
          <Section title={t("brand.favicon")}>
            <ImageSlot
              kind="favicon"
              product={product}
              assetId={draft.favicon}
              surface="tab"
              hint={t("brand.faviconHint")}
              onChange={(id) => setSlot("favicon", id)}
            />
          </Section>
        </div>
      </main>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3 sm:px-6">
          <p className="mr-auto text-sm text-muted-foreground" aria-live="polite">
            {dirty ? t("conn.unsaved") : ""}
          </p>
          {dirty && (
            <Button variant="ghost" onClick={() => setDraft(saved)}>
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

function ImageSlot({
  kind,
  product,
  assetId,
  surface,
  hint,
  onChange,
}: {
  kind: "logo" | "favicon";
  product: Product;
  assetId: string | undefined;
  /** The backdrop the preview sits on: a light page, a dark page, or a browser tab. */
  surface: "light" | "dark" | "tab";
  hint: string;
  onChange(id: string | undefined): void;
}) {
  const { t } = useI18n();
  const asset = useAsset(assetId ?? "");
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const upload = async (file: File) => {
    setBusy(true);
    try {
      // Logos are shown at about 36 px high and favicons at 16-32 px: a modest size is plenty.
      const stored = await assetRepository.put(await processImage(file, { maxEdge: kind === "favicon" ? 256 : 800 }));
      rememberAsset(stored);
      onChange(stored.id);
    } catch (err) {
      const code = err instanceof ImageError ? err.code : "read";
      toast.error(t(`text.err.${code}`));
    } finally {
      setBusy(false);
    }
  };

  const src = asset.status === "ready" ? asset.asset.dataUrl : null;
  const builtIn = product.logo ? (surface === "dark" ? product.logo.dark : product.logo.light) : null;

  return (
    <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
      <div className="grid min-w-0 gap-1.5">
        <p className="text-xs font-medium text-muted-foreground">
          {surface === "dark" ? t("brand.onDark") : surface === "light" ? t("brand.onLight") : t("brand.tabSample")}
        </p>
        <div
          className={cn(
            "flex min-h-24 min-w-0 items-center rounded-lg border p-4",
            surface === "dark" ? "bg-brand-navy text-white" : surface === "light" ? "bg-white text-brand-navy" : "bg-muted",
          )}
        >
          {surface === "tab" ? (
            <TabPreview src={src ?? "/brand/icon.svg"} name={product.name} />
          ) : src ? (
            // eslint-disable-next-line @next/next/no-img-element -- user image: <img> only (data: URL)
            <img src={src} alt="" className="h-9 max-w-full w-auto object-contain" />
          ) : builtIn ? (
            // eslint-disable-next-line @next/next/no-img-element -- the product's own file
            <img src={builtIn} alt="" className="h-9 max-w-full w-auto object-contain" />
          ) : (
            <span className="truncate text-xl font-bold tracking-tight">{product.name}</span>
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          {src ? hint : kind === "favicon" ? `${t("brand.builtInIcon")} ${hint}` : `${t("brand.builtIn")} ${hint}`}
        </p>
      </div>

      <div className="flex flex-wrap gap-2 sm:flex-col">
        <Button type="button" variant="outline" disabled={busy} onClick={() => fileRef.current?.click()}>
          {busy ? <Loader2 className="animate-spin" /> : <ImagePlus />} {assetId ? t("brand.replace") : t("brand.upload")}
        </Button>
        {assetId && (
          <Button type="button" variant="ghost" onClick={() => onChange(undefined)}>
            <Trash2 /> {t("brand.remove")}
          </Button>
        )}
        <input
          ref={fileRef}
          type="file"
          hidden
          accept={ACCEPT}
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) void upload(f);
          }}
        />
      </div>
    </div>
  );
}

/** A small browser tab with the icon and the workspace name, so the favicon is judged at its real size. */
function TabPreview({ src, name }: { src: string; name: string }) {
  return (
    <div className="flex min-w-0 items-center gap-4">
      <div className="flex h-9 min-w-0 max-w-56 items-center gap-2 rounded-t-lg border border-b-0 bg-card px-3 text-xs text-card-foreground">
        {/* eslint-disable-next-line @next/next/no-img-element -- user image: <img> only */}
        <img src={src} alt="" className="size-4 shrink-0 object-contain" />
        <span className="truncate">{name}</span>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element -- user image: <img> only */}
      <img src={src} alt="" className="size-8 shrink-0 rounded object-contain" />
    </div>
  );
}
