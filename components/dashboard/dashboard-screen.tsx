"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ChevronLeft, Download, FileImage, FileText, Loader2, Pencil, Plus, Presentation, X } from "lucide-react";
import { toast } from "sonner";
import { AppBackground } from "@/components/app/appearance-provider";
import { AppHeader } from "@/components/app/app-header";
import { ProductLogo } from "@/components/brand/product-logo";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { widgetRegistry, widgetTypes } from "@/components/widgets/registry";
import { exportFilename } from "@/lib/export-filename";
import { panelCssWidth } from "@/lib/panel-size";
import { formatRange } from "@/lib/format";
import { useI18n } from "@/lib/i18n/provider";
import { getProduct } from "@/lib/products/registry";
import { dashboardRepository } from "@/lib/repositories";
import { useDashboardStore } from "@/lib/store/dashboard-store";
import { cn } from "@/lib/utils";
import { StaticGrid } from "./static-grid";
import { DateRangeFilter } from "./date-range-filter";

type LoadState = "loading" | "ready" | "missing";

// Edit-only code is split out so people who only view or present never download it:
// react-grid-layout (drag/resize) and the widget settings sheet. Both are prefetched
// when the browser is idle, so pressing "Edit" is still instant.
const loadEditor = () => import("./grid-editor");
const loadSettings = () => import("@/components/widgets/settings/widget-settings-sheet");
const GridEditor = dynamic(() => loadEditor().then((m) => m.GridEditor), { ssr: false });
const WidgetSettingsSheet = dynamic(() => loadSettings().then((m) => m.WidgetSettingsSheet), { ssr: false });

export function DashboardScreen({
  productId,
  dashboardId,
  startEditing = false,
}: {
  productId: string;
  dashboardId: string;
  /** Open straight into edit mode (used right after creating a dashboard). */
  startEditing?: boolean;
}) {
  const { t, l, locale } = useI18n();
  const product = getProduct(productId)!;
  const [load, setLoad] = useState<LoadState>("loading");
  const [exporting, setExporting] = useState(false);

  const dashboard = useDashboardStore((s) => s.dashboard);
  const mode = useDashboardStore((s) => s.mode);
  const dirty = useDashboardStore((s) => s.dirty);
  const panelOpen = useDashboardStore((s) => Boolean(s.editingWidgetId));
  const panelWidth = useDashboardStore((s) => s.panelWidth);
  const panelResizing = useDashboardStore((s) => s.panelResizing);
  const { open, setMode, update, setDateRange, addWidget, save, discard } = useDashboardStore.getState();

  // At >= 1024px the settings panel docks and pushes the dashboard; below that it overlays.
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const sync = () => setWide(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const presentRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const gridBoxRef = useRef<HTMLDivElement>(null);
  const [fitHeight, setFitHeight] = useState<number>();

  // Load the dashboard from the repository.
  useEffect(() => {
    let cancelled = false;
    dashboardRepository.get(dashboardId).then((d) => {
      if (cancelled) return;
      if (!d || d.productId !== productId) return setLoad("missing");
      open(d);
      if (startEditing) setMode("edit");
      setLoad("ready");
    });
    return () => {
      cancelled = true;
    };
  }, [dashboardId, productId, open, setMode, startEditing]);

  // Prefetch edit-mode code once the page is idle.
  useEffect(() => {
    const prefetch = () => void Promise.all([loadEditor(), loadSettings()]);
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(prefetch, { timeout: 4000 });
      return () => window.cancelIdleCallback(id);
    }
    const id = setTimeout(prefetch, 2000);
    return () => clearTimeout(id);
  }, []);

  // Warn before leaving with unsaved layout changes.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  // Present mode: go fullscreen (when the browser allows it) and fit the grid to the screen.
  const presenting = mode === "present";
  useEffect(() => {
    if (!presenting) {
      setFitHeight(undefined);
      if (document.fullscreenElement) void document.exitFullscreen();
      return;
    }
    presentRef.current?.requestFullscreen?.().catch(() => {
      /* Not allowed (e.g. inside an iframe): the fixed overlay still works. */
    });
    const onFsChange = () => !document.fullscreenElement && setMode("view");
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMode("view");
    document.addEventListener("fullscreenchange", onFsChange);
    window.addEventListener("keydown", onKey);
    const box = gridBoxRef.current;
    const ro = new ResizeObserver(() => box && setFitHeight(box.clientHeight));
    if (box) ro.observe(box);
    return () => {
      document.removeEventListener("fullscreenchange", onFsChange);
      window.removeEventListener("keydown", onKey);
      ro.disconnect();
    };
  }, [presenting, setMode]);

  const runExport = useCallback(
    async (kind: "png" | "pdf") => {
      if (!canvasRef.current || !dashboard) return;
      setExporting(true);
      const id = toast.loading(t("toolbar.exporting"));
      try {
        const name = exportFilename(l(dashboard.name), dashboard.dateRange.to);
        const { exportPng, exportPdf } = await import("@/lib/export");
        await (kind === "png" ? exportPng : exportPdf)(canvasRef.current, name);
        toast.success(t("toolbar.exported"), { id });
      } catch (err) {
        console.error(err);
        toast.error(t("toolbar.exportFailed"), { id });
      } finally {
        setExporting(false);
      }
    },
    [dashboard, l, t],
  );

  const finishEditing = async () => {
    if (dirty) {
      await save();
      toast.success(t("toolbar.saved"));
    }
    setMode("view");
  };

  if (load === "missing") {
    return (
      <>
        <AppHeader productId={productId} />
        <main className="mx-auto grid max-w-md gap-3 px-6 py-24 text-center">
          <h1 className="text-xl font-semibold">{t("notFound.title")}</h1>
          <p className="text-muted-foreground">{t("notFound.body")}</p>
          <Button nativeButton={false} render={<Link href={`/p/${productId}`} />} className="justify-self-center">
            <ChevronLeft /> {t("new.back")}
          </Button>
        </main>
      </>
    );
  }

  if (load === "loading" || !dashboard) {
    return (
      <>
        <AppHeader productId={productId} />
        <div className="flex h-[60vh] items-center justify-center text-muted-foreground" aria-busy>
          <Loader2 className="size-6 animate-spin" />
        </div>
      </>
    );
  }

  const editing = mode === "edit";
  const name = l(dashboard.name);

  return (
    <div className="min-h-svh" style={{ "--panel-w": panelCssWidth(panelWidth) } as React.CSSProperties}>
      {!presenting && (
        <AppHeader productId={productId}>
          <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1 text-sm text-muted-foreground">
            <Link href={`/p/${productId}`} className="hover:text-foreground">
              {t("nav.dashboards")}
            </Link>
            <span aria-hidden>/</span>
            <span className="truncate text-foreground">{name}</span>
          </nav>
        </AppHeader>
      )}

      {/* Everything below the header. While a widget's settings are open on a wide screen it gets
          right padding the width of the docked panel, so the dashboard narrows instead of being covered. */}
      <div
        className={cn(
          !panelResizing && "transition-[padding] duration-200 motion-reduce:transition-none",
          editing && panelOpen && "lg:pr-[var(--panel-w)]",
        )}
      >
      {!presenting && (
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-2 px-4 pt-4 sm:px-6">
          <DateRangeFilter value={dashboard.dateRange} onChange={setDateRange} />
          <div className="ml-auto flex flex-wrap items-center gap-2">
            {editing ? (
              <>
                {dirty && <span className="mr-1 text-xs text-muted-foreground">{t("toolbar.unsaved")}</span>}
                <DropdownMenu>
                  <DropdownMenuTrigger render={<Button variant="outline" size="sm" />}>
                    <Plus /> {t("toolbar.addWidget")}
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48">
                    {widgetTypes.map((type) => {
                      const Icon = widgetRegistry[type].icon;
                      return (
                        <DropdownMenuItem
                        key={type}
                        onClick={() => {
                          // null for a number or chart box = this workspace has no metrics yet.
                          if (addWidget(type) === null && widgetRegistry[type].hasData) toast(t("ws.noMetrics"), { description: t("ws.noMetricsBody") });
                        }}
                      >
                          <Icon /> {t(widgetRegistry[type].label)}
                        </DropdownMenuItem>
                      );
                    })}
                  </DropdownMenuContent>
                </DropdownMenu>
                {dirty && (
                  <Button variant="ghost" size="sm" onClick={() => discard()}>
                    {t("toolbar.discard")}
                  </Button>
                )}
                <Button size="sm" onClick={finishEditing}>
                  {dirty ? t("toolbar.save") : t("toolbar.done")}
                </Button>
              </>
            ) : (
              <>
                <Button variant="outline" size="sm" onClick={() => setMode("edit")}>
                  <Pencil /> {t("toolbar.edit")}
                </Button>
                <DropdownMenu>
                  <DropdownMenuTrigger render={<Button variant="outline" size="sm" disabled={exporting} />}>
                    {exporting ? <Loader2 className="animate-spin" /> : <Download />} {t("toolbar.export")}
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48">
                    <DropdownMenuItem onClick={() => runExport("png")}>
                      <FileImage /> {t("toolbar.exportPng")}
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => runExport("pdf")}>
                      <FileText /> {t("toolbar.exportPdf")}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
                <Button size="sm" onClick={() => setMode("present")}>
                  <Presentation /> {t("toolbar.present")}
                </Button>
              </>
            )}
          </div>
        </div>
      )}

      <div
        ref={presentRef}
        className={cn(
          presenting && "group/present fixed inset-0 z-50 flex flex-col overflow-hidden bg-background",
        )}
      >
        {/* The overlay is opaque, so it draws the page background itself. */}
        {presenting && <AppBackground fixed={false} />}
        {presenting && (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setMode("view")}
            className="absolute top-3 left-1/2 z-10 -translate-x-1/2 opacity-0 transition-opacity group-hover/present:opacity-100 focus-visible:opacity-100"
          >
            <X /> {t("toolbar.exitPresent")}
            <span className="text-xs text-muted-foreground">· {t("present.hint")}</span>
          </Button>
        )}

        {/* The canvas: what gets presented and exported. */}
        <div
          ref={canvasRef}
          className={cn(
            "mx-auto flex w-full max-w-[1600px] flex-col gap-4 bg-(--canvas) px-4 py-5 sm:px-6",
            presenting && "h-full max-w-none px-8 py-6",
          )}
        >
          <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
            <ProductLogo product={product} className={presenting ? "h-10" : "h-8"} />
            {editing ? (
              <Input
                aria-label={t("toolbar.rename")}
                value={dashboard.name[locale]}
                onChange={(e) => update({ name: { ...dashboard.name, [locale]: e.target.value } })}
                className="h-9 max-w-sm text-lg font-semibold"
              />
            ) : (
              <h1 className="text-lg font-semibold sm:text-xl">{name}</h1>
            )}
            <p className="tabular text-base text-muted-foreground sm:ml-auto sm:text-lg">
              {t("app.dataRange")}: <span className="font-medium text-foreground">{formatRange(dashboard.dateRange.from, dashboard.dateRange.to, locale)}</span>
            </p>
          </div>

          <div ref={gridBoxRef} className={cn(presenting && "relative min-h-0 flex-1")}>
            {dashboard.widgets.length === 0 ? (
              <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-20 text-center text-muted-foreground">
                <p>{t("widget.emptyCanvas")}</p>
                {!editing && (
                  <Button variant="outline" size="sm" onClick={() => setMode("edit")}>
                    <Pencil /> {t("toolbar.edit")}
                  </Button>
                )}
              </div>
            ) : (
              // In present mode the grid is taken out of flow (absolute) so the box
              // height comes from the screen, not from the grid it is sizing.
              <div className={cn(presenting && "absolute inset-0")}>
                {editing ? (
                  <GridEditor widgets={dashboard.widgets} range={dashboard.dateRange} keepDesktopLayout={panelOpen && wide} />
                ) : (
                  <StaticGrid
                    widgets={dashboard.widgets}
                    range={dashboard.dateRange}
                    fitHeight={presenting ? fitHeight : undefined}
                  />
                )}
              </div>
            )}
          </div>

          {editing ? (
            <Input
              aria-label={t("toolbar.footer")}
              placeholder={t("toolbar.footer")}
              value={dashboard.footer}
              onChange={(e) => update({ footer: e.target.value })}
              className="h-8 max-w-md text-xs"
            />
          ) : (
            dashboard.footer && <p className="text-xs tracking-wide text-muted-foreground">{dashboard.footer}</p>
          )}
        </div>
      </div>

      </div>

      {editing && <WidgetSettingsSheet />}
    </div>
  );
}
