"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { LocalizedText } from "@/lib/schema/dashboard";
import { dictionaries, LOCALE_COOKIE, type Locale, type MessageKey } from "./dictionaries";

interface I18nValue {
  locale: Locale;
  setLocale(locale: Locale): void;
  /** UI string by key, with {placeholders}. */
  t(key: MessageKey, vars?: Record<string, string | number>): string;
  /** Pick the current language from a stored {th, en} pair (falls back to the other one). */
  l(text: LocalizedText | undefined): string;
}

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({
  initialLocale,
  children,
}: {
  initialLocale: Locale;
  children: React.ReactNode;
}) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.lang = next;
  }, []);

  const value = useMemo<I18nValue>(
    () => ({
      locale,
      setLocale,
      t: (key, vars) => {
        let s: string = dictionaries[locale][key] ?? key;
        if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
        return s;
      },
      l: (text) => (text ? text[locale] || text[locale === "th" ? "en" : "th"] : ""),
    }),
    [locale, setLocale],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside <I18nProvider>");
  return ctx;
}
