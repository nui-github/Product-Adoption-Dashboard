"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { AppHeader } from "@/components/app/app-header";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/provider";
import { DEFAULT_PRODUCT_ID, builtInProducts } from "@/lib/products/registry";
import { useWorkspaceStore } from "@/lib/workspaces/store";

/**
 * Every page of a workspace sits inside this. Workspaces created in the app, and the metrics people edited on a built-in
 * product, only exist in the browser, so the page waits for them to load, then either renders or says the workspace is not
 * here (deleted, or created in another browser). Without that wait a page could read the code's starting metrics for a moment.
 */
export function WorkspaceGate({ productId, children }: { productId: string; children: React.ReactNode }) {
  const { t } = useI18n();
  const load = useWorkspaceStore((s) => s.load);
  const loaded = useWorkspaceStore((s) => s.loaded);
  const known = useWorkspaceStore((s) => s.custom.some((w) => w.id === productId));
  useEffect(() => load(), [load]);

  if (loaded && (builtInProducts.some((p) => p.id === productId) || known)) return <>{children}</>;

  if (!loaded) {
    return (
      <>
        <AppHeader productId={DEFAULT_PRODUCT_ID} />
        <div className="flex h-[50vh] items-center justify-center text-muted-foreground" aria-busy>
          <Loader2 className="size-6 animate-spin" />
        </div>
      </>
    );
  }
  return (
    <>
      <AppHeader productId={DEFAULT_PRODUCT_ID} />
      <main className="mx-auto grid max-w-md justify-items-center gap-3 px-4 py-24 text-center">
        <h1 className="text-xl font-semibold">{t("ws.notFound")}</h1>
        <p className="text-muted-foreground">{t("ws.notFoundBody")}</p>
        <Button nativeButton={false} render={<Link href={`/p/${DEFAULT_PRODUCT_ID}`} />}>
          {t("ws.backHome")}
        </Button>
      </main>
    </>
  );
}
