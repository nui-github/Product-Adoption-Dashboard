"use client";

import { ImageOff } from "lucide-react";
import { useAsset } from "@/lib/assets/use-asset";
import { useI18n } from "@/lib/i18n/provider";
import type { ContentBlock, TextContent, Widget } from "@/lib/schema/dashboard";
import { FONT_STACK, textColorProps } from "@/lib/text-widget";
import { cn } from "@/lib/utils";
import { WidgetMessage } from "../widget-frame";

const CROSS = { start: "flex-start", center: "center", end: "flex-end", stretch: "stretch" } as const;
const MAIN = { start: "flex-start", center: "center", end: "flex-end", between: "space-between" } as const;
const SELF = { left: "flex-start", center: "center", right: "flex-end" } as const;

function TextBlockView({ block }: { block: ContentBlock }) {
  const s = block.style;
  const color = textColorProps(s);
  return (
    <p
      className={cn("m-0 min-w-0", color.className)}
      style={{
        ...color.style,
        fontFamily: FONT_STACK[s.font],
        fontSize: s.size,
        fontWeight: s.weight,
        textAlign: s.align,
        lineHeight: 1.3,
        whiteSpace: "pre-wrap",
        overflowWrap: "break-word",
      }}
    >
      {block.text}
    </p>
  );
}

function ImageBlockView({ block, direction }: { block: ContentBlock; direction: TextContent["direction"] }) {
  const { t } = useI18n();
  const asset = useAsset(block.assetId);
  const cover = block.fit === "cover";
  const wrapper: React.CSSProperties = {
    width: `${block.width}%`,
    minWidth: 0,
    minHeight: 0,
    height: cover ? "100%" : undefined,
    // Position across the box only matters when items are stacked top to bottom.
    alignSelf: direction === "column" ? SELF[block.align] : undefined,
  };

  if (asset.status === "loading") return <div style={{ ...wrapper, aspectRatio: "16 / 9" }} className="animate-pulse rounded-md bg-current/10" aria-busy />;
  if (asset.status === "missing")
    return (
      <div style={wrapper} className="flex items-center gap-2 rounded-md border border-dashed p-3 text-xs opacity-70">
        <ImageOff className="size-4 shrink-0" /> {t("text.image.missing")}
      </div>
    );
  return (
    <div style={wrapper}>
      {/* A plain <img>: the asset is a data URL (or a backend URL). SVG is only ever drawn this way, never inlined. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={asset.asset.dataUrl}
        alt={block.alt}
        draggable={false}
        style={{ display: "block", width: "100%", height: cover ? "100%" : "auto", maxHeight: "100%", objectFit: block.fit }}
      />
    </div>
  );
}

/** Text and images laid out inside one box (a flex layout set in the widget's settings). */
export function TextWidget({ widget }: { widget: Widget }) {
  const { t } = useI18n();
  const c = widget.content;
  if (!c || c.blocks.length === 0) return <WidgetMessage>{t("text.empty")}</WidgetMessage>;

  return (
    <div
      className="flex h-full min-h-0 w-full overflow-hidden"
      style={{
        flexDirection: c.direction,
        alignItems: CROSS[c.align],
        justifyContent: MAIN[c.justify],
        gap: c.gap,
        padding: c.padding,
      }}
    >
      {c.blocks.map((b) =>
        b.kind === "text" ? <TextBlockView key={b.id} block={b} /> : <ImageBlockView key={b.id} block={b} direction={c.direction} />,
      )}
    </div>
  );
}
