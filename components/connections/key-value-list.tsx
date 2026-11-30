"use client";

import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useI18n } from "@/lib/i18n/provider";
import type { KeyValue } from "@/lib/schema/connection";

/** Names and values that smell like secrets. Secrets belong under Authentication, not in plain headers. */
const SENSITIVE_NAME = /authorization|api[-_]?key|token|secret|password|passwd|bearer|cookie/i;
const SENSITIVE_VALUE = /^(bearer|basic)\s+\S+/i;

export function KeyValueList({
  label,
  items,
  onChange,
  warnSecrets = false,
}: {
  label: string;
  items: KeyValue[];
  onChange(next: KeyValue[]): void;
  warnSecrets?: boolean;
}) {
  const { t } = useI18n();
  const set = (i: number, patch: Partial<KeyValue>) => onChange(items.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  return (
    <div className="grid gap-2">
      <p className="text-sm leading-none font-medium">{label}</p>
      {items.map((item, i) => {
        const sensitive = warnSecrets && (SENSITIVE_NAME.test(item.key) || SENSITIVE_VALUE.test(item.value));
        return (
          <div key={i} className="grid gap-1">
            <div className="flex items-center gap-2">
              <Input
                aria-label={`${label}: ${t("conn.kv.key")}`}
                placeholder={t("conn.kv.key")}
                value={item.key}
                onChange={(e) => set(i, { key: e.target.value })}
                aria-invalid={sensitive}
                className="flex-1 font-mono text-xs"
              />
              <Input
                aria-label={`${label}: ${t("conn.kv.value")}`}
                placeholder={t("conn.kv.value")}
                value={item.value}
                onChange={(e) => set(i, { value: e.target.value })}
                aria-invalid={sensitive}
                className="flex-1 font-mono text-xs"
              />
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={t("conn.kv.remove")}
                onClick={() => onChange(items.filter((_, j) => j !== i))}
              >
                <X />
              </Button>
            </div>
            {sensitive && (
              <p role="alert" className="text-xs text-destructive">
                {t("conn.kv.sensitive")}
              </p>
            )}
          </div>
        );
      })}
      <Button
        variant="outline"
        size="sm"
        className="justify-self-start"
        onClick={() => onChange([...items, { key: "", value: "" }])}
      >
        <Plus /> {t("conn.kv.add")}
      </Button>
    </div>
  );
}
