"use client";

import Link from "next/link";
import { useI18n } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";

const PAGES = [
  { key: "data", label: "conn.title" },
  { key: "metrics", label: "metric.nav" },
  { key: "brand", label: "brand.nav" },
  { key: "workspace", label: "ws.nav" },
] as const;

/** Switches between a workspace's settings pages. Every page shows it above its title. */
export function SettingsNav({ productId, current }: { productId: string; current: (typeof PAGES)[number]["key"] }) {
  const { t } = useI18n();
  return (
    <nav aria-label={t("brand.settingsNav")} className="mb-5 flex flex-wrap gap-1 border-b">
      {PAGES.map((p) => (
        <Link
          key={p.key}
          href={`/p/${productId}/settings/${p.key}`}
          aria-current={p.key === current ? "page" : undefined}
          className={cn(
            "-mb-px rounded-t-md border-b-2 px-3 py-2 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
            p.key === current ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
          )}
        >
          {t(p.label)}
        </Link>
      ))}
    </nav>
  );
}
