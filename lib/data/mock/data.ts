/**
 * Mock monthly data.
 *
 * Real from the "i-Box Data: JAN - 30 APR 2025" slide: Ai-BOX numbers for Jan-Apr 2025.
 * Invented: all of 2024 (so YoY works) and everything after April 2025.
 *
 * The invented part is generated, not typed: from the last known month it continues up to the
 * CURRENT month with a seeded random walk per metric (`RULES`), so the same numbers appear on every
 * load (server and browser agree) and the mock always reaches today, with no edits needed as time
 * passes. In API mode none of this is used.
 *
 * Shape: data[productId][metricId][year] = 12 monthly values (fewer = no data yet).
 */
type YearSeries = Record<string, number[]>;
type ProductData = Record<string, YearSeries>;

const aiBoxBase: ProductData = {
  "clients.total": {
    "2024": [38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 49, 50],
    "2025": [55, 57, 62, 65],
  },
  "clients.golive": {
    "2024": [3, 3, 2, 2, 1, 1, 1, 1, 1, 1, 2, 1],
    "2025": [5, 3, 6, 4],
  },
  "clients.pending": {
    "2024": [14, 15, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24],
    "2025": [24, 23, 22, 21],
  },
  "etax.clients.live": {
    "2024": [2, 2, 3, 3, 4, 4, 5, 5, 5, 6, 6, 7],
    "2025": [11, 12, 14, 16],
  },
  "etax.clients.waiting": {
    "2024": [5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10],
    "2025": [10, 9, 9, 8],
  },
  "etax.clients.new": {
    "2024": [0, 0, 1, 0, 1, 0, 1, 0, 0, 1, 0, 1],
    "2025": [4, 1, 2, 2],
  },
  "etax.transactions": {
    "2024": [140_000, 155_000, 160_000, 171_000, 180_000, 195_000, 210_000, 230_000, 245_000, 260_000, 280_000, 300_000],
    "2025": [321_000, 401_000, 351_000, 322_000],
  },
  "vrt.clients.live": {
    "2024": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    "2025": [1, 1, 1, 1],
  },
  "vrt.clients.waiting": {
    "2024": [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1],
    "2025": [1, 1, 1, 1],
  },
  "vrt.clients.new": {
    "2024": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    "2025": [1, 0, 0, 0],
  },
  "vrt.transactions": {
    "2024": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    "2025": [1_433, 6_595, 5_916, 6_044],
  },
  "doc2sign.clients.live": {
    "2024": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    "2025": [0, 0, 2, 2],
  },
  "doc2sign.clients.waiting": {
    "2024": [0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1],
    "2025": [1, 1, 1, 1],
  },
  "doc2sign.clients.new": {
    "2024": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    "2025": [0, 0, 3, 0],
  },
  "doc2sign.users": {
    "2024": [0, 0, 0, 0, 0, 0, 0, 0, 0, 12, 25, 40],
    "2025": [60, 95, 120, 141],
  },
  "doc2sign.envelopes": {
    "2024": [0, 0, 0, 0, 0, 0, 0, 0, 0, 40, 85, 130],
    "2025": [243, 181, 199, 180],
  },
  "doc2sign.files": {
    "2024": [0, 0, 0, 0, 0, 0, 0, 0, 0, 8, 15, 22],
    "2025": [30, 28, 31, 28],
  },
};

/** Deterministic pseudo-random growth so the sample product looks alive. */
function growth(start: number, step: number, months: number, wobble: number): number[] {
  return Array.from({ length: months }, (_, i) =>
    Math.round(start + step * i + Math.sin(i * 1.7) * wobble),
  );
}

const pad = (n: number) => String(n).padStart(2, "0");
const NOW = new Date();
const NOW_YEAR = NOW.getFullYear();
const NOW_MONTH = NOW.getMonth() + 1;

/** Today as "YYYY-MM-DD" (local). The mock's data runs to the end of this month. */
export const MOCK_DATA_END = `${NOW_YEAR}-${pad(NOW_MONTH)}-${pad(NOW.getDate())}`;

/** Splits a list of consecutive monthly values starting in January of `startYear` by year. */
function splitByYear(startYear: number, values: number[]): YearSeries {
  const out: YearSeries = {};
  values.forEach((v, i) => {
    const y = String(startYear + Math.floor(i / 12));
    (out[y] ??= []).push(v);
  });
  return out;
}

/** Small seeded generator (same seed, same numbers; no Math.random). */
function seeded(seed: string): () => number {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

/**
 * How a metric continues after its last known month.
 *  walk  - a running count that only goes up (clients live, users): + step, +/- noise, never down
 *  level - hovers inside [min, max] (clients waiting): drift, +/- noise
 *  count - a small count per month (new clients): mean, +/- noise, never below 0
 *  grow  - a volume that grows by a percentage per month (transactions, envelopes)
 */
type Rule =
  | { kind: "walk"; step: number; noise: number }
  | { kind: "level"; min: number; max: number; drift: number; noise: number }
  | { kind: "count"; mean: number; noise: number }
  | { kind: "grow"; rate: number; noise: number };

const RULES: Record<string, Rule> = {
  "clients.total": { kind: "walk", step: 2.4, noise: 1.6 },
  "clients.golive": { kind: "count", mean: 3, noise: 3 },
  "clients.pending": { kind: "level", min: 10, max: 30, drift: 0, noise: 3 },
  "etax.clients.live": { kind: "walk", step: 1.1, noise: 1.2 },
  "etax.clients.waiting": { kind: "level", min: 4, max: 12, drift: 0, noise: 2 },
  "etax.clients.new": { kind: "count", mean: 1.5, noise: 1.5 },
  "etax.transactions": { kind: "grow", rate: 0.018, noise: 0.12 },
  "vrt.clients.live": { kind: "walk", step: 0.4, noise: 0.8 },
  "vrt.clients.waiting": { kind: "level", min: 0, max: 4, drift: 0, noise: 1.2 },
  "vrt.clients.new": { kind: "count", mean: 0.5, noise: 0.8 },
  "vrt.transactions": { kind: "grow", rate: 0.03, noise: 0.18 },
  "doc2sign.clients.live": { kind: "walk", step: 0.3, noise: 0.7 },
  "doc2sign.clients.waiting": { kind: "level", min: 0, max: 4, drift: 0, noise: 1.2 },
  "doc2sign.clients.new": { kind: "count", mean: 0.8, noise: 1.1 },
  "doc2sign.users": { kind: "walk", step: 14, noise: 10 },
  "doc2sign.envelopes": { kind: "grow", rate: 0.025, noise: 0.15 },
  "doc2sign.files": { kind: "grow", rate: 0.02, noise: 0.15 },
};

function nextValue(prev: number, rule: Rule, rand: () => number): number {
  const jitter = (rand() - 0.5) * 2; // -1..1
  switch (rule.kind) {
    case "walk":
      return prev + Math.max(0, Math.round(rule.step + jitter * rule.noise));
    case "level":
      return Math.min(rule.max, Math.max(rule.min, Math.round(prev + rule.drift + jitter * rule.noise)));
    case "count":
      return Math.max(0, Math.round(rule.mean + jitter * rule.noise));
    case "grow":
      return Math.round(prev * (1 + rule.rate + jitter * rule.noise));
  }
}

/** Continues every metric from its last known month to the current month. `base` runs from January of `startYear`. */
function extendToToday(base: ProductData, startYear: number): ProductData {
  const wanted = (NOW_YEAR - startYear) * 12 + NOW_MONTH;
  const out: ProductData = {};
  for (const [metricId, byYear] of Object.entries(base)) {
    const flat = Object.keys(byYear)
      .sort()
      .flatMap((y) => byYear[y]);
    const rule = RULES[metricId];
    const rand = seeded(metricId);
    while (flat.length < wanted) flat.push(rule ? nextValue(flat[flat.length - 1], rule, rand) : flat[flat.length - 1]);
    out[metricId] = splitByYear(startYear, flat);
  }
  return out;
}

const sampleSaas: ProductData = {
  "accounts.active": { "2024": growth(800, 45, 12, 20), ...splitByYear(2025, growth(1350, 60, (NOW_YEAR - 2025) * 12 + NOW_MONTH, 25)) },
  "accounts.signups": { "2024": growth(60, 4, 12, 12), ...splitByYear(2025, growth(110, 6, (NOW_YEAR - 2025) * 12 + NOW_MONTH, 15)) },
  "usage.api_calls": { "2024": growth(90_000, 7_000, 12, 9_000), ...splitByYear(2025, growth(180_000, 9_000, (NOW_YEAR - 2025) * 12 + NOW_MONTH, 12_000)) },
};

export const mockData: Record<string, ProductData> = {
  "ai-box": extendToToday(aiBoxBase, 2024),
  "sample-saas": sampleSaas,
};

/**
 * Sample numbers for a metric of a workspace created in the app: seeded by "<productId>:<metricId>" so a
 * metric always shows the same series. It runs from January 2024 to the current month. A stock (a level) walks
 * upward; a flow (a count per month) grows a little each month. Only the mock uses this; real data comes from the
 * data source of the workspace.
 */
const generated = new Map<string, YearSeries>();

export function generatedSeries(productId: string, metricId: string, kind: "flow" | "stock"): YearSeries {
  const key = `${productId}:${metricId}`;
  const hit = generated.get(key);
  if (hit) return hit;
  const rand = seeded(key);
  const months = (NOW_YEAR - 2024) * 12 + NOW_MONTH;
  const flat: number[] = [];
  const start = kind === "stock" ? 40 + Math.round(rand() * 400) : 8 + Math.round(rand() * 60);
  const rule: Rule = kind === "stock" ? { kind: "walk", step: start * 0.04, noise: start * 0.03 } : { kind: "grow", rate: 0.02, noise: 0.16 };
  for (let i = 0; i < months; i++) flat.push(i === 0 ? start : nextValue(flat[i - 1], rule, rand));
  const out = splitByYear(2024, flat);
  generated.set(key, out);
  return out;
}
