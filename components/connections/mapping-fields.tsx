"use client";

import { Input } from "@/components/ui/input";
import type { ConnectionErrors } from "@/lib/connections/validate";
import { useI18n } from "@/lib/i18n/provider";
import type { Product } from "@/lib/products/registry";
import type { Mapping } from "@/lib/schema/connection";
import { Field, Section } from "./field";

/** Where the monthly numbers are in a JSON answer, plus the source's name for each metric. */
export function MappingFields({
  mapping,
  onChange,
  errors,
  prefix,
  product,
}: {
  mapping: Mapping;
  onChange(next: Mapping): void;
  errors: ConnectionErrors;
  /** "rest" | "graphql" */
  prefix: string;
  product: Product;
}) {
  const { t, l } = useI18n();
  const e = (k: string) => errors[`${prefix}.mapping.${k}`];

  return (
    <Section title={t("conn.section.mapping")}>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label={t("conn.map.dataPath")} htmlFor={`${prefix}-path`} hint={t("conn.map.dataPathHint")} error={e("dataPath")}>
          <Input
            id={`${prefix}-path`}
            value={mapping.dataPath}
            placeholder="data.points"
            onChange={(ev) => onChange({ ...mapping, dataPath: ev.target.value.trim() })}
            className="font-mono"
          />
        </Field>
        <Field label={t("conn.map.periodField")} htmlFor={`${prefix}-period`} hint={t("conn.map.periodHint")} error={e("periodField")}>
          <Input
            id={`${prefix}-period`}
            value={mapping.periodField}
            placeholder="month"
            onChange={(ev) => onChange({ ...mapping, periodField: ev.target.value.trim() })}
            aria-invalid={Boolean(e("periodField"))}
            className="font-mono"
          />
        </Field>
        <Field label={t("conn.map.valueField")} htmlFor={`${prefix}-value`} error={e("valueField")}>
          <Input
            id={`${prefix}-value`}
            value={mapping.valueField}
            placeholder="value"
            onChange={(ev) => onChange({ ...mapping, valueField: ev.target.value.trim() })}
            aria-invalid={Boolean(e("valueField"))}
            className="font-mono"
          />
        </Field>
      </div>

      <div className="grid gap-2">
        <p className="text-xs text-muted-foreground">{t("conn.map.metricKeys")}</p>
        <div className="grid max-h-72 gap-1.5 overflow-y-auto rounded-lg border p-2">
          <div className="grid grid-cols-2 gap-2 px-1 text-xs font-medium text-muted-foreground">
            <span>{t("conn.map.ours")}</span>
            <span>{t("conn.map.theirs")}</span>
          </div>
          {product.metrics.map((m) => (
            <div key={m.id} className="grid grid-cols-2 items-center gap-2 px-1">
              <span className="truncate text-sm" title={m.id}>
                {l(m.label)}
              </span>
              <Input
                aria-label={`${l(m.label)}: ${t("conn.map.theirs")}`}
                value={mapping.metricKeys[m.id] ?? ""}
                placeholder={m.id}
                onChange={(ev) => onChange({ ...mapping, metricKeys: { ...mapping.metricKeys, [m.id]: ev.target.value.trim() } })}
                className="h-7 font-mono text-xs"
              />
            </div>
          ))}
        </div>
      </div>
    </Section>
  );
}
