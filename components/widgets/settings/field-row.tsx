import { cn } from "@/lib/utils";

/**
 * Fields side by side when the panel is wide enough, stacked when it is not.
 *
 * The settings panel can be any width from 300px to 720px (the user drags it), so columns can't depend on
 * the screen width and can't be fixed. `auto-fit` + `minmax` lets the browser decide from the room
 * actually available: each field gets at least `min` rem, and `min(100%, ...)` keeps a single field from
 * overflowing a very narrow panel. Every child must be allowed to shrink (`min-w-0`), which `Field` is.
 */
export function FieldRow({ min = 9, className, children }: { min?: number; className?: string; children: React.ReactNode }) {
  return (
    <div
      className={cn("grid gap-x-3 gap-y-4", className)}
      style={{ gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, ${min}rem), 1fr))` }}
    >
      {children}
    </div>
  );
}

/**
 * Toggle buttons in the panel wrap their label onto a second line instead of cutting it off, so a narrow panel
 * (300px) still shows every word. (Dropdowns, whose full value is in the list, truncate with "…" instead.)
 *
 * `self-stretch` makes every button in a row as tall as the tallest one (the group centres its items by
 * default, so a button whose label wraps would otherwise be taller than its neighbour). Use it together
 * with `flex-1` (equal widths) inside a full-width group.
 */
export const WRAP_ITEM =
  "h-auto min-h-8 min-w-0 self-stretch px-2 py-1 text-center leading-tight whitespace-normal [overflow-wrap:anywhere]";
