"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useI18n } from "@/lib/i18n/provider";
import { groupsOf } from "@/lib/metrics/catalog";
import { useProducts } from "@/lib/products/use-products";
import type { Workspace } from "@/lib/schema/workspace";
import { GENERIC_METRICS, newWorkspaceId } from "@/lib/workspaces/starter";
import { useWorkspaceStore } from "@/lib/workspaces/store";
import { cn } from "@/lib/utils";

type Start = "generic" | "copy" | "empty";

/** Create a workspace: a name, and which metrics it starts with. It opens straight away, with a starter dashboard. */
export function NewWorkspaceDialog({ open, onOpenChange }: { open: boolean; onOpenChange(open: boolean): void }) {
  const { t } = useI18n();
  const router = useRouter();
  const products = useProducts();
  const [name, setName] = useState("");
  const [start, setStart] = useState<Start>("generic");
  const [copyId, setCopyId] = useState(products[0]?.id ?? "");
  const [attempted, setAttempted] = useState(false);
  const [busy, setBusy] = useState(false);

  const trimmed = name.trim();
  const nameError = attempted && !trimmed;
  // The address is made from the name; shown so nobody is surprised by the URL.
  const id = useMemo(() => (trimmed ? newWorkspaceId(trimmed) : ""), [trimmed]);

  const create = async () => {
    setAttempted(true);
    if (!trimmed) return;
    const source = products.find((p) => p.id === copyId);
    // A copy keeps the names, groups and types but starts on sample numbers: the new workspace has no API or Excel connection yet.
    const metrics =
      start === "generic" ? GENERIC_METRICS : start === "copy" && source ? source.metrics.map((m) => ({ ...m, source: undefined })) : [];
    const groups = start === "copy" && source ? groupsOf(source) : undefined;
    const now = new Date().toISOString();
    const workspace: Workspace = { id, name: trimmed, metrics, ...(groups ? { groups } : {}), createdAt: now, updatedAt: now };
    setBusy(true);
    try {
      await useWorkspaceStore.getState().save(workspace);
      toast.success(t("ws.created"));
      onOpenChange(false);
      setName("");
      setAttempted(false);
      router.push(`/p/${workspace.id}`);
    } finally {
      setBusy(false);
    }
  };

  const choices: { key: Start; label: string; hint: string }[] = [
    { key: "generic", label: t("ws.start.generic"), hint: t("ws.start.generic.hint") },
    { key: "copy", label: t("ws.start.copy"), hint: t("ws.start.copy.hint") },
    { key: "empty", label: t("ws.start.empty"), hint: t("ws.start.empty.hint") },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("ws.dialog.title")}</DialogTitle>
          <DialogDescription>{t("ws.dialog.body")}</DialogDescription>
        </DialogHeader>

        <div className="grid gap-1.5">
          <Label htmlFor="ws-name">{t("ws.name")}</Label>
          <Input
            id="ws-name"
            autoFocus
            value={name}
            maxLength={60}
            placeholder={t("ws.name.placeholder")}
            aria-invalid={nameError}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && void create()}
          />
          {nameError ? (
            <p role="alert" className="text-xs text-destructive">
              {t("ws.err.name")}
            </p>
          ) : (
            <p className="min-w-0 truncate text-xs text-muted-foreground">
              {t("ws.id")}: <span className="font-mono">/p/{id || "…"}</span> · {t("ws.idHint")}
            </p>
          )}
        </div>

        <div role="radiogroup" aria-label={t("ws.start")} className="grid gap-2">
          <p className="text-sm font-medium">{t("ws.start")}</p>
          {choices.map((c) => (
            <button
              key={c.key}
              type="button"
              role="radio"
              aria-checked={start === c.key}
              onClick={() => setStart(c.key)}
              className={cn(
                "grid gap-0.5 rounded-lg border p-3 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                start === c.key ? "border-primary bg-primary/5 ring-1 ring-primary" : "hover:bg-muted",
              )}
            >
              <span className="text-sm font-medium">{c.label}</span>
              <span className="text-xs text-muted-foreground">{c.hint}</span>
            </button>
          ))}
        </div>

        {start === "copy" && (
          <div className="grid gap-1.5">
            <Label>{t("ws.copyFrom")}</Label>
            <Select items={products.map((p) => ({ value: p.id, label: p.name }))} value={copyId} onValueChange={(v) => v && setCopyId(v)}>
              <SelectTrigger className="w-full" aria-label={t("ws.copyFrom")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {products.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name} · {p.metrics.length}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            {t("common.cancel")}
          </Button>
          <Button onClick={() => void create()} disabled={busy}>
            {busy && <Loader2 className="animate-spin" />} {t("ws.create")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
