import type { Mapping, ProductConnection } from "@/lib/schema/connection";

export const defaultMapping = (): Mapping => ({
  dataPath: "data",
  periodField: "month",
  valueField: "value",
  metricKeys: {},
});

/** Delegated Microsoft Graph permissions the Excel source asks for (least privilege for reading). */
export const EXCEL_SCOPES = ["Files.Read", "User.Read", "offline_access"] as const;

/**
 * A fresh setting: Mock is active. REST is pre-filled with example.com values so the form and
 * the simulated test show something sensible right away. They are examples, not a real endpoint.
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
    excel: {
      account: null,
      fileUrl: "",
      fileName: "",
      sheet: "Data",
      range: "",
      periodColumn: "Month",
      metricColumns: {},
      columns: [],
    },
  };
}
