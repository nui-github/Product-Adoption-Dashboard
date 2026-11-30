"use client";

import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { ConnectionErrors } from "@/lib/connections/validate";
import { useI18n } from "@/lib/i18n/provider";
import type { Product } from "@/lib/products/registry";
import type { RestConfig } from "@/lib/schema/connection";
import { AuthFields } from "./auth-fields";
import { Field, Section } from "./field";
import { KeyValueList } from "./key-value-list";
import { MappingFields } from "./mapping-fields";

export function RestForm({
  value,
  onChange,
  errors,
  product,
}: {
  value: RestConfig;
  onChange(next: RestConfig): void;
  errors: ConnectionErrors;
  product: Product;
}) {
  const { t } = useI18n();
  const patch = (p: Partial<RestConfig>) => onChange({ ...value, ...p });

  return (
    <div className="grid gap-4">
      <Section title={t("conn.section.request")}>
        <div className="grid gap-4 sm:grid-cols-[auto_1fr]">
          <Field label={t("conn.method")}>
            <ToggleGroup
              variant="outline"
              spacing={0}
              value={[value.method]}
              onValueChange={(v) => v[0] && patch({ method: v[0] as RestConfig["method"] })}
            >
              <ToggleGroupItem value="GET" className="px-4 font-mono">
                GET
              </ToggleGroupItem>
              <ToggleGroupItem value="POST" className="px-4 font-mono">
                POST
              </ToggleGroupItem>
            </ToggleGroup>
          </Field>
          <Field label={t("conn.url")} htmlFor="rest-url" hint={t("conn.placeholders")} error={errors["rest.url"]}>
            <Input
              id="rest-url"
              value={value.url}
              placeholder="https://api.example.com/v1/…"
              onChange={(e) => patch({ url: e.target.value.trim() })}
              aria-invalid={Boolean(errors["rest.url"])}
              spellCheck={false}
              className="font-mono text-xs"
            />
          </Field>
        </div>
        <KeyValueList label={t("conn.query")} items={value.query} onChange={(query) => patch({ query })} />
        <KeyValueList label={t("conn.headers")} items={value.headers} onChange={(headers) => patch({ headers })} warnSecrets />
        {value.method === "POST" && (
          <Field label={t("conn.body")} htmlFor="rest-body" error={errors["rest.body"]}>
            <Textarea
              id="rest-body"
              rows={5}
              value={value.body}
              placeholder={'{ "metric": "{metric}", "from": "{fromMonth}", "to": "{toMonth}" }'}
              onChange={(e) => patch({ body: e.target.value })}
              aria-invalid={Boolean(errors["rest.body"])}
              spellCheck={false}
              className="font-mono text-xs"
            />
          </Field>
        )}
      </Section>

      <AuthFields auth={value.auth} onChange={(auth) => patch({ auth })} errors={errors} prefix="rest.auth" />
      <MappingFields mapping={value.mapping} onChange={(mapping) => patch({ mapping })} errors={errors} prefix="rest" product={product} />
    </div>
  );
}
