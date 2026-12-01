"use client";

import { ShieldCheck, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DEMO_MICROSOFT_ACCOUNT } from "@/lib/auth";
import { useI18n } from "@/lib/i18n/provider";

/**
 * SIMULATED Microsoft sign-in, shown only while `authProvider.simulated` is true. It shows the steps of the real flow
 * (choose the company account) without copying Microsoft's look, and never contacts Microsoft.
 *
 * Real flow (docs/API-CONTRACT.md, "Auth"): the button navigates to the server, which redirects to Microsoft Entra ID
 * (authorization code + PKCE). Microsoft shows its own sign-in page; the server gets the user back and sets the session.
 */
export function MicrosoftLoginDialog({
  open,
  onOpenChange,
  onChoose,
}: {
  open: boolean;
  onOpenChange(open: boolean): void;
  onChoose(account: { name: string; email: string }): void;
}) {
  const { t } = useI18n();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("auth.ms.title")}</DialogTitle>
          <DialogDescription>{t("auth.ms.pick")}</DialogDescription>
        </DialogHeader>
        <button
          type="button"
          onClick={() => onChoose(DEMO_MICROSOFT_ACCOUNT)}
          className="flex items-center gap-3 rounded-xl border p-3 text-left outline-none hover:border-primary focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted">
            <UserRound className="size-5" />
          </span>
          <span className="grid min-w-0">
            <span className="truncate text-sm font-semibold">{DEMO_MICROSOFT_ACCOUNT.name}</span>
            <span className="truncate text-xs text-muted-foreground">{DEMO_MICROSOFT_ACCOUNT.email}</span>
          </span>
        </button>
        <p className="flex items-start gap-2 text-sm">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-chart-2" aria-hidden />
          {t("auth.ms.scopes")}
        </p>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t("common.cancel")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
