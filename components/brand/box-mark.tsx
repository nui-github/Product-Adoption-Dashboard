import { cn } from "@/lib/utils";

/**
 * The two interlocking rounded squares from the Ai-BOX logo (Brand CI, "Graphic element | Icon").
 * Used as a quiet watermark on navy KPI tiles — the one decorative element in the UI.
 */
export function BoxMark({ className, filled = false }: { className?: string; filled?: boolean }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden className={cn("pointer-events-none", className)}>
      <defs>
        <linearGradient id="boxmark-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1F5DF9" />
          <stop offset="1" stopColor="#16EA9E" />
        </linearGradient>
      </defs>
      <g fill={filled ? "url(#boxmark-g)" : "none"} stroke={filled ? "none" : "currentColor"} strokeWidth={filled ? 0 : 3}>
        <rect x="32" y="4" width="64" height="64" rx="18" />
        <rect x="4" y="32" width="64" height="64" rx="18" />
      </g>
    </svg>
  );
}
