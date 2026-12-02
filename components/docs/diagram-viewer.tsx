"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Maximize, ZoomIn, ZoomOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useI18n } from "@/lib/i18n/provider";

const MIN_ZOOM = 0.25;
const MAX_ZOOM = 2.5;
const STEP = 1.25;
/** Space kept around the drawing, the same on every side. */
const FRAME = 32;
/** Canvas padding (p-4). Fit-to-width leaves this much on each side. */
const CANVAS_PAD = 16;

const clamp = (z: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z));

/**
 * A diagram in a large dialog, to read at any size: drag to pan, wheel to zoom around the pointer, buttons to zoom or
 * fit the width (the starting size). The drawing's viewBox is cropped to its content plus an equal frame, and that size
 * is its natural size. The zoom lives in two layers, because a CSS scale doesn't change layout size: the "sizer" has the
 * natural size times the zoom (so the scroll area is exactly right and it centres itself when smaller than the canvas),
 * and the "stage" inside it is the natural size, scaled from its top-left corner.
 * Zoom is applied straight to those two elements (not through React state) so a wheel turn never waits for a render.
 */
function ViewerBody({ title, w, h, children }: { title: string; w: number; h: number; children: React.ReactNode }) {
  const { t } = useI18n();
  const canvasRef = useRef<HTMLDivElement>(null);
  const sizerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<SVGGElement>(null);
  const natural = useRef({ w, h });
  const zoom = useRef(1);
  const settle = useRef<number | undefined>(undefined);
  /** Once the person zooms by hand, a resize no longer re-fits the drawing. */
  const touched = useRef(false);
  const pan = useRef<{ x: number; y: number; left: number; top: number } | null>(null);

  const [percent, setPercent] = useState(100);
  const [box, setBox] = useState({ x: 0, y: 0, w, h });

  /** Set the zoom. With an anchor (a screen point) the drawing point under it stays where it is. */
  const apply = useCallback((next: number, anchor?: { x: number; y: number }) => {
    const canvas = canvasRef.current;
    const sizer = sizerRef.current;
    const stage = stageRef.current;
    if (!canvas || !sizer || !stage) return;
    const z = clamp(next);
    const before = zoom.current;
    let ax = 0;
    let ay = 0;
    if (anchor) {
      const r = sizer.getBoundingClientRect();
      ax = (anchor.x - r.left) / before;
      ay = (anchor.y - r.top) / before;
      // An anchored zoom must land at once, or the scroll correction below would chase a moving target.
      sizer.style.transition = "none";
    }
    sizer.style.width = `${natural.current.w * z}px`;
    sizer.style.height = `${natural.current.h * z}px`;
    stage.style.transform = `scale(${z})`;
    zoom.current = z;
    setPercent(Math.round(z * 100));
    if (anchor) {
      const r = sizer.getBoundingClientRect();
      canvas.scrollLeft += r.left + ax * z - anchor.x;
      canvas.scrollTop += r.top + ay * z - anchor.y;
      window.clearTimeout(settle.current);
      settle.current = window.setTimeout(() => {
        sizer.style.transition = "";
      }, 160);
    }
  }, []);

  const fit = useCallback(() => {
    const canvas = canvasRef.current;
    const sizer = sizerRef.current;
    if (!canvas || !sizer) return;
    touched.current = false;
    // Land at once: a vertical scrollbar can appear as the drawing grows, so the width is measured again below.
    sizer.style.transition = "none";
    for (let tries = 0; tries < 3; tries++) {
      apply((canvas.clientWidth - CANVAS_PAD * 2 - 1) / natural.current.w);
      if (canvas.scrollWidth <= canvas.clientWidth) break;
    }
    canvas.scrollTo({ left: 0, top: 0 });
    window.clearTimeout(settle.current);
    settle.current = window.setTimeout(() => {
      sizer.style.transition = "";
    }, 160);
  }, [apply]);

  const zoomBy = (factor: number) => {
    touched.current = true;
    const r = canvasRef.current?.getBoundingClientRect();
    if (r) apply(zoom.current * factor, { x: r.left + r.width / 2, y: r.top + r.height / 2 });
  };

  // Crop to the drawing plus an equal frame on every side.
  useLayoutEffect(() => {
    const b = contentRef.current?.getBBox();
    if (b) setBox({ x: Math.floor(b.x - FRAME), y: Math.floor(b.y - FRAME), w: Math.ceil(b.width + FRAME * 2), h: Math.ceil(b.height + FRAME * 2) });
  }, []);

  // Open at "fit width"; again when the cropped size is known.
  useLayoutEffect(() => {
    natural.current = { w: box.w, h: box.h };
    fit();
    // Fit again once the dialog has finished opening: its width and scrollbar are only final then.
    const later = window.setTimeout(() => {
      if (!touched.current) fit();
    }, 250);
    return () => window.clearTimeout(later);
  }, [box, fit]);

  // The wheel zooms. React's onWheel is passive, so preventDefault (keeping the page still) needs a native listener.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      touched.current = true;
      const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * canvas.clientHeight : e.deltaY;
      apply(zoom.current * Math.exp(-dy * 0.0015), { x: e.clientX, y: e.clientY });
    };
    canvas.addEventListener("wheel", onWheel, { passive: false });
    return () => canvas.removeEventListener("wheel", onWheel);
  }, [apply]);

  // While the size is still settling (the dialog opening, the window resizing), keep it fitted.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const watch = new ResizeObserver(() => {
      if (!touched.current) fit();
    });
    watch.observe(canvas);
    return () => watch.disconnect();
  }, [fit]);

  const endPan = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pan.current) return;
    pan.current = null;
    delete e.currentTarget.dataset.panning;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
  };

  return (
    <>
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
        <div role="group" aria-label={t("docs.zoomLevel")} className="flex items-center gap-1">
          <Button variant="ghost" size="icon-sm" className="p-0" aria-label={t("docs.zoomOut")} disabled={percent <= MIN_ZOOM * 100} onClick={() => zoomBy(1 / STEP)}>
            <ZoomOut className="block" />
          </Button>
          <span aria-live="polite" className="tabular min-w-12 text-center text-sm font-medium">
            {percent}%
          </span>
          <Button variant="ghost" size="icon-sm" className="p-0" aria-label={t("docs.zoomIn")} disabled={percent >= MAX_ZOOM * 100} onClick={() => zoomBy(STEP)}>
            <ZoomIn className="block" />
          </Button>
          <Button variant="ghost" size="icon-sm" className="p-0" aria-label={t("docs.zoomFit")} title={t("docs.zoomFit")} onClick={fit}>
            <Maximize className="block" />
          </Button>
        </div>
        <p className="hidden text-xs text-muted-foreground md:block">{t("docs.panHint")}</p>
      </div>

      <div
        ref={canvasRef}
        className="flex min-h-0 cursor-grab touch-pan-x touch-pan-y overflow-auto rounded-lg border bg-muted/40 p-4 select-none [scrollbar-gutter:stable] [background-image:radial-gradient(var(--border)_1px,transparent_1px)] [background-size:16px_16px] data-[panning]:cursor-grabbing"
        onPointerDown={(e) => {
          // A mouse drags the view; touch keeps the browser's own scrolling.
          if (e.pointerType !== "mouse" || e.button !== 0) return;
          const c = e.currentTarget;
          pan.current = { x: e.clientX, y: e.clientY, left: c.scrollLeft, top: c.scrollTop };
          c.dataset.panning = "";
          c.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const p = pan.current;
          if (!p) return;
          e.currentTarget.scrollLeft = p.left - (e.clientX - p.x);
          e.currentTarget.scrollTop = p.top - (e.clientY - p.y);
        }}
        onPointerUp={endPan}
        onPointerCancel={endPan}
      >
        <div ref={sizerRef} className="relative m-auto flex-none transition-[width,height] duration-150 ease-out motion-reduce:transition-none">
          <div ref={stageRef} className="absolute top-0 left-0 origin-top-left" style={{ width: box.w, height: box.h }}>
            <svg role="img" aria-label={title} viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`} width={box.w} height={box.h} className="block">
              <rect x={box.x} y={box.y} width={box.w} height={box.h} rx={8} className="fill-card" />
              <g ref={contentRef}>{children}</g>
            </svg>
          </div>
        </div>
      </div>
    </>
  );
}

export function DiagramViewer({
  open,
  onOpenChange,
  title,
  w,
  h,
  children,
}: {
  open: boolean;
  onOpenChange(open: boolean): void;
  /** What the drawing is called, for screen readers. */
  title: string;
  /** The drawing's own size (its viewBox); it is cropped to the content once shown. */
  w: number;
  h: number;
  /** The inside of the <svg>: markers and shapes. Marker ids are the same as in the page's own copy, which is identical. */
  children: React.ReactNode;
}) {
  const { t } = useI18n();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="top-6 h-[calc(100svh-3rem)] w-[92vw] max-w-none translate-y-0 grid-rows-[auto_auto_minmax(0,1fr)] sm:max-w-none"
        aria-describedby={undefined}
      >
        <DialogTitle className="pr-10">{t("docs.flowTitle")}</DialogTitle>
        <ViewerBody title={title} w={w} h={h}>
          {children}
        </ViewerBody>
      </DialogContent>
    </Dialog>
  );
}
