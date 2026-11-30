import type { Product } from "./types";

/**
 * Ai-BOX metric catalogue.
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
  ],
};
