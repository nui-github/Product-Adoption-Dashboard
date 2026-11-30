"use client";

import dynamic from "next/dynamic";
import { Palette } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useI18n } from "@/lib/i18n/provider";

// The picker (and the image upload code it needs) loads the first time the menu opens, not with the page.
const loadPanel = () => import("./theme-panel");
const ThemePanel = dynamic(() => loadPanel().then((m) => m.ThemePanel), { ssr: false });

/** Header button that opens the theme picker: theme cards plus the few things that can be changed on each. */
export function ThemeMenu() {
  const { t } = useI18n();
  return (
    <Popover>
      <Tooltip>
        <TooltipTrigger
          render={
            <PopoverTrigger
              render={
                <Button
                  // Fixed id: auto ids (useId) differ between server and client in dev (hydration warning).
                  id="theme-toggle"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t("toolbar.theme")}
                  onPointerEnter={() => void loadPanel()}
                  onFocus={() => void loadPanel()}
                />
              }
            />
          }
        >
          <Palette />
        </TooltipTrigger>
        <TooltipContent>{t("toolbar.theme")}</TooltipContent>
      </Tooltip>
      <PopoverContent align="end" className="max-h-[min(80svh,42rem)] w-[min(23rem,calc(100vw-1.5rem))] gap-5 overflow-y-auto p-4 scroll-hover">
        <ThemePanel />
      </PopoverContent>
    </Popover>
  );
}
