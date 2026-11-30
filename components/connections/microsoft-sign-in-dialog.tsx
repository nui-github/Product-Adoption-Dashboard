"use client";

import { useEffect, useState } from "react";
import { ShieldCheck, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EXCEL_SCOPES } from "@/lib/connections/defaults";
import { useI18n } from "@/lib/i18n/provider";
import type { MicrosoftAccount } from "@/lib/schema/connection";

/** The account shown in the simulation. Not a real person. `.example` never resolves. */
const DEMO_ACCOUNT = { name: "Demo Manager", email: "manager@contoso.example", tenant: "contoso.example" };

/**
 * SIMULATED Microsoft sign-in + consent. It exists to show managers (and developers) the steps of
 * the real flow: choose account, then agree to the permissions. It deliberately does not copy
 * Microsoft's look and never contacts Microsoft.
 *
 * Real flow (docs/DATA-CONNECTIONS.md): the button redirects to Microsoft Entra ID
 * (authorization code + PKCE), Microsoft shows its own sign-in and consent pages, and the server
 * receives the tokens. Replace `onAllow` with that redirect; keep what the UI shows afterwards.
 */
export function MicrosoftSignInDialog({
  open,
  onOpenChange,
  onAllow,
}: {
  open: boolean;
  onOpenChange(open: boolean): void;
  onAllow(account: MicrosoftAccount): void;
}) {
  const { t } = useI18n();
  const [step, setStep] = useState<"account" | "consent">("account");

  useEffect(() => {
    if (open) setStep("account");
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        {step === "account" ? (
          <>
            <DialogHeader>
              <DialogTitle>{t("conn.excel.dialog.title")}</DialogTitle>
              <DialogDescription>{t("conn.excel.dialog.pick")}</DialogDescription>
            </DialogHeader>
            <button
              type="button"
              onClick={() => setStep("consent")}
              className="flex items-center gap-3 rounded-xl border p-3 text-left outline-none hover:border-primary focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <span className="flex size-10 items-center justify-center rounded-full bg-muted">
                <UserRound className="size-5" />
              </span>
              <span className="grid">
                <span className="text-sm font-semibold">{DEMO_ACCOUNT.name}</span>
                <span className="text-xs text-muted-foreground">{DEMO_ACCOUNT.email}</span>
              </span>
            </button>
            <DialogFooter>
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                {t("common.cancel")}
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>{t("conn.excel.dialog.consentTitle")}</DialogTitle>
              <DialogDescription>{t("conn.excel.dialog.consentBody")}</DialogDescription>
            </DialogHeader>
            <ul className="grid gap-2">
              {EXCEL_SCOPES.map((scope) => (
                <li key={scope} className="flex items-start gap-2 text-sm">
                  <ShieldCheck className="mt-0.5 size-4 shrink-0 text-chart-2" />
                  {t(`conn.excel.perm.${scope}`)}
                </li>
              ))}
            </ul>
            <p className="text-xs text-muted-foreground">{t("conn.excel.perm.noWrite")}</p>
            <DialogFooter>
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                {t("common.cancel")}
              </Button>
              <Button
                onClick={() => {
                  onAllow({ ...DEMO_ACCOUNT, scopes: [...EXCEL_SCOPES], connectedAt: new Date().toISOString() });
                  onOpenChange(false);
                }}
              >
                {t("conn.excel.dialog.allow")}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
