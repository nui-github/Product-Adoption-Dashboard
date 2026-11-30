"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { AppHeader } from "@/components/app/app-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { dataAsOf } from "@/lib/data";
import { newId } from "@/lib/id";
import { useI18n } from "@/lib/i18n/provider";
import { getProduct } from "@/lib/products/registry";
import { dashboardRepository } from "@/lib/repositories";
import type { Dashboard } from "@/lib/schema/dashboard";
import { templates } from "@/lib/templates";
import { cn } from "@/lib/utils";
import { TemplatePreview } from "./template-preview";

/** Step 1 of building a dashboard: pick a layout, name it, then land in edit mode. */
export function NewDashboard({ productId }: { productId: string }) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const product = getProduct(productId)!;
  const [templateId, setTemplateId] = useState(templates[0].id);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  const create = async () => {
    const template = templates.find((x) => x.id === templateId)!;
    const asOf = dataAsOf();
    const now = new Date().toISOString();
    const dashboard: Dashboard = {
      id: newId(),
      productId,
      name: { th: name.trim() || template.name.th, en: name.trim() || template.name.en },
      templateId,
      dateRange: { from: `${asOf.slice(0, 4)}-01-01`, to: asOf },
      footer: "",
      widgets: template.build(product),
      createdAt: now,
      updatedAt: now,
    };
    setBusy(true);
    await dashboardRepository.save(dashboard);
    router.push(`/p/${productId}/d/${dashboard.id}?edit=1`);
  };

  return (
    <>
      <AppHeader productId={productId} />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <Button variant="ghost" size="sm" className="-ml-2 mb-4" nativeButton={false} render={<Link href={`/p/${productId}`} />}>
          <ChevronLeft /> {t("new.back")}
        </Button>
        <h1 className="text-2xl font-semibold">{t("new.title")}</h1>
        <p className="mt-1 text-muted-foreground">{t("new.subtitle")}</p>

        <div role="radiogroup" aria-label={t("new.title")} className="mt-6 grid gap-4 sm:grid-cols-2">
          {templates.map((tpl) => {
            const selected = tpl.id === templateId;
            return (
              <button
                key={tpl.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setTemplateId(tpl.id)}
                className={cn(
                  "grid gap-3 rounded-xl border bg-card p-4 text-left outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
                  selected ? "border-primary ring-1 ring-primary" : "hover:border-primary/50",
                )}
              >
                <div className="rounded-lg bg-muted/60 p-3 text-foreground">
                  <TemplatePreview template={tpl} />
                </div>
                <div>
                  <p className="font-semibold">{tpl.name[locale]}</p>
                  <p className="text-sm text-muted-foreground">{tpl.description[locale]}</p>
                </div>
              </button>
            );
          })}
        </div>

        <form
          className="mt-8 flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            void create();
          }}
        >
          <div className="grid min-w-64 flex-1 gap-2 sm:max-w-sm">
            <Label htmlFor="dash-name">{t("new.name")}</Label>
            <Input id="dash-name" value={name} placeholder={t("new.namePlaceholder")} onChange={(e) => setName(e.target.value)} />
          </div>
          <Button type="submit" disabled={busy}>
            {t("new.create")}
          </Button>
        </form>
      </main>
    </>
  );
}
