"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronLeft, FolderPlus, Info, Pencil, Plus, Trash2, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { AppHeader } from "@/components/app/app-header";
import { SettingsNav } from "@/components/app/settings-nav";
import { NOT_SET_UP_BADGE } from "@/components/connections/status-badge";
import { sourceIcon } from "@/components/connections/source-types";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { isConnectionReady } from "@/lib/connections/validate";
import { useI18n } from "@/lib/i18n/provider";
import { groupsOf, saveCatalog } from "@/lib/metrics/catalog";
import type { MetricDef } from "@/lib/products/registry";
import { useProducts } from "@/lib/products/use-products";
import { dashboardRepository } from "@/lib/repositories";
import { connectionRepository } from "@/lib/repositories/connection-repository";
import type { ProductConnection } from "@/lib/schema/connection";
import type { Dashboard } from "@/lib/schema/dashboard";
import { cn } from "@/lib/utils";
import { MetricEditor } from "./metric-editor";
import { useFormula } from "./formula-picker";

/**
 * The metrics of a workspace: groups, and in each group the metrics with where their numbers come from. Add, edit and
 * delete here (built-in products too: the code only holds the starting set). A metric's id never changes: dashboards and
 * API calls refer to it, and one a dashboard uses can't be deleted.
 */
export function MetricSettings({ productId }: { productId: string }) {
  const { t, l } = useI18n();
  const formula = useFormula();
  const product = useProducts().find((p) => p.id === productId)!;
  const groups = useMemo(() => groupsOf(product), [product]);

  const [dashboards, setDashboards] = useState<Dashboard[]>([]);
  const [connection, setConnection] = useState<ProductConnection | null>(null);
  const [editing, setEditing] = useState<MetricDef | "new" | null>(null);
  const [removing, setRemoving] = useState<MetricDef | null>(null);
  const [groupDialog, setGroupDialog] = useState<{ from: string | null } | null>(null);

  useEffect(() => {
    void dashboardRepository.list(productId).then(setDashboards);
    void connectionRepository.get(productId).then(setConnection);
  }, [productId]);

  /** Dashboards whose boxes use a metric. A metric in use can't be deleted (its boxes would go blank). */
  const usedBy = (metricId: string) => dashboards.filter((d) => d.widgets.some((w) => w.source?.metricIds.includes(metricId))).map((d) => l(d.name));

  const commit = (next: { groups?: string[]; metrics?: MetricDef[] }) =>
    saveCatalog(productId, { groups: next.groups ?? groups, metrics: next.metrics ?? product.metrics });

  const saveMetric = async (m: MetricDef) => {
    const exists = product.metrics.some((x) => x.id === m.id);
    await commit({
      metrics: exists ? product.metrics.map((x) => (x.id === m.id ? m : x)) : [...product.metrics, m],
      groups: groups.includes(m.group) ? groups : [...groups, m.group],
    });
    toast.success(t("metric.saved"));
    setEditing(null);
  };

  const deleteMetric = async (id: string) => {
    await commit({ metrics: product.metrics.filter((x) => x.id !== id) });
    toast(t("ws.metric.deleted"));
    setEditing(null);
    setRemoving(null);
  };

  const saveGroup = async (from: string | null, name: string) => {
    if (from === null) await commit({ groups: [...groups, name] });
    else
      await commit({
        groups: groups.map((g) => (g === from ? name : g)),
        metrics: product.metrics.map((m) => (m.group === from ? { ...m, group: name } : m)),
      });
    setGroupDialog(null);
  };

  const deleteGroup = async (name: string) => {
    await commit({ groups: groups.filter((g) => g !== name) });
    toast(t("metric.group.deleted"));
  };

  const sourceLabel = (m: MetricDef) => t(`metric.source.${m.source?.type ?? "mock"}`);
  const recipe = (m: MetricDef): string => {
    const s = m.source;
    if (!s || s.type === "mock") return t("metric.source.mock.short");
    if (s.type === "excel") return `${s.sheet} · ${formula(s.valueColumns, s.combine)}`;
    return formula(s.valueFields, s.combine);
  };
  const needsConnection = (m: MetricDef): boolean => {
    const s = m.source;
    if (!connection || !s || s.type === "mock") return false;
    return !isConnectionReady(connection, s.type);
  };

  return (
    <>
      <AppHeader productId={productId} />
      <main className="mx-auto max-w-5xl px-4 py-8 pb-16 sm:px-6">
        <Button variant="ghost" size="sm" className="-ml-2 mb-4" nativeButton={false} render={<Link href={`/p/${productId}`} />}>
          <ChevronLeft /> {t("nav.dashboards")}
        </Button>
        <SettingsNav productId={productId} current="metrics" />
        <h1 className="text-2xl font-semibold">
          {t("metric.title")} · {product.name}
        </h1>
        <p className="mt-1 max-w-prose text-muted-foreground">{t("metric.subtitle", { product: product.name })}</p>

        <div role="note" className="mt-5 flex gap-3 rounded-xl border border-primary/30 bg-primary/5 p-4">
          <Info className="mt-0.5 size-5 shrink-0 text-primary" />
          <div className="grid gap-1">
            <p className="text-sm font-semibold">{t("conn.notice.title")}</p>
            <p className="text-sm text-muted-foreground">{t("metric.notice")}</p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-3">
          <Button onClick={() => setEditing("new")}>
            <Plus /> {t("metric.new")}
          </Button>
          <Button variant="outline" onClick={() => setGroupDialog({ from: null })}>
            <FolderPlus /> {t("metric.group.new")}
          </Button>
        </div>

        <div className="mt-6 grid gap-6">
          {groups.length === 0 && <p className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">{t("ws.metric.empty")}</p>}
          {groups.map((g) => {
            const items = product.metrics.filter((m) => m.group === g);
            return (
              <section key={g} className="grid min-w-0 gap-2" aria-label={g}>
                <div className="flex items-center gap-2">
                  <h2 className="min-w-0 truncate text-sm font-semibold">{g}</h2>
                  <Badge variant="secondary">{items.length}</Badge>
                  <span className="ml-auto flex items-center">
                    <Button variant="ghost" size="icon-sm" aria-label={`${t("metric.group.rename")}: ${g}`} onClick={() => setGroupDialog({ from: g })}>
                      <Pencil />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`${t("metric.group.delete")}: ${g}`}
                      title={items.length > 0 ? t("metric.group.notEmpty") : undefined}
                      disabled={items.length > 0}
                      onClick={() => void deleteGroup(g)}
                    >
                      <Trash2 />
                    </Button>
                  </span>
                </div>
                {items.length === 0 ? (
                  <p className="rounded-lg border border-dashed p-3 text-xs text-muted-foreground">{t("metric.group.empty")}</p>
                ) : (
                  <ul className="min-w-0 divide-y rounded-lg border bg-card">
                    {items.map((m) => {
                      const Icon = sourceIcon[m.source?.type ?? "mock"];
                      return (
                        <li key={m.id} className="flex min-w-0 items-center gap-3 px-3 py-2.5">
                          <span aria-hidden className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted">
                            <Icon className="size-4" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium">{l(m.label)}</p>
                            <p className="truncate text-xs text-muted-foreground">
                              {sourceLabel(m)} · {t(m.kind === "flow" ? "ws.metric.flow" : "ws.metric.stock")} · <span className="font-mono">{m.id}</span>
                            </p>
                            <p className="truncate text-xs text-muted-foreground">{recipe(m)}</p>
                          </div>
                          {needsConnection(m) && (
                            <Badge variant="outline" className={cn("hidden shrink-0 sm:inline-flex", NOT_SET_UP_BADGE)}>
                              <TriangleAlert /> {t("metric.needsConnection")}
                            </Badge>
                          )}
                          <Button variant="ghost" size="icon-sm" aria-label={`${t("ws.metric.edit")}: ${l(m.label)}`} onClick={() => setEditing(m)}>
                            <Pencil />
                          </Button>
                          <Button variant="ghost" size="icon-sm" aria-label={`${t("ws.metric.delete")}: ${l(m.label)}`} onClick={() => setRemoving(m)}>
                            <Trash2 />
                          </Button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      </main>

      {editing && (
        <MetricEditor
          productId={productId}
          metric={editing === "new" ? null : editing}
          existingIds={product.metrics.map((m) => m.id)}
          groups={groups}
          usedBy={editing === "new" ? [] : usedBy(editing.id)}
          onClose={() => setEditing(null)}
          onSave={saveMetric}
          onDelete={deleteMetric}
        />
      )}

      {groupDialog && <GroupDialog from={groupDialog.from} groups={groups} onClose={() => setGroupDialog(null)} onSave={saveGroup} />}

      <AlertDialog open={removing !== null} onOpenChange={(o) => !o && setRemoving(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("ws.metric.delete")}: {removing ? l(removing.label) : ""}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {removing && usedBy(removing.id).length > 0 ? t("ws.metric.inUse", { names: usedBy(removing.id).join(", ") }) : t("metric.delete.body")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction variant="destructive" disabled={!removing || usedBy(removing.id).length > 0} onClick={() => removing && void deleteMetric(removing.id)}>
              {t("ws.metric.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

/** Create a group, or rename one (its metrics move with it). */
function GroupDialog({ from, groups, onClose, onSave }: { from: string | null; groups: string[]; onClose(): void; onSave(from: string | null, name: string): Promise<void> }) {
  const { t } = useI18n();
  const [name, setName] = useState(from ?? "");
  const [attempted, setAttempted] = useState(false);
  const trimmed = name.trim();
  const taken = groups.some((g) => g.toLowerCase() === trimmed.toLowerCase() && g !== from);
  const error = !trimmed ? "metric.group.err.name" : taken ? "metric.group.err.taken" : null;

  const submit = async () => {
    setAttempted(true);
    if (error) return;
    await onSave(from, trimmed);
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{from === null ? t("metric.group.new") : t("metric.group.rename")}</DialogTitle>
        </DialogHeader>
        <div className="grid gap-1.5">
          <Label htmlFor="g-name">{t("metric.group.name")}</Label>
          <Input id="g-name" autoFocus value={name} maxLength={40} aria-invalid={attempted && error !== null} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && void submit()} />
          {attempted && error ? (
            <p role="alert" className="text-xs text-destructive">
              {t(error)}
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">{t("ws.metric.groupHint")}</p>
          )}
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button onClick={() => void submit()}>{t("metric.group.save")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
