import type { Product } from "./types";

/**
 * Example of a second product. It shows the dashboard is not tied to Ai-BOX:
 * register a Product with its own metrics and every page works for it.
 * Delete this file (and its entry in registry.ts) when a real second product arrives.
 */
export const sampleSaas: Product = {
  id: "sample-saas",
  name: "Sample SaaS",
  tagline: { th: "ตัวอย่าง product ที่สอง", en: "Example second product" },
  metrics: [
    { id: "accounts.active", group: "Accounts", kind: "stock", defaultAggregation: "latest",
      label: { th: "บัญชีที่ใช้งาน", en: "Active accounts" }, unit: { th: "บัญชี", en: "accounts" } },
    { id: "accounts.signups", group: "Accounts", kind: "flow", defaultAggregation: "sum",
      label: { th: "สมัครใหม่", en: "Sign-ups" }, unit: { th: "บัญชี", en: "accounts" } },
    { id: "usage.api_calls", group: "Usage", kind: "flow", defaultAggregation: "sum",
      label: { th: "API calls", en: "API calls" }, unit: { th: "ครั้ง", en: "calls" } },
  ],
};
