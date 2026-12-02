"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { BookOpen, ChartNoAxesCombined, Languages, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectSeparator, SelectTrigger, SelectValue } from "@/components/ui/select";
import { NewWorkspaceDialog } from "@/components/workspaces/new-workspace-dialog";
import { UserMenu } from "@/components/auth/user-menu";
import { ThemeMenu } from "./theme-menu";
import { useI18n } from "@/lib/i18n/provider";
import { rememberProduct } from "@/lib/products/last-product";
import { useProducts } from "@/lib/products/use-products";

/** Not a workspace: the last switcher entry, which opens the create dialog. */
const NEW_WORKSPACE = "__new__";

/** App chrome: product switcher, language and theme picker. Hidden in present mode. */
export function AppHeader({ productId, children }: { productId: string; children?: React.ReactNode }) {
  const { t, locale, setLocale } = useI18n();
  const router = useRouter();
  const products = useProducts();
  const [creating, setCreating] = useState(false);
  const inDocs = usePathname().startsWith("/docs");

  // The docs sit outside any workspace: they use this to lead back to the one the person came from.
  // The docs' own header must not write it (it only shows what was remembered).
  useEffect(() => {
    if (!inDocs) rememberProduct(productId);
  }, [productId, inDocs]);

  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex h-14 max-w-[1600px] items-center gap-2 px-4 sm:gap-3 sm:px-6">
        <Link href={`/p/${productId}`} className="flex items-center gap-2 rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
          {/* The system's own mark (a lucide UI icon): the dashboard serves many products,
              so it doesn't wear Ai-BOX's logo. The product's logo sits in the page content. */}
          <span aria-hidden className="flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <ChartNoAxesCombined className="size-4" strokeWidth={2.25} />
          </span>
          <span className="hidden text-sm font-semibold sm:inline">{t("app.name")}</span>
        </Link>

        <span aria-hidden className="h-5 w-px bg-border" />

        {/* Fixed ids: Base UI's auto ids (React useId) differ between server and client in dev
            (Next wraps the client tree in extra dev-only nodes), which logs a hydration warning. */}
        <Select
          id="product-switcher"
          items={[...products.map((p) => ({ value: p.id, label: p.name })), { value: NEW_WORKSPACE, label: t("ws.new") }]}
          value={productId}
          onValueChange={(v) => {
            if (v === NEW_WORKSPACE) setCreating(true);
            else if (v) router.push(`/p/${v}`);
          }}
        >
          <SelectTrigger size="sm" aria-label={t("nav.product")} className="min-w-32 border-transparent font-semibold shadow-none hover:bg-muted">
            <SelectValue />
          </SelectTrigger>
          {/* As wide as the longest name (the trigger is narrow), within the screen. */}
          <SelectContent alignItemWithTrigger={false} align="start" className="w-max min-w-48 max-w-[min(24rem,calc(100vw-1rem))]">
            {products.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {p.name}
              </SelectItem>
            ))}
            <SelectSeparator />
            <SelectItem value={NEW_WORKSPACE}>
              <Plus /> {t("ws.new")}
            </SelectItem>
          </SelectContent>
        </Select>
        <NewWorkspaceDialog open={creating} onOpenChange={setCreating} />

        <div className="flex min-w-0 flex-1 items-center gap-2">{children}</div>

        <Button
          variant="ghost"
          size="sm"
          nativeButton={false}
          aria-current={inDocs ? "page" : undefined}
          className={inDocs ? "bg-muted" : undefined}
          render={<Link href="/docs" />}
        >
          <BookOpen /> <span className="hidden sm:inline">{t("nav.docs")}</span>
          <span className="sr-only sm:hidden">{t("nav.docs")}</span>
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setLocale(locale === "th" ? "en" : "th")}>
          <Languages /> <span className="hidden sm:inline">{t("toolbar.language")}</span>
        </Button>
        <ThemeMenu />
        <UserMenu />
      </div>
    </header>
  );
}
