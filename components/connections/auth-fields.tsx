"use client";

import { ShieldCheck } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { ConnectionErrors } from "@/lib/connections/validate";
import { useI18n } from "@/lib/i18n/provider";
import { AUTH_TYPES, type Auth } from "@/lib/schema/connection";
import { Field, Section } from "./field";

/**
 * Auth for REST / GraphQL. The secret is NEVER typed here: `secretRef` is the NAME of a
 * server environment variable, validated to look like one (capitals, digits, underscore).
 */
export function AuthFields({
  auth,
  onChange,
  errors,
  prefix,
}: {
  auth: Auth;
  onChange(next: Auth): void;
  errors: ConnectionErrors;
  /** e.g. "rest.auth" — keys of `errors` start with it. */
  prefix: string;
}) {
  const { t } = useI18n();
  const items = AUTH_TYPES.map((a) => ({ value: a, label: t(`conn.auth.${a}`) }));

  return (
    <Section title={t("conn.section.auth")}>
      <Field label={t("conn.auth.type")}>
        <Select items={items} value={auth.type} onValueChange={(v) => v && onChange({ ...auth, type: v as Auth["type"] })}>
          <SelectTrigger className="w-full sm:w-72">
            <SelectValue />
          </SelectTrigger>
          <SelectContent alignItemWithTrigger={false}>
            {items.map((i) => (
              <SelectItem key={i.value} value={i.value}>
                {i.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      {auth.type === "apiKey" && (
        <Field label={t("conn.auth.headerName")} htmlFor={`${prefix}-header`} error={errors[`${prefix}.headerName`]}>
          <Input
            id={`${prefix}-header`}
            value={auth.headerName}
            placeholder="X-API-Key"
            onChange={(e) => onChange({ ...auth, headerName: e.target.value })}
            aria-invalid={Boolean(errors[`${prefix}.headerName`])}
            className="font-mono sm:max-w-72"
          />
        </Field>
      )}

      {auth.type === "basic" && (
        <Field label={t("conn.auth.username")} htmlFor={`${prefix}-user`} error={errors[`${prefix}.username`]}>
          <Input
            id={`${prefix}-user`}
            value={auth.username}
            onChange={(e) => onChange({ ...auth, username: e.target.value })}
            aria-invalid={Boolean(errors[`${prefix}.username`])}
            className="sm:max-w-72"
          />
        </Field>
      )}

      {auth.type !== "none" && (
        <Field
          label={t("conn.auth.secretRef")}
          htmlFor={`${prefix}-secret`}
          hint={t("conn.auth.secretHint")}
          error={errors[`${prefix}.secretRef`]}
        >
          <div className="relative sm:max-w-96">
            <ShieldCheck className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id={`${prefix}-secret`}
              value={auth.secretRef}
              placeholder="ETAX_API_KEY"
              autoComplete="off"
              spellCheck={false}
              onChange={(e) => onChange({ ...auth, secretRef: e.target.value.trim() })}
              aria-invalid={Boolean(errors[`${prefix}.secretRef`])}
              className="pl-8 font-mono"
            />
          </div>
        </Field>
      )}
    </Section>
  );
}
