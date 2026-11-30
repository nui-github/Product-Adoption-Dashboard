"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { useAsset } from "@/lib/assets/use-asset";
import { applyAppearance, type ImageState } from "@/lib/theme/apply";
import { useAppearance } from "@/lib/theme/appearance";
import { DEFAULT_THEME, isThemeId } from "@/lib/theme/themes";
import { cn } from "@/lib/utils";

/**
 * The page background layer. Presets are CSS (`--app-bg-image`, set from `--bgp-*` in globals.css); a
 * custom photo is drawn with <img> under a scrim so text stays readable. `data-app-bg` lets the export find it.
 * `fixed` for the page, false inside the present-mode overlay (which paints its own).
 */
export function AppBackground({ fixed = true }: { fixed?: boolean }) {
  const { theme } = useTheme();
  const themeId = isThemeId(theme) ? theme : DEFAULT_THEME;
  const bg = useAppearance((s) => s.overrides[themeId]?.bg);
  const image = useAsset(bg?.kind === "image" ? bg.assetId : "");
  return (
    <div aria-hidden data-app-bg className={cn("app-bg inset-0 -z-10", fixed ? "fixed" : "absolute")}>
      {bg?.kind === "image" && image.status === "ready" && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element -- a stored data: URL, not a file Next can optimise */}
          <img src={image.asset.dataUrl} alt="" className="size-full object-cover" />
          <span className="app-bg-scrim absolute inset-0" />
        </>
      )}
    </div>
  );
}

/** Loads the saved customisation, applies it to <html> whenever the theme or a choice changes, and draws the background. */
export function AppearanceProvider({ children }: { children: React.ReactNode }) {
  const { theme } = useTheme();
  const [loaded, setLoaded] = useState(false);
  const themeId = isThemeId(theme) ? theme : undefined;
  const override = useAppearance((s) => (themeId ? s.overrides[themeId] : undefined));
  const imageId = override?.bg?.kind === "image" ? override.bg.assetId : "";
  const asset = useAsset(imageId);
  const image: ImageState = !imageId ? "none" : asset.status === "ready" ? "ready" : asset.status;

  useEffect(() => {
    void Promise.resolve(useAppearance.persist.rehydrate()).then(() => setLoaded(true));
  }, []);

  useEffect(() => {
    if (!loaded || !themeId) return;
    applyAppearance(document.documentElement, themeId, override, image);
  }, [loaded, themeId, override, image]);

  return (
    <>
      <AppBackground />
      {children}
    </>
  );
}
