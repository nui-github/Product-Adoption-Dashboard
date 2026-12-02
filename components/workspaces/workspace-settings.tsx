"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, Info, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AppHeader } from "@/components/app/app-header";
import { SettingsNav } from "@/components/app/settings-nav";
import { Field, Section } from "@/components/connections/field";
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
import { Input } from "@/components/ui/input";
import { useI18n } from "@/lib/i18n/provider";
import { DEFAULT_PRODUCT_ID, getProduct } from "@/lib/products/registry";
import { dashboardRepository } from "@/lib/repositories";
import { brandingRepository } from "@/lib/repositories/branding-repository";
import { connectionRepository } from "@/lib/repositories/connection-repository";
import type { Dashboard } from "@/lib/schema/dashboard";
import { useWorkspaceStore } from "@/lib/workspaces/store";

/**
 * Name and deletion of a workspace. A workspace created in the app can be edited here; a built-in product (code) is shown
 * read-only. Its metrics are on the Metrics tab.
 */
export function WorkspaceSettings({ productId }: { productId: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const product = getProduct(productId)!;
  const workspace = useWorkspaceStore((s) => s.custom.find((w) => w.id === productId));
  const editable = Boolean(workspace);

  const [name, setName] = useState(workspace?.name ?? product.name);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [dashboards, setDashboards] = useState<Dashboard[]>([]);

  useEffect(() => {
    void dashboardRepository.list(productId).then(setDashboards);
  }, [productId]);

  const nameChanged = editable && name.trim() !== workspace!.name;

  const saveName = async () => {
    if (!workspace || !name.trim()) return;
    setSaving(true);
    try {
      await useWorkspaceStore.getState().save({ ...workspace, name: name.trim() });
      toast.success(t("ws.saved"));
    } finally {
      setSaving(false);
    }
  };

  const removeWorkspace = async () => {
    for (const d of dashboards) await dashboardRepository.remove(d.id);
    await connectionRepository.remove(productId);
    await brandingRepository.remove(productId);
    await useWorkspaceStore.getState().remove(productId);
    toast(t("ws.deleted"));
    router.push(`/p/${DEFAULT_PRODUCT_ID}`);
  };

  return (
    <>
      <AppHeader productId={productId} />
      <main className="mx-auto max-w-5xl px-4 py-8 pb-16 sm:px-6">
        <Button variant="ghost" size="sm" className="-ml-2 mb-4" nativeButton={false} render={<Link href={`/p/${productId}`} />}>
          <ChevronLeft /> {t("nav.dashboards")}
        </Button>
        <SettingsNav productId={productId} current="workspace" />
        <h1 className="text-2xl font-semibold">
          {t("ws.settings.title")} · {product.name}
        </h1>
        <p className="mt-1 max-w-prose text-muted-foreground">{t("ws.settings.subtitle", { product: product.name })}</p>

        {!editable && (
          <div role="note" className="mt-5 flex gap-3 rounded-xl border border-primary/30 bg-primary/5 p-4">
            <Info className="mt-0.5 size-5 shrink-0 text-primary" />
            <p className="text-sm text-muted-foreground">{t("ws.builtin", { product: product.name })}</p>
          </div>
        )}

        <div className="mt-6 grid gap-4">
          <Section title={t("ws.general")}>
            <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
              <Field label={t("ws.name")} htmlFor="ws-set-name" hint={`/p/${productId}`}>
                <Input id="ws-set-name" value={name} maxLength={60} disabled={!editable} onChange={(e) => setName(e.target.value)} />
              </Field>
              {editable && (
                <Button onClick={() => void saveName()} disabled={!nameChanged || !name.trim() || saving}>
                  {saving && <Loader2 className="animate-spin" />} {t("conn.save")}
                </Button>
              )}
            </div>
          </Section>

          {editable && (
            <Section title={t("ws.delete.title")}>
              <p className="text-sm text-muted-foreground">{t("ws.delete.body")}</p>
              <div>
                <Button variant="destructive" onClick={() => setConfirmDelete(true)}>
                  <Trash2 /> {t("ws.delete.confirm")}
                </Button>
              </div>
            </Section>
          )}
        </div>
      </main>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("ws.delete.title")}: {product.name}
            </AlertDialogTitle>
            <AlertDialogDescription>{t("ws.delete.body")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={() => void removeWorkspace()}>
              {t("ws.delete.confirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
