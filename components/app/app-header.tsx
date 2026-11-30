"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChartNoAxesCombined, Languages, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useI18n } from "@/lib/i18n/provider";
import { products } from "@/lib/products/registry";

/** App chrome: product switcher, language and theme. Hidden in present mode. */
export function AppHeader({ productId, children }: { productId: string; children?: React.ReactNode }) {
  const { t, locale, setLocale } = useI18n();
  const { resolvedTheme, setTheme } = useTheme();
  const router = useRouter();

  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex h-14 max-w-[1600px] items-center gap-3 px-4 sm:px-6">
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
          items={products.map((p) => ({ value: p.id, label: p.name }))}
          value={productId}
          onValueChange={(v) => v && router.push(`/p/${v}`)}
        >
          <SelectTrigger size="sm" aria-label={t("nav.product")} className="min-w-32 border-transparent font-semibold shadow-none hover:bg-muted">
            <SelectValue />
          </SelectTrigger>
          <SelectContent alignItemWithTrigger={false} align="start">
            {products.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {p.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="flex min-w-0 flex-1 items-center gap-2">{children}</div>

        <Button variant="ghost" size="sm" onClick={() => setLocale(locale === "th" ? "en" : "th")}>
          <Languages /> <span className="hidden sm:inline">{t("toolbar.language")}</span>
        </Button>
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                id="theme-toggle"
                variant="ghost"
                size="icon-sm"
                aria-label={t("toolbar.theme")}
                onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
              />
            }
          >
            <Sun className="hidden dark:block" />
            <Moon className="dark:hidden" />
          </TooltipTrigger>
          <TooltipContent>{t("toolbar.theme")}</TooltipContent>
        </Tooltip>
      </div>
    </header>
  );
}
