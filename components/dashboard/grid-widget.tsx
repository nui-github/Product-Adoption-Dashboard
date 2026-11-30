"use client";

import { toast } from "sonner";
import { widgetRegistry } from "@/components/widgets/registry";
import { WidgetFrame } from "@/components/widgets/widget-frame";
import { useI18n } from "@/lib/i18n/provider";
import type { DateRange, Widget } from "@/lib/schema/dashboard";
import { useDashboardStore } from "@/lib/store/dashboard-store";

/** One widget in its frame, wired to the editor store. Used by both grids. */
export function GridWidget({ widget, range, editing }: { widget: Widget; range: DateRange; editing: boolean }) {
  const { t, l } = useI18n();
  const selected = useDashboardStore((s) => editing && s.editingWidgetId === widget.id);
  const { editWidget, duplicateWidget, removeWidget, restoreWidget } = useDashboardStore.getState();
  const { Component } = widgetRegistry[widget.type];

  const remove = () => {
    const removed = removeWidget(widget.id);
    if (removed) {
      toast(t("widget.removed"), {
        description: l(removed.title),
        action: { label: t("common.undo"), onClick: () => restoreWidget(removed) },
      });
    }
  };

  return (
    <WidgetFrame
      title={l(widget.title)}
      variant={widget.display.variant}
      editing={editing}
      selected={selected}
      showTitle={widgetRegistry[widget.type].showsTitle}
      onSettings={() => editWidget(widget.id)}
      onDuplicate={() => duplicateWidget(widget.id)}
      onRemove={remove}
    >
      <Component widget={widget} range={range} />
    </WidgetFrame>
  );
}
