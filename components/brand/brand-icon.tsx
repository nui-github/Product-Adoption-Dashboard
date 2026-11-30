import type { SimpleIcon } from "simple-icons";
import { cn } from "@/lib/utils";

/**
 * Third-party brand logo (GitHub, Line, Google…) from Simple Icons.
 *
 * Rules (also in CLAUDE.md and docs/DESIGN-SYSTEM.md):
 *   - UI icons (buttons, menus, status) → lucide-react. Brand logos → here. Never mix.
 *   - Import the icon by NAME so the bundler drops the other ~3,500:
 *       import { siGithub } from "simple-icons";
 *       <BrandIcon icon={siGithub} />
 *     Never `import * as`, and never look icons up by a slug string at runtime
 *     (that pulls every icon into the bundle).
 *   - Ai-BOX's own logo is not a Simple Icon: use <ProductLogo /> / <BoxMark />.
 *   - Brand not in Simple Icons (or removed for legal reasons): show the brand name as
 *     text. Don't hand-draw or recolour a logo.
 *
 * `color="current"` (default) follows the text colour, so it works in light and dark
 * themes. `color="brand"` uses the brand's official hex; some are near-black or
 * near-white and vanish on one theme, so only use it on a surface you control.
 */
export function BrandIcon({
  icon,
  color = "current",
  className,
  title,
}: {
  icon: SimpleIcon;
  color?: "current" | "brand";
  className?: string;
  /** Accessible name. Defaults to the brand name; pass "" if a visible label sits next to it. */
  title?: string;
}) {
  const label = title ?? icon.title;
  return (
    <svg
      viewBox="0 0 24 24"
      role={label ? "img" : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
      fill={color === "brand" ? `#${icon.hex}` : "currentColor"}
      className={cn("size-5 shrink-0", className)}
    >
      <path d={icon.path} />
    </svg>
  );
}
