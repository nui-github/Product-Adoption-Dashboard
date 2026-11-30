import { MOCK_DATA_END } from "@/lib/data/mock/data";
import { newId } from "@/lib/id";
import { getProduct } from "@/lib/products/registry";
import { Dashboard, DashboardList } from "@/lib/schema/dashboard";
import { getTemplate } from "@/lib/templates";
import type { DashboardRepository } from "./types";

const KEY = "aibox-adoption:dashboards:v1";

function readAll(): Dashboard[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = DashboardList.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
}

function writeAll(list: Dashboard[]) {
  window.localStorage.setItem(KEY, JSON.stringify(list));
}

/** First visit: give each product one ready-made dashboard so the page is never empty. */
function seed(productId: string): Dashboard | null {
  const product = getProduct(productId);
  const template = getTemplate("executive");
  if (!product || !template) return null;
  const now = new Date().toISOString();
  return {
    id: newId(),
    productId,
    name: { th: "ภาพรวมการใช้งาน", en: "Adoption overview" },
    templateId: template.id,
    dateRange: { from: `${MOCK_DATA_END.slice(0, 4)}-01-01`, to: MOCK_DATA_END },
    // The confidentiality line belongs to the built-in report; a workspace created in the app starts without one.
    footer: product.custom ? "" : "CONFIDENTIAL : NETBAY PUBLIC COMPANY LIMITED",
    widgets: template.build(product),
    createdAt: now,
    updatedAt: now,
  };
}

const SEEDED_KEY = "aibox-adoption:seeded:v1";

export const localStorageRepository: DashboardRepository = {
  async list(productId) {
    let all = readAll();
    const seeded: string[] = JSON.parse(window.localStorage.getItem(SEEDED_KEY) ?? "[]");
    if (!seeded.includes(productId)) {
      const d = seed(productId);
      if (d) {
        all = [...all, d];
        writeAll(all);
      }
      window.localStorage.setItem(SEEDED_KEY, JSON.stringify([...seeded, productId]));
    }
    return all
      .filter((d) => d.productId === productId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  },

  async get(id) {
    return readAll().find((d) => d.id === id) ?? null;
  },

  async save(dashboard) {
    const next = { ...dashboard, updatedAt: new Date().toISOString() };
    const all = readAll();
    const i = all.findIndex((d) => d.id === next.id);
    if (i >= 0) all[i] = next;
    else all.push(next);
    writeAll(all);
    return next;
  },

  async remove(id) {
    writeAll(readAll().filter((d) => d.id !== id));
  },
};
