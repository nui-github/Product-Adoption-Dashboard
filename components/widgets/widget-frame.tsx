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
  clear: "bg-transparent text-foreground border-transparent",
};

interface Props {
  title: string;
  variant: TileVariant;
  editing: boolean;
  selected?: boolean;
  /**
   * false = no title row: the box shows only its own content (text box). Edit controls then float over the
   * top corners, so the content sits in the same place while editing and viewing.
   */
  showTitle?: boolean;
  onSettings(): void;
  onDuplicate(): void;
  onRemove(): void;
  children: React.ReactNode;
}

/**
 * Shared shell for every widget: background, title, and (in edit mode) a grip cue and the
 * widget menu. In edit mode the whole box is the drag handle (GridEditor passes
 * `draggableCancel=".widget-no-drag"` to react-grid-layout); small buttons inside it carry
 * `widget-no-drag` so a click on them doesn't start a drag.
 */
export function WidgetFrame({ title, variant, editing, selected, showTitle = true, onSettings, onDuplicate, onRemove, children }: Props) {
  const { t } = useI18n();
  const overlay = !showTitle;
  // Floating controls need their own backing so they stay readable over any content or background.
  const chip = overlay ? "rounded-md bg-background/85 text-foreground shadow-sm ring-1 ring-border backdrop-blur" : "";
  return (
    <section
      aria-label={title}
      data-slot="widget"
      className={cn(
        "@container relative flex h-full flex-col overflow-hidden rounded-xl border [container-type:size]",
        variantClass[variant],
        editing && "cursor-grab ring-offset-background active:cursor-grabbing",
        // A clear box has no background: show its outline while editing so it can be found and grabbed.
        editing && variant === "clear" && "border-dashed border-border",
        selected && "ring-2 ring-primary ring-offset-2",
      )}
    >
      {variant === "navy" && (
        <BoxMark className="absolute -right-[8%] -bottom-[14%] h-[70%] max-h-56 text-white/10" />
      )}

      {(showTitle || editing) && (
      <header
        className={cn(
          "z-20 flex items-start gap-1",
          overlay
            ? "pointer-events-none absolute inset-x-0 top-0 p-1.5"
            : "relative px-4 pt-3 @[220px]:px-5 @[220px]:pt-4",
        )}
      >
        {editing && (
          // A cue that the box can be carried: the whole box is the drag handle (react-grid-layout), not just this.
          <span
            data-export-ignore
            title={t("grid.drag")}
            className={cn(
              "flex size-7 shrink-0 items-center justify-center rounded-md opacity-70",
              overlay ? cn("pointer-events-auto opacity-100", chip) : "-ml-2",
            )}
          >
            <GripVertical className="size-4" aria-hidden />
          </span>
        )}
        {showTitle ? (
          <h3 className="min-w-0 flex-1 pt-1 text-sm leading-snug font-semibold text-balance @[260px]:text-base">
            {title}
          </h3>
        ) : (
          <span className="flex-1" />
        )}
        {editing && (
          <div
            data-export-ignore
            className={cn("flex shrink-0 items-center", overlay ? cn("pointer-events-auto", chip) : "-mr-2")}
          >
            <Button
              variant="ghost"
              size="icon-sm"
              className="widget-no-drag text-current hover:bg-black/5 dark:hover:bg-white/10"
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
                    className="widget-no-drag text-current hover:bg-black/5 dark:hover:bg-white/10"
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
      )}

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
