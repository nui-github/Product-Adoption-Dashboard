import { isProductIdTaken } from "@/lib/products/registry";
import { newId } from "@/lib/id";
import { slugify, type MetricDefInput } from "@/lib/schema/workspace";

/** Metrics a new workspace can start with ("Basic set"). Each can be renamed or removed afterwards. */
export const GENERIC_METRICS: MetricDefInput[] = [
  { id: "users.total", group: "Users", kind: "stock", defaultAggregation: "latest",
    label: { th: "ผู้ใช้ทั้งหมด", en: "Total users" }, unit: { th: "คน", en: "users" } },
  { id: "users.active", group: "Users", kind: "stock", defaultAggregation: "latest",
    label: { th: "ผู้ใช้ที่ใช้งานอยู่", en: "Active users" }, unit: { th: "คน", en: "users" } },
  { id: "users.new", group: "Users", kind: "flow", defaultAggregation: "sum",
    label: { th: "ผู้ใช้ใหม่", en: "New users" }, unit: { th: "คน", en: "users" } },
  { id: "usage.transactions", group: "Usage", kind: "flow", defaultAggregation: "sum",
    label: { th: "ธุรกรรม", en: "Transactions" }, unit: { th: "รายการ", en: "txn" } },
  { id: "usage.sessions", group: "Usage", kind: "flow", defaultAggregation: "sum",
    label: { th: "จำนวนครั้งที่เข้าใช้", en: "Sessions" }, unit: { th: "ครั้ง", en: "sessions" } },
];

/** A free URL id for a new workspace: the name as a slug, or a short random id when the name has no latin letters. */
export function newWorkspaceId(name: string): string {
  const base = slugify(name) || `ws-${newId().slice(0, 5)}`;
  let id = base;
  for (let n = 2; isProductIdTaken(id); n++) id = `${base}-${n}`;
  return id;
}

/**
 * An id for a new metric, from its English (or Thai) name: "Active users" -> "active-users".
 * Fixed forever once saved (dashboards and API calls refer to it).
 */
export function newMetricId(label: { th: string; en: string }, taken: string[]): string {
  const base = slugify(label.en) || slugify(label.th) || `metric-${newId().slice(0, 4)}`;
  let id = base;
  for (let n = 2; taken.includes(id); n++) id = `${base}-${n}`;
  return id;
}

export const ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,39}$/;
