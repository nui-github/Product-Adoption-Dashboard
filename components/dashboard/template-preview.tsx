import type { LayoutTemplate } from "@/lib/templates";
import { cn } from "@/lib/utils";

/** Mini wireframe of a layout template (12-column grid scaled into an SVG). */
export function TemplatePreview({ template, className }: { template: LayoutTemplate; className?: string }) {
  const rows = Math.max(12, ...template.preview.map(([, y, , h]) => y + h));
  const W = 120;
  const unitX = W / 12;
  const H = 72;
  const unitY = H / rows;
  const gap = 1.2;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={cn("w-full", className)} aria-hidden>
      {template.preview.length === 0 && (
        <rect x={gap} y={gap} width={W - gap * 2} height={H - gap * 2} rx={3} fill="none" stroke="currentColor" strokeOpacity={0.3} strokeDasharray="3 3" />
      )}
      {template.preview.map(([x, y, w, h, kind], i) => (
        <rect
          key={i}
          x={x * unitX + gap}
          y={y * unitY + gap}
          width={w * unitX - gap * 2}
          height={h * unitY - gap * 2}
          rx={2}
          className={kind === "kpi" ? "fill-brand-navy dark:fill-primary" : "fill-primary/15"}
        />
      ))}
    </svg>
  );
}
