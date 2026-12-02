"use client";

import { Badge } from "@/components/ui/badge";
import { useI18n } from "@/lib/i18n/provider";
import { CONNECTION_TYPES, type ConnectionType } from "@/lib/schema/connection";
import { cn } from "@/lib/utils";
import { NOT_SET_UP_BADGE } from "./status-badge";
import { sourceIcon } from "./source-types";

/**
 * Pick which connection to set up. A product can have both: each metric says which one it reads
 * (Metrics tab), so this shows whether each is set up and how many metrics read it.
 */
export function SourcePicker({
  value,
  ready,
  used,
  onChange,
}: {
  value: ConnectionType;
  /** The saved settings of this connection are complete. */
  ready: Record<ConnectionType, boolean>;
  /** How many metrics read this connection. */
  used: Record<ConnectionType, number>;
  onChange(next: ConnectionType): void;
}) {
  const { t } = useI18n();
  return (
    <div role="radiogroup" aria-label={t("conn.pick")} className="grid gap-3 sm:grid-cols-2">
      {CONNECTION_TYPES.map((type) => {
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
            <span className="text-xs text-muted-foreground">{t("conn.usedBy", { n: used[type] })}</span>
            <Badge variant={ready[type] ? "secondary" : "outline"} className={cn("absolute top-3 right-3", !ready[type] && NOT_SET_UP_BADGE)}>
              {t(ready[type] ? "conn.status.ready" : "conn.status.todo")}
            </Badge>
          </button>
        );
      })}
    </div>
  );
}
