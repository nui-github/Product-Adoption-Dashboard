"use client";

import { useRef, useState } from "react";
import { Check, ImagePlus, Loader2, RotateCcw } from "lucide-react";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { WRAP_ITEM } from "@/components/widgets/settings/field-row";
import { processImage } from "@/lib/assets/process-image";
import { assetRepository } from "@/lib/assets/repository";
import { ImageError } from "@/lib/assets/types";
import { rememberAsset, useAsset } from "@/lib/assets/use-asset";
import { useI18n } from "@/lib/i18n/provider";
import { useAppearance } from "@/lib/theme/appearance";
import {
  ACCENTS,
  DEFAULT_STRENGTH,
  DEFAULT_THEME,
  THEMES,
  THEME_IDS,
  isThemeId,
  presetFor,
  type AccentId,
  type Strength,
  type ThemeId,
} from "@/lib/theme/themes";
import { cn } from "@/lib/utils";

const PICK = "outline-none focus-visible:ring-3 focus-visible:ring-ring/50";
const SELECTED = "ring-2 ring-primary ring-offset-2 ring-offset-popover";

function Section({ title, value, children }: { title: string; value?: string; children: React.ReactNode }) {
  return (
    <section className="grid min-w-0 gap-2.5">
      <div className="flex min-w-0 items-baseline justify-between gap-2">
        <h3 className="text-xs font-semibold">{title}</h3>
        {value && <span className="min-w-0 truncate text-xs text-muted-foreground">{value}</span>}
      </div>
      {children}
    </section>
  );
}

/** Theme cards, then what can be changed on the chosen theme. Changes apply at once and are kept in this browser. */
export function ThemePanel() {
  const { t } = useI18n();
  const { theme, setTheme } = useTheme();
  const id: ThemeId = isThemeId(theme) ? theme : DEFAULT_THEME;
  const meta = THEMES[id];
  const override = useAppearance((s) => s.overrides[id]);
  const { setBg, setAccent, setStrength, reset } = useAppearance.getState();
  const customised = Boolean(override && Object.keys(override).length);

  const bg = override?.bg;
  const preset = presetFor(id, override);
  const imageActive = bg?.kind === "image";
  const bgName = imageActive ? t("theme.bg.image") : t(`theme.bg.${preset}`);

  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const upload = async (file: File) => {
    setBusy(true);
    try {
      const stored = await assetRepository.put(await processImage(file, { allowSvg: false, shrinkToFit: true }));
      rememberAsset(stored);
      setBg(id, { kind: "image", assetId: stored.id });
    } catch (err) {
      const code = err instanceof ImageError ? err.code : "read";
      toast.error(code === "type" ? t("theme.err.type") : code === "size" ? t("theme.err.size") : t(`text.err.${code}`));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Section title={t("theme.title")}>
        <div role="radiogroup" aria-label={t("theme.title")} className="grid grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] gap-2.5">
          {THEME_IDS.map((tid) => (
            <button
              key={tid}
              type="button"
              role="radio"
              aria-checked={id === tid}
              onClick={() => setTheme(tid)}
              className={cn("grid min-w-0 gap-1.5 rounded-lg p-1 text-left", PICK, id === tid ? SELECTED : "hover:bg-muted")}
            >
              <span aria-hidden className={cn("tswatch", `tswatch-${tid}`)} />
              <span className="truncate px-0.5 text-xs font-medium">{t(`theme.t.${tid}`)}</span>
            </button>
          ))}
        </div>
      </Section>

      <Section title={t("theme.bg")} value={bgName}>
        <div role="radiogroup" aria-label={t("theme.bg")} className="flex flex-wrap gap-2.5">
          {meta.backgrounds.map((b) => {
            const on = !imageActive && preset === b;
            return (
              <button
                key={b}
                type="button"
                role="radio"
                aria-checked={on}
                aria-label={t(`theme.bg.${b}`)}
                title={t(`theme.bg.${b}`)}
                onClick={() => setBg(id, b === meta.backgrounds[0] ? undefined : { kind: "preset", id: b })}
                className={cn("bgswatch relative h-9 w-14 overflow-hidden rounded-md border", PICK, on && SELECTED)}
                style={{ backgroundImage: `var(--bgp-${b})` }}
              >
                {on && <Check className="absolute top-1/2 left-1/2 size-4 -translate-x-1/2 -translate-y-1/2 text-foreground drop-shadow" aria-hidden />}
              </button>
            );
          })}
          {imageActive && <ImageSwatch assetId={bg.assetId} label={t("theme.bg.image")} />}
          <button
            type="button"
            disabled={busy}
            onClick={() => fileRef.current?.click()}
            aria-label={t("theme.bg.upload")}
            title={t("theme.bg.upload")}
            className={cn(
              "flex h-9 w-14 items-center justify-center rounded-md border border-dashed text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-60",
              PICK,
            )}
          >
            {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <ImagePlus className="size-4" aria-hidden />}
          </button>
          <input
            ref={fileRef}
            type="file"
            hidden
            accept=".jpg,.jpeg,.png,image/jpeg,image/png"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) void upload(f);
            }}
          />
        </div>
        <p className="text-xs text-muted-foreground">{t("theme.bg.hint")}</p>
      </Section>

      <Section title={t("theme.accent")} value={t(`theme.accent.${override?.accent ?? "default"}`)}>
        <div role="radiogroup" aria-label={t("theme.accent")} className="flex flex-wrap gap-2.5">
          <button
            type="button"
            role="radio"
            aria-checked={!override?.accent}
            aria-label={t("theme.accent.default")}
            title={t("theme.accent.default")}
            onClick={() => setAccent(id, undefined)}
            className={cn("flex size-8 items-center justify-center rounded-full border border-dashed text-muted-foreground", PICK, !override?.accent && SELECTED)}
          >
            <RotateCcw className="size-3.5" aria-hidden />
          </button>
          {ACCENTS.map((a) => (
            <AccentDot key={a} accent={a} on={override?.accent === a} label={t(`theme.accent.${a}`)} onPick={() => setAccent(id, a)} />
          ))}
        </div>
      </Section>

      {meta.fx && (
        <Section title={t(`theme.fx.${meta.fx}`)}>
          <ToggleGroup
            variant="outline"
            spacing={0}
            className="w-full"
            aria-label={t(`theme.fx.${meta.fx}`)}
            value={[String(override?.strength ?? DEFAULT_STRENGTH)]}
            onValueChange={(v) => v[0] !== undefined && setStrength(id, Number(v[0]) as Strength)}
          >
            {([0, 1, 2] as const).map((s) => (
              <ToggleGroupItem key={s} value={String(s)} className={cn(WRAP_ITEM, "flex-1")}>
                {t(`theme.strength.${s}`)}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </Section>
      )}

      <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t pt-3">
        <p className="min-w-0 flex-1 basis-40 text-xs text-muted-foreground">{t("theme.scope")}</p>
        <Button variant="ghost" size="sm" disabled={!customised} onClick={() => reset(id)}>
          <RotateCcw /> {t("theme.reset")}
        </Button>
      </div>
    </>
  );
}

function AccentDot({ accent, on, label, onPick }: { accent: AccentId; on: boolean; label: string; onPick(): void }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={on}
      aria-label={label}
      title={label}
      onClick={onPick}
      className={cn("acc-dot flex size-8 items-center justify-center rounded-full", `acc-${accent}`, PICK, on && SELECTED)}
    >
      {on && <Check className="size-4 text-white" aria-hidden />}
    </button>
  );
}

/** The person's own photo, as the chosen background (always the selected one when it is shown). */
function ImageSwatch({ assetId, label }: { assetId: string; label: string }) {
  const asset = useAsset(assetId);
  return (
    <span
      role="radio"
      aria-checked
      aria-label={label}
      title={label}
      className={cn("relative block h-9 w-14 overflow-hidden rounded-md border bg-muted", SELECTED)}
    >
      {asset.status === "ready" && (
        // eslint-disable-next-line @next/next/no-img-element -- a stored data: URL
        <img src={asset.asset.dataUrl} alt="" className="size-full object-cover" />
      )}
      <Check className="absolute top-1/2 left-1/2 size-4 -translate-x-1/2 -translate-y-1/2 text-white drop-shadow" aria-hidden />
    </span>
  );
}
