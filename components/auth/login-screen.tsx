"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Building2, Info, Loader2, TriangleAlert } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { MicrosoftLoginDialog } from "@/components/auth/microsoft-login-dialog";
import { Button } from "@/components/ui/button";
import { AuthError, authProvider, type AuthErrorCode, type AuthUser } from "@/lib/auth";
import { useI18n } from "@/lib/i18n/provider";
import type { MessageKey } from "@/lib/i18n/dictionaries";

const ERROR_KEY: Record<AuthErrorCode, MessageKey> = {
  denied: "auth.error.denied",
  failed: "auth.error.failed",
  unavailable: "auth.error.unavailable",
};

/**
 * The first screen: one way in, the company's Microsoft account (SSO).
 * `next` is already checked (safeNext). `initialError` is what the server's callback reports (`/login?error=denied`).
 */
export function LoginScreen({ next, initialError }: { next: string; initialError?: AuthErrorCode }) {
  const { t } = useI18n();
  const router = useRouter();
  const [error, setError] = useState<AuthErrorCode | null>(initialError ?? null);
  const [busy, setBusy] = useState(false);
  const [msOpen, setMsOpen] = useState(false);

  async function microsoft(account?: AuthUser) {
    setError(null);
    setBusy(true);
    try {
      await authProvider.signInWithMicrosoft(next, account);
      router.replace(next);
      router.refresh();
    } catch (err) {
      setError(err instanceof AuthError ? err.code : "unavailable");
      setBusy(false);
    }
  }

  return (
    <AuthShell>
      <div className="grid gap-6">
        <div className="grid gap-1.5">
          <h1 className="text-xl font-semibold tracking-tight">{t("auth.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("auth.subtitle")}</p>
        </div>

        {error && (
          <p role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            {t(ERROR_KEY[error])}
          </p>
        )}

        <div className="grid gap-2">
          <Button
            type="button"
            size="lg"
            className="h-10 w-full"
            disabled={busy}
            onClick={() => (authProvider.simulated ? setMsOpen(true) : void microsoft())}
          >
            {busy ? <Loader2 className="animate-spin" /> : <Building2 />}
            {t("auth.microsoft")}
          </Button>
          <p className="text-xs text-muted-foreground">{t("auth.microsoft.hint")}</p>
        </div>

        <Link
          href="/forgot-password"
          className="w-fit rounded text-sm text-primary underline-offset-2 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {t("auth.forgotLink")}
        </Link>

        {authProvider.simulated && (
          <p className="flex items-start gap-2 rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground">
            <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
            {t("auth.simulated")}
          </p>
        )}
      </div>

      <MicrosoftLoginDialog
        open={msOpen}
        onOpenChange={setMsOpen}
        onChoose={(account) => {
          setMsOpen(false);
          void microsoft(account);
        }}
      />
    </AuthShell>
  );
}
