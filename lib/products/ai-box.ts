import type { MetricDef, Product } from "./types";

/**
 * Metrics that read the sample Excel file instead of using built-in numbers: each one combines columns of the
 * "All data" sheet (lib/data/mock/samples.ts), so their numbers always agree with the metrics above. They show
 * how a metric is made from Excel columns (add, subtract, average, percent) and what the Metrics tab does with them.
 */
const fromExcel = (
  id: string,
  label: MetricDef["label"],
  kind: MetricDef["kind"],
  unit: MetricDef["unit"],
  valueColumns: string[],
  combine: "sum" | "subtract" | "average" | "percent",
): MetricDef => ({
  id,
  label,
  group: "All services",
  kind,
  defaultAggregation: kind === "flow" ? "sum" : "latest",
  unit,
  source: { type: "excel", sheet: "All data", range: "", periodColumn: "Month", valueColumns, combine },
});

/**
 * Ai-BOX metric catalogue (the starting set; people edit it on the Metrics tab and the changes are saved apart from the code).
 * Metric ids are the contract with the backend: the API must accept these ids
 * (see docs/API-CONTRACT.md). Add a metric here and it appears in the widget picker.
 */
export const aiBox: Product = {
  id: "ai-box",
  name: "Ai-BOX",
  logo: {
    light: "/brand/logo-ai-box.svg",
    dark: "/brand/logo-ai-box-white.svg",
    width: 2782,
    height: 660,
  },
  tagline: {
    th: "แพลตฟอร์มดิจิทัลทรานส์ฟอร์เมชันที่เชื่อถือได้",
    en: "The trusted digital transformation platform",
  },
  metrics: [
    // Platform-wide
    { id: "clients.total", group: "Platform", kind: "stock", defaultAggregation: "latest",
      label: { th: "ลูกค้าทั้งหมด", en: "Total clients" }, unit: { th: "ราย", en: "clients" } },
    { id: "clients.golive", group: "Platform", kind: "flow", defaultAggregation: "sum",
      label: { th: "ลูกค้า Go-live ใหม่", en: "New go-live clients" }, unit: { th: "ราย", en: "clients" } },
    { id: "clients.pending", group: "Platform", kind: "stock", defaultAggregation: "latest",
      label: { th: "ลูกค้ารอ Go-live", en: "Pending go-live" }, unit: { th: "ราย", en: "clients" } },

    // E-TAX
    { id: "etax.clients.live", group: "E-TAX", kind: "stock", defaultAggregation: "latest",
      label: { th: "E-TAX ลูกค้าที่ Go-live", en: "E-TAX live clients" }, unit: { th: "ราย", en: "clients" } },
    { id: "etax.clients.waiting", group: "E-TAX", kind: "stock", defaultAggregation: "latest",
      label: { th: "E-TAX รอ on-board", en: "E-TAX waiting on-board" }, unit: { th: "ราย", en: "clients" } },
    { id: "etax.clients.new", group: "E-TAX", kind: "flow", defaultAggregation: "sum",
      label: { th: "E-TAX ลูกค้าใหม่", en: "E-TAX new clients" }, unit: { th: "ราย", en: "clients" } },
    { id: "etax.transactions", group: "E-TAX", kind: "flow", defaultAggregation: "sum",
      label: { th: "E-TAX ธุรกรรม", en: "E-TAX transactions" }, unit: { th: "รายการ", en: "txn" } },

    // VRT (VAT Refund for Tourists)
    { id: "vrt.clients.live", group: "VRT", kind: "stock", defaultAggregation: "latest",
      label: { th: "VRT ลูกค้าที่ Go-live", en: "VRT live clients" }, unit: { th: "ราย", en: "clients" } },
    { id: "vrt.clients.waiting", group: "VRT", kind: "stock", defaultAggregation: "latest",
      label: { th: "VRT รอ on-board", en: "VRT waiting on-board" }, unit: { th: "ราย", en: "clients" } },
    { id: "vrt.clients.new", group: "VRT", kind: "flow", defaultAggregation: "sum",
      label: { th: "VRT ลูกค้าใหม่", en: "VRT new clients" }, unit: { th: "ราย", en: "clients" } },
    { id: "vrt.transactions", group: "VRT", kind: "flow", defaultAggregation: "sum",
      label: { th: "VRT ธุรกรรม", en: "VRT transactions" }, unit: { th: "รายการ", en: "txn" } },

    // Doc2Sign / Drive
    { id: "doc2sign.clients.live", group: "Doc2Sign", kind: "stock", defaultAggregation: "latest",
      label: { th: "Doc2Sign ลูกค้าที่ Go-live", en: "Doc2Sign live clients" }, unit: { th: "ราย", en: "clients" } },
    { id: "doc2sign.clients.waiting", group: "Doc2Sign", kind: "stock", defaultAggregation: "latest",
      label: { th: "Doc2Sign รอ on-board", en: "Doc2Sign waiting on-board" }, unit: { th: "ราย", en: "clients" } },
    { id: "doc2sign.clients.new", group: "Doc2Sign", kind: "flow", defaultAggregation: "sum",
      label: { th: "Doc2Sign ลูกค้าใหม่", en: "Doc2Sign new clients" }, unit: { th: "ราย", en: "clients" } },
    { id: "doc2sign.users", group: "Doc2Sign", kind: "stock", defaultAggregation: "latest",
      label: { th: "Doc2Sign ผู้ใช้งาน", en: "Doc2Sign users" }, unit: { th: "คน", en: "users" } },
    { id: "doc2sign.envelopes", group: "Doc2Sign", kind: "flow", defaultAggregation: "sum",
      label: { th: "Doc2Sign ซองเอกสาร", en: "Doc2Sign envelopes" }, unit: { th: "ซอง", en: "envelopes" } },
    { id: "doc2sign.files", group: "Doc2Sign", kind: "flow", defaultAggregation: "sum",
      label: { th: "Drive ไฟล์", en: "Drive files" }, unit: { th: "ไฟล์", en: "files" } },

    // All services: read from the sample Excel file ("All data" sheet), combining columns
    fromExcel("all.clients.live", { th: "ลูกค้า Go-live ทุกบริการ", en: "Live clients, all services" }, "stock",
      { th: "ราย", en: "clients" }, ["E-TAX live clients", "VRT live clients", "Doc2Sign live clients"], "sum"),
    fromExcel("all.clients.waiting", { th: "ลูกค้ารอ on-board ทุกบริการ", en: "Waiting on-board, all services" }, "stock",
      { th: "ราย", en: "clients" }, ["E-TAX waiting on-board", "VRT waiting on-board", "Doc2Sign waiting on-board"], "sum"),
    fromExcel("all.transactions", { th: "ธุรกรรมทุกบริการ", en: "Transactions, all services" }, "flow",
      { th: "รายการ", en: "txn" }, ["E-TAX transactions", "VRT transactions", "Doc2Sign envelopes"], "sum"),
    fromExcel("all.clients.notlive", { th: "ลูกค้าที่ยังไม่ Go-live", en: "Clients not live yet" }, "stock",
      { th: "ราย", en: "clients" }, ["Total clients", "E-TAX live clients", "VRT live clients", "Doc2Sign live clients"], "subtract"),
    fromExcel("all.transactions.avg", { th: "ธุรกรรมเฉลี่ยต่อบริการ", en: "Average transactions per service" }, "flow",
      { th: "รายการ", en: "txn" }, ["E-TAX transactions", "VRT transactions", "Doc2Sign envelopes"], "average"),
    fromExcel("etax.waiting.share", { th: "E-TAX รอ on-board เทียบกับ Go-live", en: "E-TAX waiting vs live" }, "stock",
      { th: "%", en: "%" }, ["E-TAX waiting on-board", "E-TAX live clients"], "percent"),
  ],
};
