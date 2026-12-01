"use client";

import Link from "next/link";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { buttonVariants } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";

/** Microsoft's own page for resetting a work or school account password. */
const MICROSOFT_RESET_URL = "https://passwordreset.microsoftonline.com/";

/**
 * "Forgot password" for an SSO-only app: the password belongs to the person's Microsoft account, so this page sends them to
 * Microsoft to reset it, then back here. The app has no password to reset and no reset email to send.
 */
export function ForgotPasswordScreen() {
  const { t } = useI18n();
  return (
    <AuthShell>
      <div className="grid gap-6">
        <div className="grid gap-1.5">
          <h1 className="text-xl font-semibold tracking-tight">{t("auth.forgot.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("auth.forgot.lead")}</p>
        </div>

        <ol className="grid gap-3 text-sm">
          {(["auth.forgot.step1", "auth.forgot.step2"] as const).map((key, i) => (
            <li key={key} className="flex items-start gap-3">
              <span aria-hidden className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold">
                {i + 1}
              </span>
              <span className="pt-0.5">{t(key)}</span>
            </li>
          ))}
        </ol>

        <a
          href={MICROSOFT_RESET_URL}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(buttonVariants({ size: "lg" }), "h-10 w-full")}
        >
          {t("auth.forgot.ms.link")} <ExternalLink aria-hidden />
        </a>

        <p className="text-xs text-muted-foreground">{t("auth.forgot.admin")}</p>

        <Link
          href="/login"
          className="inline-flex w-fit items-center gap-1 rounded text-sm text-primary underline-offset-2 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <ArrowLeft className="size-4" aria-hidden /> {t("auth.forgot.back")}
        </Link>
      </div>
    </AuthShell>
  );
}
