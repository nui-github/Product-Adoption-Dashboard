"use client";

import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { ConnectionErrors } from "@/lib/connections/validate";
import { useI18n } from "@/lib/i18n/provider";
import type { Product } from "@/lib/products/registry";
import type { GraphqlConfig } from "@/lib/schema/connection";
import { AuthFields } from "./auth-fields";
import { Field, Section } from "./field";
import { KeyValueList } from "./key-value-list";
import { MappingFields } from "./mapping-fields";

export function GraphqlForm({
  value,
  onChange,
  errors,
  product,
}: {
  value: GraphqlConfig;
  onChange(next: GraphqlConfig): void;
  errors: ConnectionErrors;
  product: Product;
}) {
  const { t } = useI18n();
  const patch = (p: Partial<GraphqlConfig>) => onChange({ ...value, ...p });

  return (
    <div className="grid gap-4">
      <Section title={t("conn.section.request")}>
        <Field label={t("conn.url")} htmlFor="gql-url" error={errors["graphql.url"]}>
          <Input
            id="gql-url"
            value={value.url}
            placeholder="https://api.example.com/graphql"
            onChange={(e) => patch({ url: e.target.value.trim() })}
            aria-invalid={Boolean(errors["graphql.url"])}
            spellCheck={false}
            className="font-mono text-xs"
          />
        </Field>
        <Field label={t("conn.graphql.query")} htmlFor="gql-query" error={errors["graphql.query"]}>
          <Textarea
            id="gql-query"
            rows={8}
            value={value.query}
            onChange={(e) => patch({ query: e.target.value })}
            aria-invalid={Boolean(errors["graphql.query"])}
            spellCheck={false}
            className="font-mono text-xs"
          />
        </Field>
        <Field label={t("conn.graphql.variables")} htmlFor="gql-vars" hint={t("conn.placeholders")} error={errors["graphql.variables"]}>
          <Textarea
            id="gql-vars"
            rows={6}
            value={value.variables}
            onChange={(e) => patch({ variables: e.target.value })}
            aria-invalid={Boolean(errors["graphql.variables"])}
            spellCheck={false}
            className="font-mono text-xs"
          />
        </Field>
        <KeyValueList label={t("conn.headers")} items={value.headers} onChange={(headers) => patch({ headers })} warnSecrets />
      </Section>

      <AuthFields auth={value.auth} onChange={(auth) => patch({ auth })} errors={errors} prefix="graphql.auth" />
      <MappingFields mapping={value.mapping} onChange={(mapping) => patch({ mapping })} errors={errors} prefix="graphql" product={product} />
    </div>
  );
}
