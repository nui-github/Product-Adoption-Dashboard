"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ImageIcon, LayoutGrid, Plus, Trash2 } from "lucide-react";
import { sourceIcon } from "@/components/connections/source-types";
import { toast } from "sonner";
import { AppHeader } from "@/components/app/app-header";
import { ProductLogo } from "@/components/brand/product-logo";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { formatRange } from "@/lib/format";
import { useI18n } from "@/lib/i18n/provider";
import { getProduct } from "@/lib/products/registry";
import { dashboardRepository } from "@/lib/repositories";
import { connectionRepository } from "@/lib/repositories/connection-repository";
import type { SourceType } from "@/lib/schema/connection";
import type { Dashboard } from "@/lib/schema/dashboard";
import { getTemplate } from "@/lib/templates";
import { TemplatePreview } from "./template-preview";

export function DashboardList({ productId }: { productId: string }) {
  const { t, l, locale } = useI18n();
  const product = getProduct(productId)!;
  const [items, setItems] = useState<Dashboard[] | null>(null);
  const [toDelete, setToDelete] = useState<Dashboard | null>(null);
  const [source, setSource] = useState<SourceType | null>(null);

  useEffect(() => {
    dashboardRepository.list(productId).then(setItems);
    connectionRepository.get(productId).then((c) => setSource(c.active));
  }, [productId]);
  const SourceIcon = sourceIcon[source ?? "mock"];

  const confirmDelete = async () => {
    if (!toDelete) return;
    await dashboardRepository.remove(toDelete.id);
    setItems((list) => list?.filter((d) => d.id !== toDelete.id) ?? null);
    setToDelete(null);
    toast(t("list.deleted"));
  };

  const dateFmt = new Intl.DateTimeFormat(locale === "th" ? "th-TH" : "en-US", { dateStyle: "medium" });

  return (
    <>
      <AppHeader productId={productId} />
      <main className="mx-auto max-w-[1600px] px-4 py-8 sm:px-6">
        <div className="mb-8 flex flex-wrap items-end gap-x-6 gap-y-4">
          <div className="grid gap-3">
            <ProductLogo product={product} className="h-9" />
            <p className="max-w-prose text-muted-foreground">{t("list.subtitle")}</p>
          </div>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <Button variant="outline" nativeButton={false} render={<Link href={`/p/${productId}/settings/data`} />}>
              <SourceIcon /> {t("conn.chip", { type: t(`conn.type.${source ?? "mock"}`) })}
            </Button>
            <Button variant="outline" nativeButton={false} render={<Link href={`/p/${productId}/settings/brand`} />}>
              <ImageIcon /> {t("brand.chip")}
            </Button>
            <Button nativeButton={false} render={<Link href={`/p/${productId}/new`} />}>
              <Plus /> {t("list.new")}
            </Button>
          </div>
        </div>

        <h1 className="sr-only">{t("list.title")}</h1>

        {items === null ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-busy>
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-56 animate-pulse rounded-xl bg-muted" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed px-6 py-20 text-center">
            <LayoutGrid className="size-8 text-muted-foreground" />
            <p className="max-w-sm text-muted-foreground">{t("list.empty")}</p>
            <Button nativeButton={false} render={<Link href={`/p/${productId}/new`} />}>
              <Plus /> {t("list.new")}
            </Button>
          </div>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {items.map((d) => {
              const template = getTemplate(d.templateId);
              return (
                <li key={d.id} className="group relative flex flex-col overflow-hidden rounded-xl border bg-card">
                  <Link
                    href={`/p/${productId}/d/${d.id}`}
                    className="flex flex-1 flex-col outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-3 focus-visible:after:ring-ring/50"
                  >
                    <div className="border-b bg-muted/50 p-4 text-foreground">
                      {template && <TemplatePreview template={template} className="max-h-32" />}
                    </div>
                    <div className="grid gap-1 p-4">
                      <h2 className="font-semibold group-hover:text-primary">{l(d.name)}</h2>
                      <p className="tabular text-sm text-muted-foreground">
                        {formatRange(d.dateRange.from, d.dateRange.to, locale)} · {t("list.widgets", { n: d.widgets.length })}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {t("list.updated", { date: dateFmt.format(new Date(d.updatedAt)) })}
                      </p>
                    </div>
                  </Link>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`${t("list.delete")} ${l(d.name)}`}
                    className="absolute right-3 bottom-3 z-10 text-muted-foreground hover:text-destructive"
                    onClick={() => setToDelete(d)}
                  >
                    <Trash2 />
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </main>

      <AlertDialog open={Boolean(toDelete)} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("list.deleteTitle")}</AlertDialogTitle>
            <AlertDialogDescription>{t("list.deleteBody", { name: toDelete ? l(toDelete.name) : "" })}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={confirmDelete}>
              {t("list.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
