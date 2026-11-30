"use client";

import { Copy, GripVertical, MoreHorizontal, Settings2, Trash2 } from "lucide-react";
import { BoxMark } from "@/components/brand/box-mark";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useI18n } from "@/lib/i18n/provider";
import type { TileVariant } from "@/lib/schema/dashboard";
import { cn } from "@/lib/utils";

/** Class names per tile colour. Tokens live in app/globals.css (--tile-*). */
export const variantClass: Record<TileVariant, string> = {
  navy: "bg-linear-150 from-(--tile-navy-from) to-(--tile-navy-to) text-(--tile-navy-fg) border-transparent",
  sky: "bg-(--tile-sky) text-(--tile-sky-fg) border-transparent",
  mint: "bg-(--tile-mint) text-(--tile-mint-fg) border-transparent",
  plain: "bg-card text-card-foreground border-border",
};

interface Props {
  title: string;
  variant: TileVariant;
  editing: boolean;
  selected?: boolean;
  onSettings(): void;
  onDuplicate(): void;
  onRemove(): void;
  children: React.ReactNode;
}

/**
 * Shared shell for every widget: background, title, and (in edit mode) the drag
 * handle and widget menu. The drag handle has class `widget-drag-handle`, which
 * DashboardGrid passes to react-grid-layout as `draggableHandle`.
 */
export function WidgetFrame({ title, variant, editing, selected, onSettings, onDuplicate, onRemove, children }: Props) {
  const { t } = useI18n();
  return (
    <section
      aria-label={title}
      className={cn(
        "@container relative flex h-full flex-col overflow-hidden rounded-xl border [container-type:size]",
        variantClass[variant],
        editing && "ring-offset-background",
        selected && "ring-2 ring-primary ring-offset-2",
      )}
    >
      {variant === "navy" && (
        <BoxMark className="absolute -right-[8%] -bottom-[14%] h-[70%] max-h-56 text-white/10" />
      )}

      <header className="relative z-10 flex items-start gap-1 px-4 pt-3 @[220px]:px-5 @[220px]:pt-4">
        {editing && (
          <button
            type="button"
            data-export-ignore
            className="widget-drag-handle -ml-2 flex size-7 shrink-0 cursor-grab items-center justify-center rounded-md opacity-60 hover:bg-black/5 hover:opacity-100 active:cursor-grabbing dark:hover:bg-white/10"
            aria-label={t("grid.drag")}
          >
            <GripVertical className="size-4" />
          </button>
        )}
        <h3 className="min-w-0 flex-1 pt-1 text-sm leading-snug font-semibold text-balance @[260px]:text-base">
          {title}
        </h3>
        {editing && (
          <div data-export-ignore className="-mr-2 flex shrink-0 items-center">
            <Button
              variant="ghost"
              size="icon-sm"
              className="text-current hover:bg-black/5 dark:hover:bg-white/10"
              onClick={onSettings}
              aria-label={t("widget.settings")}
            >
              <Settings2 />
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="text-current hover:bg-black/5 dark:hover:bg-white/10"
                    aria-label={t("grid.more")}
                  />
                }
              >
                <MoreHorizontal />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44">
                <DropdownMenuItem onClick={onSettings}>
                  <Settings2 /> {t("widget.settings")}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={onDuplicate}>
                  <Copy /> {t("widget.duplicate")}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onClick={onRemove}>
                  <Trash2 /> {t("widget.remove")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}
      </header>

      <div className="relative z-10 min-h-0 flex-1">{children}</div>
    </section>
  );
}

export function WidgetMessage({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 px-4 text-center text-sm opacity-75">
      <p>{children}</p>
      {action}
    </div>
  );
}
