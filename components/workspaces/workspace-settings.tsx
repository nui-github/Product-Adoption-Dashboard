"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, Info, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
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
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { WRAP_ITEM } from "@/components/widgets/settings/field-row";
import { FieldRow } from "@/components/widgets/settings/field-row";
import { useI18n } from "@/lib/i18n/provider";
import { DEFAULT_PRODUCT_ID, getProduct, type MetricDef } from "@/lib/products/registry";
import { dashboardRepository } from "@/lib/repositories";
import { brandingRepository } from "@/lib/repositories/branding-repository";
import { connectionRepository } from "@/lib/repositories/connection-repository";
import type { Dashboard } from "@/lib/schema/dashboard";
import { newMetricId } from "@/lib/workspaces/starter";
import { useWorkspaceStore } from "@/lib/workspaces/store";
import { cn } from "@/lib/utils";

/**
 * Name, metrics and deletion of a workspace. A workspace created in the app can be edited here; a built-in
 * product (code) is shown read-only. A metric's id never changes: dashboards and API calls refer to it.
 */
export function WorkspaceSettings({ productId }: { productId: string }) {
  const { t, l } = useI18n();
  const router = useRouter();
  const product = getProduct(productId)!;
  const workspace = useWorkspaceStore((s) => s.custom.find((w) => w.id === productId));
  const editable = Boolean(workspace);

  const [name, setName] = useState(workspace?.name ?? product.name);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<MetricDef | "new" | null>(null);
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

  const saveMetrics = async (metrics: MetricDef[]) => {
    if (!workspace) return;
    await useWorkspaceStore.getState().save({ ...workspace, metrics });
  };

  /** Dashboards whose boxes use a metric. A metric in use can't be deleted (its boxes would go blank). */
  const usedBy = (metricId: string) =>
    dashboards.filter((d) => d.widgets.some((w) => w.source?.metricIds.includes(metricId))).map((d) => l(d.name));

  const removeWorkspace = async () => {
    for (const d of dashboards) await dashboardRepository.remove(d.id);
    await connectionRepository.remove(productId);
    await brandingRepository.remove(productId);
    await useWorkspaceStore.getState().remove(productId);
    toast(t("ws.deleted"));
    router.push(`/p/${DEFAULT_PRODUCT_ID}`);
  };

  const groups = useMemo(() => [...new Set(product.metrics.map((m) => m.group))], [product.metrics]);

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

          <Section title={t("ws.metrics")}>
            <p className="-mt-2 text-xs text-muted-foreground">{t("ws.metrics.hint")}</p>
            {product.metrics.length === 0 ? (
              <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">{t("ws.metric.empty")}</p>
            ) : (
              <div className="grid gap-4">
                {groups.map((g) => (
                  <div key={g} className="grid gap-1.5">
                    <h4 className="text-xs font-semibold text-muted-foreground">{g}</h4>
                    <ul className="divide-y rounded-lg border">
                      {product.metrics
                        .filter((m) => m.group === g)
                        .map((m) => (
                          <li key={m.id} className="flex min-w-0 items-center gap-3 px-3 py-2">
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-medium">{l(m.label)}</p>
                              <p className="truncate text-xs text-muted-foreground">
                                {t(m.kind === "flow" ? "ws.metric.flow" : "ws.metric.stock")} · <span className="font-mono">{m.id}</span>
                              </p>
                            </div>
                            {editable && (
                              <Button variant="ghost" size="icon-sm" aria-label={`${t("ws.metric.edit")}: ${l(m.label)}`} onClick={() => setEditing(m)}>
                                <Pencil />
                              </Button>
                            )}
                          </li>
                        ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
            {editable && (
              <div>
                <Button variant="outline" onClick={() => setEditing("new")}>
                  <Plus /> {t("ws.metric.add")}
                </Button>
              </div>
            )}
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

      {editing && (
        <MetricDialog
          metric={editing === "new" ? null : editing}
          existingIds={product.metrics.map((m) => m.id)}
          groups={groups}
          usedBy={editing === "new" ? [] : usedBy(editing.id)}
          onClose={() => setEditing(null)}
          onSave={async (m) => {
            const exists = product.metrics.some((x) => x.id === m.id);
            await saveMetrics(exists ? product.metrics.map((x) => (x.id === m.id ? m : x)) : [...product.metrics, m]);
            setEditing(null);
          }}
          onDelete={async (id) => {
            await saveMetrics(product.metrics.filter((x) => x.id !== id));
            toast(t("ws.metric.deleted"));
            setEditing(null);
          }}
        />
      )}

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

/** Add or edit one metric. Editing keeps the id; deleting is refused while a dashboard still uses the metric. */
function MetricDialog({
  metric,
  existingIds,
  groups,
  usedBy,
  onClose,
  onSave,
  onDelete,
}: {
  metric: MetricDef | null;
  existingIds: string[];
  groups: string[];
  usedBy: string[];
  onClose(): void;
  onSave(metric: MetricDef): Promise<void>;
  onDelete(id: string): Promise<void>;
}) {
  const { t } = useI18n();
  const [labelTh, setLabelTh] = useState(metric?.label.th ?? "");
  const [labelEn, setLabelEn] = useState(metric?.label.en ?? "");
  const [group, setGroup] = useState(metric?.group ?? groups[0] ?? "General");
  const [kind, setKind] = useState<MetricDef["kind"]>(metric?.kind ?? "flow");
  const [unitTh, setUnitTh] = useState(metric?.unit?.th ?? "");
  const [unitEn, setUnitEn] = useState(metric?.unit?.en ?? "");
  const [attempted, setAttempted] = useState(false);
  const [busy, setBusy] = useState(false);

  const labelMissing = !labelTh.trim() && !labelEn.trim();

  const save = async () => {
    setAttempted(true);
    if (labelMissing) return;
    // One language filled: use it for both, so every screen has a name.
    const label = { th: labelTh.trim() || labelEn.trim(), en: labelEn.trim() || labelTh.trim() };
    const unit = unitTh.trim() || unitEn.trim() ? { th: unitTh.trim() || unitEn.trim(), en: unitEn.trim() || unitTh.trim() } : undefined;
    const next: MetricDef = {
      id: metric?.id ?? newMetricId(label, existingIds),
      label,
      group: group.trim() || "General",
      kind,
      defaultAggregation: kind === "flow" ? "sum" : "latest",
      ...(unit ? { unit } : {}),
    };
    setBusy(true);
    try {
      await onSave(next);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{metric ? t("ws.metric.edit") : t("ws.metric.add")}</DialogTitle>
        </DialogHeader>
        {metric && <p className="-mt-2 text-xs text-muted-foreground">{t("ws.metric.id", { id: metric.id })}</p>}

        <FieldRow min={12}>
          <Field label={t("ws.metric.labelTh")} htmlFor="m-th">
            <Input id="m-th" className="min-w-0" value={labelTh} maxLength={80} aria-invalid={attempted && labelMissing} onChange={(e) => setLabelTh(e.target.value)} />
          </Field>
          <Field label={t("ws.metric.labelEn")} htmlFor="m-en">
            <Input id="m-en" className="min-w-0" value={labelEn} maxLength={80} aria-invalid={attempted && labelMissing} onChange={(e) => setLabelEn(e.target.value)} />
          </Field>
        </FieldRow>
        {attempted && labelMissing && (
          <p role="alert" className="-mt-2 text-xs text-destructive">
            {t("ws.metric.err.label")}
          </p>
        )}

        <Field label={t("ws.metric.group")} htmlFor="m-group" hint={t("ws.metric.groupHint")}>
          <Input id="m-group" className="min-w-0" value={group} maxLength={40} list="m-groups" onChange={(e) => setGroup(e.target.value)} />
          <datalist id="m-groups">
            {groups.map((g) => (
              <option key={g} value={g} />
            ))}
          </datalist>
        </Field>

        <div className="grid gap-1.5">
          <p className="text-sm font-medium">{t("ws.metric.kind")}</p>
          <ToggleGroup
            variant="outline"
            spacing={0}
            className="w-full"
            aria-label={t("ws.metric.kind")}
            value={[kind]}
            onValueChange={(v) => v[0] && setKind(v[0] as MetricDef["kind"])}
          >
            {(["flow", "stock"] as const).map((k) => (
              <ToggleGroupItem key={k} value={k} className={cn(WRAP_ITEM, "flex-1")}>
                {t(k === "flow" ? "ws.metric.flow" : "ws.metric.stock")}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <p className="text-xs text-muted-foreground">{t(kind === "flow" ? "ws.metric.flow.hint" : "ws.metric.stock.hint")}</p>
        </div>

        <FieldRow min={12}>
          <Field label={t("ws.metric.unitTh")} htmlFor="m-uth">
            <Input id="m-uth" className="min-w-0" value={unitTh} maxLength={20} onChange={(e) => setUnitTh(e.target.value)} />
          </Field>
          <Field label={t("ws.metric.unitEn")} htmlFor="m-uen">
            <Input id="m-uen" className="min-w-0" value={unitEn} maxLength={20} onChange={(e) => setUnitEn(e.target.value)} />
          </Field>
        </FieldRow>

        {usedBy.length > 0 && <p className="text-xs text-muted-foreground">{t("ws.metric.inUse", { names: usedBy.join(", ") })}</p>}

        <DialogFooter>
          {metric && (
            <Button
              variant="ghost"
              className="mr-auto text-destructive hover:text-destructive"
              disabled={usedBy.length > 0 || busy}
              onClick={() => void onDelete(metric.id)}
            >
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
      </DialogContent>
    </Dialog>
  );
}
