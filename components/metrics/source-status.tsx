"use client";

import Link from "next/link";
import { CircleAlert, CircleCheck, Loader2 } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";

/** One line above a source form: connected and read (with what was read), reading, or "set up the connection first". */
export function SourceStatus({
  productId,
  ready,
  loading,
  doneText,
  notReadyText,
}: {
  productId: string;
  ready: boolean;
  loading: boolean;
  /** Shown when the connection answered. */
  doneText: string | null;
  notReadyText: string;
}) {
  const { t } = useI18n();
  if (!ready) {
    return (
      <div role="note" className="flex flex-wrap items-center gap-3 rounded-lg border border-destructive/40 bg-destructive/5 p-3">
        <CircleAlert className="size-4 shrink-0 text-destructive" />
        <p className="min-w-0 flex-1 text-sm">{notReadyText}</p>
        <Link href={`/p/${productId}/settings/data`} className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
          {t("metric.goConnect")}
        </Link>
      </div>
    );
  }
  return (
    <p className="flex items-center gap-2 text-sm" aria-live="polite">
      {loading ? <Loader2 className="size-4 animate-spin text-muted-foreground" /> : <CircleCheck className="size-4 text-chart-2" />}
      <span className={loading ? "text-muted-foreground" : undefined}>{loading ? t("metric.reading") : doneText}</span>
    </p>
  );
}
