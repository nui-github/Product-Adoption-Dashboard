"use client";

import { ChartNoAxesCombined, Languages } from "lucide-react";
import { ThemeMenu } from "@/components/app/theme-menu";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/provider";

/**
 * Page frame of the signed-out screens (login, forgot password): the system's own mark, language and theme controls,
 * and one centred card. The system mark is a lucide UI icon, as in AppHeader: the app serves many products, so it
 * doesn't wear one product's logo before anyone has chosen a workspace.
 */
export function AuthShell({ children }: { children: React.ReactNode }) {
  const { t, locale, setLocale } = useI18n();
  return (
    <div className="flex min-h-svh flex-col">
      <header className="flex h-14 items-center gap-3 px-4 sm:px-6">
        <span className="flex items-center gap-2">
          <span aria-hidden className="flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <ChartNoAxesCombined className="size-4" strokeWidth={2.25} />
          </span>
          <span className="text-sm font-semibold">{t("app.name")}</span>
        </span>
        <span className="flex-1" />
        <Button variant="ghost" size="sm" onClick={() => setLocale(locale === "th" ? "en" : "th")}>
          <Languages /> <span className="hidden sm:inline">{t("toolbar.language")}</span>
        </Button>
        <ThemeMenu />
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-8">
        <div className="w-full max-w-sm rounded-2xl border bg-card p-6 text-card-foreground shadow-sm sm:p-8">{children}</div>
      </main>
    </div>
  );
}
