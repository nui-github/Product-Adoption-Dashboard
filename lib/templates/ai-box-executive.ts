import type { Widget } from "@/lib/schema/dashboard";
import { newId } from "@/lib/id";

type Def = Omit<Widget, "id" | "source" | "display"> & {
  metrics: string[];
  aggregation?: Widget["source"]["aggregation"];
  display?: Partial<Widget["display"]>;
};

const kpi = (d: Def): Widget => ({
  id: newId(),
  type: d.type,
  title: d.title,
  layout: d.layout,
  source: { productId: "ai-box", metricIds: d.metrics, aggregation: d.aggregation ?? "sum" },
  display: {
    variant: "sky",
    format: "compact",
    compare: ["none"],
    showPlan: d.type !== "kpi",
    showValues: true,
    ...d.display,
  },
});

/** Recreates the "i-Box Data: JAN – 30 APR 2025" slide as an editable dashboard. */
export function aiBoxExecutiveWidgets(): Widget[] {
  return [
    // Row 1 — headline numbers
    kpi({ type: "kpi", metrics: ["clients.total"], aggregation: "latest",
      title: { th: "ลูกค้าทั้งหมด", en: "Total clients" },
      layout: { x: 0, y: 0, w: 2, h: 6 },
      display: { variant: "navy", format: "full", compare: ["yoy"], caption: { th: "สิ้นปี 2024 = 50", en: "End of 2024 = 50" } } }),
    kpi({ type: "kpi", metrics: ["clients.golive"],
      title: { th: "Go-live ปี 2025", en: "2025 go-live" },
      layout: { x: 2, y: 0, w: 2, h: 6 },
      display: { variant: "navy", format: "full", compare: ["yoy"] } }),
    kpi({ type: "kpi", metrics: ["clients.pending"], aggregation: "latest",
      title: { th: "รอ Go-live", en: "Pending go-live" },
      layout: { x: 4, y: 0, w: 4, h: 6 },
      display: { variant: "navy", format: "full", compare: ["mom"],
        caption: { th: "ลูกค้าปัจจุบัน + ใหม่ รวม 86 ราย", en: "Current + new: 86 clients" } } }),

    // Row 2 — E-TAX
    kpi({ type: "kpi", metrics: ["etax.clients.live"], aggregation: "latest",
      title: { th: "E-TAX ลูกค้า Go-live", en: "E-TAX clients live" },
      layout: { x: 0, y: 6, w: 2, h: 4 }, display: { format: "full" } }),
    kpi({ type: "kpi", metrics: ["etax.clients.waiting"], aggregation: "latest",
      title: { th: "E-TAX รอ on-board", en: "E-TAX waiting on-board" },
      layout: { x: 2, y: 6, w: 2, h: 4 }, display: { format: "full" } }),
    kpi({ type: "kpi", metrics: ["etax.transactions"],
      title: { th: "E-TAX ธุรกรรม (ล้าน)", en: "E-TAX transactions (million)" },
      layout: { x: 4, y: 6, w: 4, h: 4 }, display: { format: "million", compare: ["yoy", "mom"] } }),

    // Row 3 — VRT
    kpi({ type: "kpi", metrics: ["vrt.clients.live"], aggregation: "latest",
      title: { th: "VRT ลูกค้า Go-live", en: "VRT clients live" },
      layout: { x: 0, y: 10, w: 2, h: 4 }, display: { format: "full" } }),
    kpi({ type: "kpi", metrics: ["vrt.clients.waiting"], aggregation: "latest",
      title: { th: "VRT รอ on-board", en: "VRT waiting on-board" },
      layout: { x: 2, y: 10, w: 2, h: 4 }, display: { format: "full" } }),
    kpi({ type: "kpi", metrics: ["vrt.transactions"],
      title: { th: "VRT ธุรกรรม", en: "VRT transactions" },
      layout: { x: 4, y: 10, w: 4, h: 4 }, display: { compare: ["mom"] } }),

    // Row 4 — Doc2Sign / Drive
    kpi({ type: "kpi", metrics: ["doc2sign.clients.live"], aggregation: "latest",
      title: { th: "Doc2Sign ลูกค้า Go-live", en: "Doc2Sign clients live" },
      layout: { x: 0, y: 14, w: 2, h: 4 }, display: { variant: "mint", format: "full" } }),
    kpi({ type: "kpi", metrics: ["doc2sign.clients.waiting"], aggregation: "latest",
      title: { th: "Doc2Sign รอ on-board", en: "Doc2Sign waiting on-board" },
      layout: { x: 2, y: 14, w: 2, h: 4 }, display: { variant: "mint", format: "full" } }),
    kpi({ type: "kpi", metrics: ["doc2sign.users"], aggregation: "latest",
      title: { th: "ผู้ใช้งาน", en: "Users" },
      layout: { x: 4, y: 14, w: 2, h: 4 }, display: { variant: "mint", format: "full" } }),
    kpi({ type: "kpi", metrics: ["doc2sign.envelopes"],
      title: { th: "ซองเอกสาร", en: "Envelopes" },
      layout: { x: 6, y: 14, w: 2, h: 4 }, display: { variant: "mint", format: "full" } }),

    // Right column — trends
    kpi({ type: "line", metrics: ["etax.clients.new", "vrt.clients.new", "doc2sign.clients.new"],
      title: { th: "การ adopt ของลูกค้า", en: "Client adoption" },
      layout: { x: 8, y: 0, w: 4, h: 5 }, display: { variant: "plain", showValues: false } }),
    kpi({ type: "line", metrics: ["etax.transactions"],
      title: { th: "ธุรกรรม E-TAX", en: "E-TAX transactions" },
      layout: { x: 8, y: 5, w: 4, h: 5 }, display: { variant: "plain" } }),
    kpi({ type: "area", metrics: ["vrt.transactions"],
      title: { th: "ธุรกรรม VRT", en: "VRT transactions" },
      layout: { x: 8, y: 10, w: 4, h: 4 }, display: { variant: "plain" } }),
    kpi({ type: "line", metrics: ["doc2sign.envelopes"],
      title: { th: "การใช้ซองเอกสาร", en: "Envelope usage" },
      layout: { x: 8, y: 14, w: 4, h: 4 }, display: { variant: "plain" } }),
  ];
}
