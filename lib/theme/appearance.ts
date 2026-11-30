"use client";

/**
 * What the person changed on each theme (background, accent, effect strength), saved in this browser.
 * Not part of a dashboard: it follows the person, not the dashboard. The image of a custom background is an
 * asset (lib/assets) and only its id is kept here.
 *
 * skipHydration: the first render must match the server, so AppearanceProvider loads it in an effect.
 * The inline script in app/layout.tsx (lib/theme/init-script.ts) applies the same values before the first
 * paint so there is no flash; keep both in step with `applyAppearance`.
 */
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { AccentId, BackgroundChoice, Strength, ThemeId, ThemeOverride } from "./themes";

export const APPEARANCE_KEY = "aibox-adoption:appearance:v1";

interface AppearanceState {
  overrides: Partial<Record<ThemeId, ThemeOverride>>;
  setBg(theme: ThemeId, bg: BackgroundChoice | undefined): void;
  setAccent(theme: ThemeId, accent: AccentId | undefined): void;
  setStrength(theme: ThemeId, strength: Strength | undefined): void;
  reset(theme: ThemeId): void;
}

export const useAppearance = create<AppearanceState>()(
  persist(
    (set) => {
      const patch = (theme: ThemeId, change: Partial<ThemeOverride>) =>
        set((s) => {
          const next: ThemeOverride = { ...s.overrides[theme], ...change };
          // An unset field means "the theme's own", so drop it instead of keeping `undefined`.
          for (const k of Object.keys(next) as (keyof ThemeOverride)[]) if (next[k] === undefined) delete next[k];
          return { overrides: { ...s.overrides, [theme]: next } };
        });
      return {
        overrides: {},
        setBg: (theme, bg) => patch(theme, { bg }),
        setAccent: (theme, accent) => patch(theme, { accent }),
        setStrength: (theme, strength) => patch(theme, { strength }),
        reset: (theme) =>
          set((s) => {
            const { [theme]: _removed, ...rest } = s.overrides;
            void _removed;
            return { overrides: rest };
          }),
      };
    },
    {
      name: APPEARANCE_KEY,
      version: 1,
      storage: createJSONStorage(() => window.localStorage),
      partialize: (s) => ({ overrides: s.overrides }),
      skipHydration: true,
    },
  ),
);
