/**
 * Mock monthly data. Ai-BOX numbers for Jan–Apr 2025 are taken from the
 * "i-Box Data: JAN – 30 APR 2025" slide so the first preview matches it.
 * 2024 numbers are invented so YoY can be shown.
 *
 * Shape: data[productId][metricId][year] = 12 monthly values (shorter = no data yet).
 */
type YearSeries = Record<string, number[]>;
type ProductData = Record<string, YearSeries>;

const aiBox: ProductData = {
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

const sampleSaas: ProductData = {
  "accounts.active": { "2024": growth(800, 45, 12, 20), "2025": growth(1350, 60, 4, 25) },
  "accounts.signups": { "2024": growth(60, 4, 12, 12), "2025": growth(110, 6, 4, 15) },
  "usage.api_calls": { "2024": growth(90_000, 7_000, 12, 9_000), "2025": growth(180_000, 9_000, 4, 12_000) },
};

export const mockData: Record<string, ProductData> = {
  "ai-box": aiBox,
  "sample-saas": sampleSaas,
};

/** Last month that has mock data. Used for the default date range. */
export const MOCK_DATA_END = "2025-04-30";
