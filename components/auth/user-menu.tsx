"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { authProvider } from "@/lib/auth";
import { useSession } from "@/lib/auth/use-session";
import { useI18n } from "@/lib/i18n/provider";

/** Header button for the signed-in person: who they are and how, and Sign out. Renders nothing until the session is known. */
export function UserMenu() {
  const { t } = useI18n();
  const router = useRouter();
  const user = useSession();
  if (!user) return null;

  const initial = (user.name.trim().charAt(0) || user.email.charAt(0)).toUpperCase();

  async function signOut() {
    await authProvider.signOut();
    router.replace("/login");
    router.refresh();
  }

  return (
    <DropdownMenu>
      {/* Fixed id: auto ids differ between server and client in dev (hydration warning). */}
      <DropdownMenuTrigger render={<Button id="user-menu" variant="ghost" size="icon-sm" aria-label={`${t("auth.account")}: ${user.name}`} />}>
        <span aria-hidden className="flex size-6 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
          {initial}
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <div className="grid gap-0.5 px-2 py-1.5">
          <span className="truncate text-sm font-medium">{user.name}</span>
          <span className="truncate text-xs text-muted-foreground">{user.email}</span>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => void signOut()}>
          <LogOut /> {t("auth.signOut")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
