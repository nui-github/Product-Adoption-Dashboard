"use client";

import { useRef, useState } from "react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ChevronDown,
  ChevronUp,
  Copy,
  ImageIcon,
  Loader2,
  Plus,
  Trash2,
  TriangleAlert,
  Type as TypeIcon,
  Upload,
} from "lucide-react";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { ACCEPT, processImage } from "@/lib/assets/process-image";
import { assetRepository } from "@/lib/assets/repository";
import { ImageError } from "@/lib/assets/types";
import { rememberAsset, useAsset } from "@/lib/assets/use-asset";
import { newId } from "@/lib/id";
import { THEMES, isThemeId } from "@/lib/theme/themes";
import { useI18n } from "@/lib/i18n/provider";
import { FONT_FAMILIES, type ContentBlock, type FontFamily, type TextAlign, type TextContent, type TextStyle, type Widget } from "@/lib/schema/dashboard";
import {
  COLOR_TOKENS,
  HEX_COLOR,
  SIZE_MAX,
  SIZE_MIN,
  WEIGHTS,
  clamp,
  colorKind,
  defaultTextContent,
  adaptTo,
  contrastOn,
  MIN_READABLE,
  type ThemeFamily,
  newImageBlock,
  newTextBlock,
  textColorProps,
} from "@/lib/text-widget";
import { cn } from "@/lib/utils";
import { FieldRow, WRAP_ITEM } from "../settings/field-row";
import { VariantPicker } from "../settings/variant-picker";

function Field({ label, htmlFor, children }: { label: string; htmlFor?: string; children: React.ReactNode }) {
  return (
    <div className="grid min-w-0 gap-2">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
    </div>
  );
}

/** A number box that keeps its value inside [min, max] when the user leaves it. */
function NumberField({
  id,
  label,
  value,
  min,
  max,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  onChange(n: number): void;
}) {
  return (
    <Field label={label} htmlFor={id}>
      <Input
        id={id}
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={value}
        onChange={(e) => e.target.value !== "" && onChange(clamp(Number(e.target.value), min, max))}
      />
    </Field>
  );
}

/**
 * Text colour: follow the box, a named colour that adapts to every theme, or a fixed colour. A fixed colour is a pair: one for
 * light themes and one for dark themes. Picking one fills the other so it stays readable (white on dark becomes dark grey on
 * light); either can then be changed by hand.
 */
function ColorPicker({
  id,
  color,
  colorDark,
  onChange,
}: {
  id: string;
  color: string;
  colorDark: string | undefined;
  onChange(patch: { color: string; colorDark?: string }): void;
}) {
  const { t } = useI18n();
  const { resolvedTheme } = useTheme();
  const current: ThemeFamily = isThemeId(resolvedTheme) && THEMES[resolvedTheme].mode === "dark" ? "dark" : "light";
  const kind = colorKind(color);
  // Older boxes have one fixed colour and no dark one: it was used on every theme.
  const light = kind === "hex" ? color.toUpperCase() : undefined;
  const dark = kind === "hex" ? (colorDark && HEX_COLOR.test(colorDark) ? colorDark.toUpperCase() : light) : undefined;
  const ring = "ring-2 ring-primary ring-offset-2 ring-offset-background";
  const base = "flex size-8 items-center justify-center rounded-full border text-[10px] font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

  /** The user picked `hex` for `family`. The other family keeps its colour if it still reads well, else it is derived. */
  const pick = (family: ThemeFamily, hex: string, fromRainbow: boolean) => {
    const v = hex.toUpperCase();
    const other = family === "light" ? dark : light;
    const keep = fromRainbow && other && contrastOn(other, family === "light" ? "dark" : "light") >= MIN_READABLE;
    const derived = keep ? other! : adaptTo(v, family === "light" ? "dark" : "light");
    onChange(family === "light" ? { color: v, colorDark: derived } : { color: derived, colorDark: v });
  };
  const rows: { family: ThemeFamily; value: string }[] = light && dark ? [{ family: "light", value: light }, { family: "dark", value: dark }] : [];

  return (
    <div className="grid gap-3">
      <div role="radiogroup" aria-label={t("text.color")} className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          role="radio"
          aria-checked={kind === "auto"}
          aria-label={t("text.color.auto")}
          title={t("text.color.auto")}
          onClick={() => onChange({ color: "auto" })}
          className={cn(base, kind === "auto" && ring)}
        >
          A
        </button>
        {COLOR_TOKENS.map((c) => (
          <button
            key={c}
            type="button"
            role="radio"
            aria-checked={color === c}
            aria-label={t(`text.color.${c}`)}
            title={t(`text.color.${c}`)}
            onClick={() => onChange({ color: c })}
            className={cn(base, color === c && ring)}
            // The swatch uses the same variable as the text, so it shows the shade of the current theme.
            style={{ background: c === "primary" ? "var(--primary)" : c === "muted" ? "var(--muted-foreground)" : `var(--text-${c})` }}
          />
        ))}
        <label
          className={cn(
            "relative flex size-8 cursor-pointer items-center justify-center overflow-hidden rounded-full border bg-[conic-gradient(red,yellow,lime,aqua,blue,magenta,red)] focus-within:ring-3 focus-within:ring-ring/50",
            kind === "hex" && ring,
          )}
          title={t("text.color.custom")}
        >
          <span className="sr-only">{t("text.color.custom")}</span>
          <input
            type="color"
            id={id}
            value={(current === "dark" ? dark : light) ?? "#010136"}
            onChange={(e) => pick(current, e.target.value, true)}
            className="absolute inset-0 size-full cursor-pointer opacity-0"
          />
        </label>
      </div>
      <p className="text-xs text-muted-foreground">
        {kind === "auto" ? t("text.color.auto") : kind === "token" ? t(`text.color.${color as (typeof COLOR_TOKENS)[number]}`) : t("text.color.custom")}
        {" · "}
        {kind === "hex" ? t("text.color.fixedHint") : t("text.color.adaptiveHint")}
      </p>

      {rows.length > 0 && (
        <div className="grid gap-2 rounded-lg border p-3">
          {rows.map(({ family, value }) => {
            const weak = contrastOn(value, family) < MIN_READABLE;
            const label = t(family === "light" ? "text.color.onLight" : "text.color.onDark");
            return (
              <div key={family} className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                <label
                  className="relative size-8 shrink-0 cursor-pointer overflow-hidden rounded-full border focus-within:ring-3 focus-within:ring-ring/50"
                  style={{ background: value }}
                >
                  <span className="sr-only">{label}</span>
                  <input
                    type="color"
                    id={`${id}-${family}`}
                    value={value}
                    onChange={(e) => pick(family, e.target.value, false)}
                    className="absolute inset-0 size-full cursor-pointer opacity-0"
                  />
                </label>
                <span className="min-w-0 flex-1 text-sm">{label}</span>
                <span className="tabular text-xs text-muted-foreground">{value}</span>
                {weak && (
                  <span className="flex basis-full items-center gap-1 text-xs text-destructive">
                    <TriangleAlert className="size-3.5 shrink-0" aria-hidden /> {t("text.color.weak")}
                    <button type="button" className="underline underline-offset-2" onClick={() => pick(family === "light" ? "dark" : "light", family === "light" ? dark! : light!, false)}>
                      {t("text.color.fix")}
                    </button>
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

const ALIGN_ICON = { left: AlignLeft, center: AlignCenter, right: AlignRight } as const;

function AlignToggle({ value, onChange, label }: { value: TextAlign; onChange(v: TextAlign): void; label: string }) {
  const { t } = useI18n();
  return (
    <ToggleGroup variant="outline" spacing={0} value={[value]} onValueChange={(v) => v[0] && onChange(v[0] as TextAlign)} aria-label={label}>
      {(["left", "center", "right"] as const).map((a) => {
        const Icon = ALIGN_ICON[a];
        return (
          <ToggleGroupItem key={a} value={a} aria-label={t(`text.${a}`)} title={t(`text.${a}`)} className="px-3">
            <Icon />
          </ToggleGroupItem>
        );
      })}
    </ToggleGroup>
  );
}

/** The file chooser + the checks. Resolves to the stored asset or shows the reason it was refused. */
function useImageUpload() {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const upload = async (file: File) => {
    setBusy(true);
    try {
      const stored = await assetRepository.put(await processImage(file));
      rememberAsset(stored);
      return stored;
    } catch (err) {
      const code = err instanceof ImageError ? err.code : "read";
      toast.error(t(`text.err.${code}`));
      return null;
    } finally {
      setBusy(false);
    }
  };
  return { busy, upload };
}

function ImageEditor({ block, onChange }: { block: ContentBlock; onChange(patch: Partial<ContentBlock>): void }) {
  const { t } = useI18n();
  const asset = useAsset(block.assetId);
  const input = useRef<HTMLInputElement>(null);
  const { busy, upload } = useImageUpload();

  return (
    <div className="grid gap-3">
      <div className="flex items-center gap-3">
        <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-muted/50">
          {asset.status === "ready" ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={asset.asset.dataUrl} alt="" className="size-full object-contain" />
          ) : (
            <ImageIcon className="size-5 text-muted-foreground" />
          )}
        </div>
        <div className="grid min-w-0 gap-1">
          <input
            ref={input}
            type="file"
            accept={ACCEPT}
            className="sr-only"
            aria-label={t("text.image.replace")}
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (!f) return;
              const stored = await upload(f);
              if (stored) onChange({ assetId: stored.id, alt: block.alt || stored.name.replace(/\.[^.]+$/, "") });
            }}
          />
          <Button variant="outline" size="sm" disabled={busy} onClick={() => input.current?.click()}>
            {busy ? <Loader2 className="animate-spin" /> : <Upload />} {busy ? t("text.image.busy") : t("text.image.replace")}
          </Button>
          <p className="text-xs text-muted-foreground">{t("text.image.hint")}</p>
        </div>
      </div>

      <Field label={t("text.image.alt")} htmlFor={`alt-${block.id}`}>
        <Input id={`alt-${block.id}`} value={block.alt} onChange={(e) => onChange({ alt: e.target.value })} />
      </Field>

      <FieldRow min={12}>
        <Field label={t("text.image.fit")}>
          <ToggleGroup
            variant="outline"
            spacing={0}
            value={[block.fit]}
            onValueChange={(v) => v[0] && onChange({ fit: v[0] as ContentBlock["fit"] })}
            className="w-full"
          >
            <ToggleGroupItem value="contain" className={cn(WRAP_ITEM, "flex-1")}>
              <span>{t("text.image.contain")}</span>
            </ToggleGroupItem>
            <ToggleGroupItem value="cover" className={cn(WRAP_ITEM, "flex-1")}>
              <span>{t("text.image.cover")}</span>
            </ToggleGroupItem>
          </ToggleGroup>
        </Field>
        <Field label={t("text.image.position")}>
          <AlignToggle value={block.align} onChange={(align) => onChange({ align })} label={t("text.image.position")} />
        </Field>
      </FieldRow>

      <Field label={`${t("text.image.width")}: ${block.width}%`} htmlFor={`w-${block.id}`}>
        <input
          id={`w-${block.id}`}
          type="range"
          min={10}
          max={100}
          step={5}
          value={block.width}
          onChange={(e) => onChange({ width: clamp(Number(e.target.value), 10, 100) })}
          className="w-full accent-[var(--primary)]"
        />
      </Field>
    </div>
  );
}

function TextEditor({ block, onChange }: { block: ContentBlock; onChange(patch: Partial<ContentBlock>): void }) {
  const { t } = useI18n();
  const s = block.style;
  const setStyle = (patch: Partial<TextStyle>) => onChange({ style: { ...s, ...patch } });
  const fontItems = FONT_FAMILIES.map((f) => ({ value: f, label: t(`text.font.${f}`) }));
  const weightItems = WEIGHTS.map((w) => ({ value: String(w), label: t(`text.weight.${w}`) }));

  return (
    <div className="grid gap-3">
      <Field label={t("text.content")} htmlFor={`txt-${block.id}`}>
        <Textarea
          id={`txt-${block.id}`}
          rows={3}
          value={block.text}
          placeholder={t("text.placeholder")}
          onChange={(e) => onChange({ text: e.target.value })}
        />
      </Field>

      <Field label={t("text.font")}>
          <Select items={fontItems} value={s.font} onValueChange={(v) => v && setStyle({ font: v as FontFamily })}>
            <SelectTrigger className="w-full min-w-0">
              <SelectValue />
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false}>
              {fontItems.map((f) => (
                <SelectItem key={f.value} value={f.value}>
                  {f.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
      </Field>

      <FieldRow min={8}>
        <Field label={t("text.weight")}>
          <Select items={weightItems} value={String(s.weight)} onValueChange={(v) => v && setStyle({ weight: Number(v) })}>
            <SelectTrigger className="w-full min-w-0">
              <SelectValue />
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false}>
              {weightItems.map((w) => (
                <SelectItem key={w.value} value={w.value}>
                  {w.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <NumberField id={`size-${block.id}`} label={t("text.size")} value={s.size} min={SIZE_MIN} max={SIZE_MAX} onChange={(size) => setStyle({ size })} />
      </FieldRow>

      <Field label={t("text.textAlign")}>
          <AlignToggle value={s.align} onChange={(align) => setStyle({ align })} label={t("text.textAlign")} />
        </Field>

      <Field label={t("text.color")}>
        <ColorPicker id={`color-${block.id}`} color={s.color} colorDark={s.colorDark} onChange={(patch) => setStyle({ color: patch.color, colorDark: patch.colorDark })} />
      </Field>

      {/* Live sample in the chosen style, so the effect is visible even if the box is out of view */}
      <p
        className={cn("truncate rounded-md border bg-muted/40 px-3 py-2", textColorProps(s).className)}
        style={{ ...textColorProps(s).style, fontSize: Math.min(s.size, 28), fontWeight: s.weight, textAlign: s.align }}
        aria-hidden
      >
        {block.text.split("\n")[0] || "Aa ก"}
      </p>
    </div>
  );
}

/** Settings of a text box: how its items are laid out, and each item (text or image). */
export function TextSettings({ widget, onChange }: { widget: Widget; onChange(patch: Partial<Widget>): void }) {
  const { t } = useI18n();
  const content: TextContent = widget.content ?? defaultTextContent();
  const imageInput = useRef<HTMLInputElement>(null);
  const { busy, upload } = useImageUpload();

  const setContent = (patch: Partial<TextContent>) => onChange({ content: { ...content, ...patch } });
  const setBlocks = (blocks: ContentBlock[]) => setContent({ blocks });
  const setBlock = (id: string, patch: Partial<ContentBlock>) =>
    setBlocks(content.blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  const move = (id: string, delta: -1 | 1) => {
    const i = content.blocks.findIndex((b) => b.id === id);
    const j = i + delta;
    if (i < 0 || j < 0 || j >= content.blocks.length) return;
    const next = [...content.blocks];
    [next[i], next[j]] = [next[j], next[i]];
    setBlocks(next);
  };
  const duplicate = (id: string) => {
    const i = content.blocks.findIndex((b) => b.id === id);
    if (i < 0) return;
    const copy = { ...structuredClone(content.blocks[i]), id: newId() };
    setBlocks([...content.blocks.slice(0, i + 1), copy, ...content.blocks.slice(i + 1)]);
  };

  const toggle = <K extends keyof TextContent>(key: K, items: Array<[TextContent[K], string]>, label: string) => (
    <Field label={label}>
      {/* Four choices go in a 2 x 2 grid: they would not fit on one row of a narrow panel. */}
      <ToggleGroup
        variant="outline"
        spacing={items.length > 2 ? 2 : 0}
        value={[String(content[key])]}
        onValueChange={(v) => v[0] && setContent({ [key]: v[0] } as Partial<TextContent>)}
        className={cn("w-full", items.length > 2 && "grid auto-rows-fr grid-cols-2")}
      >
        {items.map(([value, text]) => (
          <ToggleGroupItem key={String(value)} value={String(value)} className={cn(WRAP_ITEM, "flex-1")}>
            <span>{text}</span>
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </Field>
  );

  return (
    <>
      <h4 className="-mb-2 text-sm font-semibold">{t("text.section.box")}</h4>

      <Field label={t("settings.variant")}>
        <VariantPicker value={widget.display.variant} allowClear onChange={(variant) => onChange({ display: { ...widget.display, variant } })} />
      </Field>

      {toggle("direction", [["column", t("text.dir.column")], ["row", t("text.dir.row")]], t("text.direction"))}
      {toggle(
        "align",
        [["start", t("text.align.start")], ["center", t("text.align.center")], ["end", t("text.align.end")], ["stretch", t("text.align.stretch")]],
        t("text.align"),
      )}
      {toggle(
        "justify",
        [["start", t("text.justify.start")], ["center", t("text.justify.center")], ["end", t("text.justify.end")], ["between", t("text.justify.between")]],
        t("text.justify"),
      )}
      <FieldRow min={9}>
        <NumberField id="tx-gap" label={t("text.gap")} value={content.gap} min={0} max={80} onChange={(gap) => setContent({ gap })} />
        <NumberField id="tx-pad" label={t("text.padding")} value={content.padding} min={0} max={80} onChange={(padding) => setContent({ padding })} />
      </FieldRow>

      <h4 className="mt-2 -mb-2 text-sm font-semibold">{t("text.blocks")}</h4>

      <div className="grid gap-3">
        {content.blocks.map((b, i) => (
          <div key={b.id} className="grid gap-3 rounded-lg border p-3">
            <div className="flex items-center gap-1">
              {b.kind === "text" ? <TypeIcon className="size-4 text-muted-foreground" /> : <ImageIcon className="size-4 text-muted-foreground" />}
              <span className="mr-auto min-w-0 truncate text-sm font-medium">
                {t(b.kind === "text" ? "text.block.text" : "text.block.image")} {i + 1}
              </span>
              <Button variant="ghost" size="icon-sm" aria-label={t("text.moveUp")} disabled={i === 0} onClick={() => move(b.id, -1)}>
                <ChevronUp />
              </Button>
              <Button variant="ghost" size="icon-sm" aria-label={t("text.moveDown")} disabled={i === content.blocks.length - 1} onClick={() => move(b.id, 1)}>
                <ChevronDown />
              </Button>
              <Button variant="ghost" size="icon-sm" aria-label={t("text.duplicate")} onClick={() => duplicate(b.id)}>
                <Copy />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={t("text.removeBlock")}
                className="hover:text-destructive"
                onClick={() => setBlocks(content.blocks.filter((x) => x.id !== b.id))}
              >
                <Trash2 />
              </Button>
            </div>
            {b.kind === "text" ? (
              <TextEditor block={b} onChange={(patch) => setBlock(b.id, patch)} />
            ) : (
              <ImageEditor block={b} onChange={(patch) => setBlock(b.id, patch)} />
            )}
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={() => setBlocks([...content.blocks, newTextBlock()])}>
          <Plus /> {t("text.addText")}
        </Button>
        <input
          ref={imageInput}
          type="file"
          accept={ACCEPT}
          className="sr-only"
          aria-label={t("text.addImage")}
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            const stored = await upload(f);
            if (stored) setBlocks([...content.blocks, newImageBlock(stored.id, stored.name.replace(/\.[^.]+$/, ""))]);
          }}
        />
        <Button variant="outline" size="sm" disabled={busy} onClick={() => imageInput.current?.click()}>
          {busy ? <Loader2 className="animate-spin" /> : <ImageIcon />} {busy ? t("text.image.busy") : t("text.addImage")}
        </Button>
      </div>
      <p className="-mt-3 text-xs text-muted-foreground">{t("text.image.hint")}</p>
    </>
  );
}
