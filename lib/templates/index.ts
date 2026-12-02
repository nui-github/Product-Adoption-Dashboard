/**
 * Layout templates offered when a manager creates a dashboard.
 * A template returns ready-made widgets for a product; the manager then edits,
 * moves and resizes them. Add a template by appending to `templates`.
 */
import type { Product } from "@/lib/products/registry";
import type { LocalizedText, Widget } from "@/lib/schema/dashboard";
import { newId } from "@/lib/id";
import { aiBoxExecutiveWidgets } from "./ai-box-executive";

export interface LayoutTemplate {
  id: string;
  name: LocalizedText;
  description: LocalizedText;
  /** Mini wireframe: [x, y, w, h, kind] on a 12-column grid, used for the picker thumbnail. */
  preview: Array<[number, number, number, number, "kpi" | "chart"]>;
  build(product: Product): Widget[];
}

type Slot = Pick<Widget, "type" | "layout"> & { variant?: Widget["display"]["variant"] };

/** Fills slots with the product's metrics: KPI slots take any metric, chart slots prefer flows. */
function fillSlots(product: Product, slots: Slot[]): Widget[] {
  const all = product.metrics;
  if (all.length === 0) return []; // a workspace with no metrics yet starts with an empty dashboard
  const flows = all.filter((m) => m.kind === "flow");
  let k = 0;
  let c = 0;
  return slots.map((slot) => {
    const isChart = slot.type !== "kpi";
    const pool = isChart && flows.length ? flows : all;
    const metric = pool[(isChart ? c++ : k++) % pool.length];
    return {
      id: newId(),
      type: slot.type,
      title: metric.label,
      source: { productId: product.id, metricIds: [metric.id], aggregation: metric.defaultAggregation },
      display: {
        variant: slot.variant ?? (isChart ? "plain" : "sky"),
        format: "compact",
        compare: isChart ? ["none"] : [metric.kind === "flow" ? "mom" : "yoy"],
        showPlan: isChart,
        showValues: true,
        smooth: true,
        stacked: false,
      },
      layout: slot.layout,
    };
  });
}

export const templates: LayoutTemplate[] = [
  {
    id: "executive",
    name: { th: "ภาพรวมผู้บริหาร", en: "Executive overview" },
    description: {
      th: "ตัวเลขสำคัญด้านซ้าย กราฟแนวโน้มด้านขวา เหมือนสไลด์รายงานเดิม",
      en: "Headline numbers on the left, trends on the right, like the existing report slide.",
    },
    preview: [
      [0, 0, 2, 6, "kpi"], [2, 0, 2, 6, "kpi"], [4, 0, 4, 6, "kpi"],
      [0, 6, 4, 4, "kpi"], [4, 6, 4, 4, "kpi"], [0, 10, 4, 4, "kpi"], [4, 10, 4, 4, "kpi"],
      [8, 0, 4, 5, "chart"], [8, 5, 4, 5, "chart"], [8, 10, 4, 4, "chart"],
    ],
    build: (product) => {
      if (product.id === "ai-box") {
        // The slide uses fixed metric ids; a metric someone deleted on the Metrics tab leaves its box out.
        const ids = new Set(product.metrics.map((m) => m.id));
        const kept = aiBoxExecutiveWidgets().filter((w) => w.source?.metricIds.every((id) => ids.has(id)));
        if (kept.length > 0) return kept;
      }
      return fillSlots(product, [
        { type: "kpi", layout: { x: 0, y: 0, w: 4, h: 6 }, variant: "navy" },
        { type: "kpi", layout: { x: 4, y: 0, w: 4, h: 6 }, variant: "navy" },
        { type: "kpi", layout: { x: 0, y: 6, w: 8, h: 5 } },
        { type: "line", layout: { x: 8, y: 0, w: 4, h: 6 } },
        { type: "area", layout: { x: 8, y: 6, w: 4, h: 5 } },
      ]);
    },
  },
  {
    id: "kpi-grid",
    name: { th: "ตาราง KPI", en: "KPI grid" },
    description: {
      th: "กล่องตัวเลข 8 กล่อง เรียง 4 คอลัมน์ อ่านเร็วในหน้าเดียว",
      en: "Eight number tiles in four columns for a one-glance read.",
    },
    preview: Array.from({ length: 8 }, (_, i) => [(i % 4) * 3, Math.floor(i / 4) * 4, 3, 4, "kpi"] as [number, number, number, number, "kpi"]),
    build: (product) =>
      fillSlots(
        product,
        Array.from({ length: 8 }, (_, i) => ({
          type: "kpi" as const,
          layout: { x: (i % 4) * 3, y: Math.floor(i / 4) * 4, w: 3, h: 4 },
          variant: i < 4 ? ("navy" as const) : ("sky" as const),
        })),
      ),
  },
  {
    id: "kpi-trends",
    name: { th: "KPI + แนวโน้ม", en: "KPIs with trends" },
    description: {
      th: "KPI 4 กล่องด้านบน กราฟแนวโน้ม 2 กราฟด้านล่าง",
      en: "Four KPIs on top, two trend charts underneath.",
    },
    preview: [
      [0, 0, 3, 4, "kpi"], [3, 0, 3, 4, "kpi"], [6, 0, 3, 4, "kpi"], [9, 0, 3, 4, "kpi"],
      [0, 4, 6, 7, "chart"], [6, 4, 6, 7, "chart"],
    ],
    build: (product) =>
      fillSlots(product, [
        { type: "kpi", layout: { x: 0, y: 0, w: 3, h: 4 }, variant: "navy" },
        { type: "kpi", layout: { x: 3, y: 0, w: 3, h: 4 } },
        { type: "kpi", layout: { x: 6, y: 0, w: 3, h: 4 } },
        { type: "kpi", layout: { x: 9, y: 0, w: 3, h: 4 } },
        { type: "line", layout: { x: 0, y: 4, w: 6, h: 7 } },
        { type: "area", layout: { x: 6, y: 4, w: 6, h: 7 } },
      ]),
  },
  {
    id: "blank",
    name: { th: "เริ่มจากว่าง", en: "Blank" },
    description: {
      th: "ไม่มีกล่อง เพิ่มเองทีละกล่อง",
      en: "No widgets. Add them one by one.",
    },
    preview: [],
    build: () => [],
  },
];

export function getTemplate(id: string): LayoutTemplate | undefined {
  return templates.find((t) => t.id === id);
}
