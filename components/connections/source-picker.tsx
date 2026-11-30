"use client";

import { Badge } from "@/components/ui/badge";
import { useI18n } from "@/lib/i18n/provider";
import { SOURCE_TYPES, type SourceType } from "@/lib/schema/connection";
import { cn } from "@/lib/utils";
import { sourceIcon } from "./source-types";

/** Pick how the product's numbers arrive. `savedActive` marks the one dashboards use now. */
export function SourcePicker({
  value,
  savedActive,
  onChange,
}: {
  value: SourceType;
  savedActive: SourceType;
  onChange(next: SourceType): void;
}) {
  const { t } = useI18n();
  return (
    <div role="radiogroup" aria-label={t("conn.pick")} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
      {SOURCE_TYPES.map((type) => {
        const Icon = sourceIcon[type];
        const selected = type === value;
        return (
          <button
            key={type}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(type)}
            className={cn(
              "relative grid content-start gap-2 rounded-xl border bg-card p-4 text-left outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
              selected ? "border-primary ring-1 ring-primary" : "hover:border-primary/50",
            )}
          >
            <span
              className={cn(
                "flex size-9 items-center justify-center rounded-lg",
                selected ? "bg-primary text-primary-foreground" : "bg-muted text-foreground",
              )}
            >
              <Icon className="size-5" />
            </span>
            <span className="text-sm font-semibold">{t(`conn.type.${type}`)}</span>
            <span className="text-xs leading-snug text-muted-foreground">{t(`conn.type.${type}.desc`)}</span>
            {type === savedActive && (
              <Badge variant="secondary" className="absolute top-3 right-3">
                {t("conn.inUse")}
              </Badge>
            )}
          </button>
        );
      })}
    </div>
  );
}
