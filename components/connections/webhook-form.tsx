"use client";

import { useEffect, useState } from "react";
import { Check, Copy, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { webhookEndpoint, webhookPayload } from "@/lib/connections/test-connection";
import type { ConnectionErrors } from "@/lib/connections/validate";
import { useI18n } from "@/lib/i18n/provider";
import type { Product } from "@/lib/products/registry";
import type { WebhookConfig } from "@/lib/schema/connection";
import { Field, Section } from "./field";

function CopyBlock({ label, text }: { label: string; text: string }) {
  const { t } = useI18n();
  const [done, setDone] = useState(false);
  return (
    <div className="grid gap-1.5">
      <div className="flex items-center justify-between">
        <p className="text-sm leading-none font-medium">{label}</p>
        <Button
          variant="ghost"
          size="xs"
          onClick={async () => {
            await navigator.clipboard.writeText(text);
            setDone(true);
            setTimeout(() => setDone(false), 1500);
          }}
        >
          {done ? <Check /> : <Copy />} {done ? t("conn.copied") : t("conn.copy")}
        </Button>
      </div>
      <pre className="overflow-x-auto rounded-lg border bg-muted/50 p-3 font-mono text-xs leading-relaxed">{text}</pre>
    </div>
  );
}

/** This app RECEIVES numbers: it gives the other system an endpoint, a signature header and a payload shape. */
export function WebhookForm({
  value,
  onChange,
  errors,
  product,
}: {
  value: WebhookConfig;
  onChange(next: WebhookConfig): void;
  errors: ConnectionErrors;
  product: Product;
}) {
  const { t } = useI18n();
  const [origin, setOrigin] = useState("https://your-domain");
  useEffect(() => setOrigin(window.location.origin), []);
  const patch = (p: Partial<WebhookConfig>) => onChange({ ...value, ...p });

  const endpoint = webhookEndpoint(origin, product.id);
  const example = product.metrics[0]?.id ?? "metric.id";
  const payload = webhookPayload(example, [{ period: "2025-04", value: 322000 }]);

  return (
    <div className="grid gap-4">
      <Section title={t("conn.section.request")}>
        <CopyBlock label={t("conn.webhook.endpoint")} text={endpoint} />
        <p className="-mt-2 text-xs text-muted-foreground">{t("conn.webhook.notLive")}</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("conn.webhook.sigHeader")} htmlFor="wh-header" error={errors["webhook.signatureHeader"]}>
            <Input
              id="wh-header"
              value={value.signatureHeader}
              onChange={(e) => patch({ signatureHeader: e.target.value.trim() })}
              aria-invalid={Boolean(errors["webhook.signatureHeader"])}
              className="font-mono"
            />
          </Field>
          <Field
            label={t("conn.webhook.secretRef")}
            htmlFor="wh-secret"
            hint={t("conn.auth.secretHint")}
            error={errors["webhook.secretRef"]}
          >
            <div className="relative">
              <ShieldCheck className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="wh-secret"
                value={value.secretRef}
                placeholder="INGEST_SIGNING_SECRET"
                autoComplete="off"
                spellCheck={false}
                onChange={(e) => patch({ secretRef: e.target.value.trim() })}
                aria-invalid={Boolean(errors["webhook.secretRef"])}
                className="pl-8 font-mono"
              />
            </div>
          </Field>
        </div>
      </Section>
      <Section title={t("conn.webhook.payload")}>
        <CopyBlock label={t("conn.webhook.payload")} text={payload} />
      </Section>
    </div>
  );
}
