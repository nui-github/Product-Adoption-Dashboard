"use client";

import { ThemeProvider } from "next-themes";
import { AppearanceProvider } from "@/components/app/appearance-provider";
import { BrandingEffects } from "@/components/app/branding-effects";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { Locale } from "@/lib/i18n/dictionaries";
import { I18nProvider } from "@/lib/i18n/provider";
import { DEFAULT_THEME, THEME_IDS } from "@/lib/theme/themes";

export function Providers({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" themes={[...THEME_IDS]} defaultTheme={DEFAULT_THEME} enableSystem={false} disableTransitionOnChange>
      <I18nProvider initialLocale={locale}>
        <TooltipProvider>
          <AppearanceProvider>{children}</AppearanceProvider>
          <BrandingEffects />
          <Toaster position="bottom-right" />
        </TooltipProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}
