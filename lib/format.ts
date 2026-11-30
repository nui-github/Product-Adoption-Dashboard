import type { NumberFormat } from "@/lib/schema/dashboard";
import type { Locale } from "@/lib/i18n/dictionaries";

const intl = (locale: Locale) => (locale === "th" ? "th-TH" : "en-US");

/** Big-number formatting for KPI tiles and chart labels. */
export function formatNumber(value: number | null, format: NumberFormat, locale: Locale): string {
  if (value === null || Number.isNaN(value)) return "–";
  switch (format) {
    case "full":
      return new Intl.NumberFormat(intl(locale), { maximumFractionDigits: 0 }).format(value);
    case "million":
      return new Intl.NumberFormat(intl(locale), { maximumFractionDigits: 1, minimumFractionDigits: 1 }).format(value / 1_000_000);
    case "percent":
      return new Intl.NumberFormat(intl(locale), { style: "percent", maximumFractionDigits: 1 }).format(value);
    case "compact":
    default:
      // Always "K / M" (not Thai "พัน / ล้าน") so tiles read the same in both languages.
      return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: value >= 1_000_000 ? 1 : 0 }).format(value);
  }
}

/** +75% / -8.05% — two decimals for small changes, none for big ones (matches the report). */
export function formatChange(change: number): string {
  const pct = change * 100;
  const digits = Math.abs(pct) >= 10 ? 0 : 2;
  const sign = pct > 0 ? "+" : pct < 0 ? "−" : "";
  return `${sign}${Math.abs(pct).toFixed(digits)}%`;
}

const MONTHS: Record<Locale, string[]> = {
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  th: ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."],
};

/** "2025-04" -> "Apr" (or "Apr 2025" with year). */
export function formatPeriod(period: string, locale: Locale, withYear = false): string {
  const [y, m] = period.split("-").map(Number);
  const name = MONTHS[locale][m - 1];
  return withYear ? `${name} ${y}` : name;
}

/** "2025-01-01".."2025-04-30" -> "1 Jan – 30 Apr 2025" */
export function formatRange(from: string, to: string, locale: Locale): string {
  const f = new Date(`${from}T00:00:00`);
  const t = new Date(`${to}T00:00:00`);
  const fmt = (d: Date, year: boolean) =>
    new Intl.DateTimeFormat(intl(locale), { day: "numeric", month: "short", ...(year ? { year: "numeric" } : {}) }).format(d);
  const sameYear = f.getFullYear() === t.getFullYear();
  return `${fmt(f, !sameYear)} – ${fmt(t, true)}`;
}
