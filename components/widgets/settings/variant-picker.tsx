"use client";

import { useI18n } from "@/lib/i18n/provider";
import type { TileVariant } from "@/lib/schema/dashboard";
import { cn } from "@/lib/utils";
import { variantClass } from "../widget-frame";

const ALL: TileVariant[] = ["navy", "sky", "mint", "plain", "clear"];

/** Box colour choice shared by number boxes and text boxes. "clear" (no background) is for text boxes only. */
export function VariantPicker({
  value,
  onChange,
  allowClear = false,
}: {
  value: TileVariant;
  onChange(next: TileVariant): void;
  allowClear?: boolean;
}) {
  const { t } = useI18n();
  return (
    <div role="radiogroup" aria-label={t("settings.variant")} className="flex flex-wrap gap-2">
      {ALL.filter((v) => allowClear || v !== "clear").map((v) => (
        <button
          key={v}
          type="button"
          role="radio"
          aria-checked={value === v}
          onClick={() => onChange(v)}
          className={cn(
            "flex h-10 min-w-20 items-center justify-center rounded-lg border px-3 text-xs font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
            variantClass[v],
            v === "clear" && "border-dashed border-border",
            value === v && "ring-2 ring-primary ring-offset-2 ring-offset-background",
          )}
        >
          {t(`settings.var.${v}`)}
        </button>
      ))}
    </div>
  );
}
