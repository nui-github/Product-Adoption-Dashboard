"use client";

import type { MessageKey } from "@/lib/i18n/dictionaries";
import { useI18n } from "@/lib/i18n/provider";
import { COMBINE_OPS, type Combine } from "@/lib/schema/metric";
import { FieldRow } from "@/components/widgets/settings/field-row";
import { cn } from "@/lib/utils";

/** The words that say what a month's number is, e.g. "A + B − C". */
export function useFormula() {
  const { t } = useI18n();
  return (names: string[], combine: Combine): string => {
    if (names.length === 0) return t("metric.formula.empty");
    switch (combine) {
      case "sum":
        return names.join(" + ");
      case "subtract":
        return names.join(" − ");
      case "average":
        return names.length === 1 ? names[0] : t("metric.formula.average", { list: names.join(", ") });
      case "percent":
        return names.length >= 2 ? `(${names[0]} ÷ ${names[1]}) × 100` : names[0];
    }
  };
}

/**
 * Choose the columns (Excel) or fields (API) that make a metric, in the order wanted, and how they are put together.
 * No typing: the choices come from the sample file / answer; a saved choice the sample doesn't have stays visible
 * (marked) so nothing disappears silently.
 */
export function FormulaPicker({
  noun,
  options,
  selected,
  onSelected,
  combine,
  onCombine,
  error,
  emptyHint,
}: {
  noun: "column" | "field";
  /** What can be chosen (numeric columns of the sample). */
  options: string[];
  /** Chosen, in order. */
  selected: string[];
  onSelected(next: string[]): void;
  combine: Combine;
  onCombine(next: Combine): void;
  error?: MessageKey;
  /** Why the list is empty ("Connect Excel Online first"). */
  emptyHint?: string;
}) {
  const { t } = useI18n();
  const formula = useFormula();
  // Nothing is "missing" until there is a sample to compare with.
  const missing = options.length > 0 ? selected.filter((s) => !options.includes(s)) : [];
  const chips = options.length > 0 ? [...options, ...missing] : selected;
  const toggle = (name: string) => onSelected(selected.includes(name) ? selected.filter((s) => s !== name) : [...selected, name]);
  const showCombine = selected.length >= 2 || combine !== "sum";

  return (
    <div className="grid gap-4">
      <div className="grid gap-1.5">
        <p className="text-sm leading-none font-medium">{t(noun === "column" ? "metric.pick.columns" : "metric.pick.fields")}</p>
        <p className="text-xs text-muted-foreground">{t("metric.pick.hint")}</p>
        {chips.length === 0 ? (
          <p className="rounded-lg border border-dashed p-3 text-sm text-muted-foreground">{emptyHint ?? t("metric.pick.none")}</p>
        ) : (
          <div role="group" aria-label={t(noun === "column" ? "metric.pick.columns" : "metric.pick.fields")} className="flex max-h-56 flex-wrap gap-2 overflow-y-auto p-0.5">
            {chips.map((name) => {
              const index = selected.indexOf(name);
              const on = index >= 0;
              const gone = missing.includes(name);
              return (
                <button
                  key={name}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggle(name)}
                  title={gone ? t("metric.pick.missing") : undefined}
                  className={cn(
                    "inline-flex min-w-0 max-w-full items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-left text-sm outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
                    on ? "border-primary bg-primary/10 font-medium" : "bg-card hover:border-primary/50",
                    gone && "border-dashed border-destructive/60",
                  )}
                >
                  {on && (
                    <span aria-hidden className="flex size-4 shrink-0 items-center justify-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground">
                      {index + 1}
                    </span>
                  )}
                  <span className="min-w-0 break-words">{name}</span>
                </button>
              );
            })}
          </div>
        )}
        {error && (
          <p role="alert" className="text-xs text-destructive">
            {t(error)}
          </p>
        )}
      </div>

      {showCombine && (
        <div className="grid gap-1.5">
          <p className="text-sm leading-none font-medium">{t("metric.combine")}</p>
          <div role="radiogroup" aria-label={t("metric.combine")}>
            <FieldRow min={11}>
              {COMBINE_OPS.map((op) => (
                <button
                  key={op}
                  type="button"
                  role="radio"
                  aria-checked={combine === op}
                  onClick={() => onCombine(op)}
                  className={cn(
                    "grid min-w-0 content-start gap-0.5 rounded-lg border p-2.5 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                    combine === op ? "border-primary bg-primary/5 ring-1 ring-primary" : "hover:bg-muted",
                  )}
                >
                  <span className="text-sm font-medium">{t(`metric.combine.${op}`)}</span>
                  <span className="text-xs text-muted-foreground">{t(`metric.combine.${op}.hint`)}</span>
                </button>
              ))}
            </FieldRow>
          </div>
        </div>
      )}

      <p className="rounded-lg bg-muted/50 p-3 text-sm break-words" aria-live="polite">
        <span className="text-muted-foreground">{t("metric.formula")} </span>
        <span className="font-medium">{formula(selected, combine)}</span>
      </p>
    </div>
  );
}
