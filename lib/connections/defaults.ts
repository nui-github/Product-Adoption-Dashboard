import type { Mapping, ProductConnection } from "@/lib/schema/connection";

export const defaultMapping = (): Mapping => ({
  dataPath: "data",
  periodField: "month",
  valueField: "value",
  metricKeys: {},
});

/**
 * A fresh setting: Mock is active. REST and GraphQL are pre-filled with example.com
 * values so the form and the simulated test show something sensible right away.
 * They are examples, not real endpoints.
 */
export function defaultConnection(productId: string): ProductConnection {
  return {
    productId,
    active: "mock",
    updatedAt: "",
    rest: {
      url: "https://api.example.com/v1/products/{productId}/metrics/{metric}/series",
      method: "GET",
      query: [
        { key: "from", value: "{fromMonth}" },
        { key: "to", value: "{toMonth}" },
        { key: "interval", value: "month" },
      ],
      headers: [],
      body: "",
      auth: { type: "bearer", headerName: "X-API-Key", username: "", secretRef: "" },
      mapping: defaultMapping(),
    },
    graphql: {
      url: "https://api.example.com/graphql",
      query:
        "query Series($product: String!, $metric: String!, $from: String!, $to: String!) {\n  series(product: $product, metric: $metric, from: $from, to: $to) {\n    month\n    value\n  }\n}",
      variables: '{\n  "product": "{productId}",\n  "metric": "{metric}",\n  "from": "{fromMonth}",\n  "to": "{toMonth}"\n}',
      headers: [],
      auth: { type: "bearer", headerName: "X-API-Key", username: "", secretRef: "" },
      mapping: { ...defaultMapping(), dataPath: "data.series" },
    },
    file: {
      kind: "upload",
      fileName: "",
      sheetUrl: "",
      columns: [],
      rowCount: 0,
      periodColumn: "month",
      metricColumns: {},
    },
    webhook: { signatureHeader: "X-Signature", secretRef: "" },
  };
}
