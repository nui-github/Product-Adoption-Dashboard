/**
 * Turns a file the user picked into a safe, small image asset (in the browser, before anything is stored).
 *
 *  - Only JPG, PNG and SVG. The type is decided from the file's type AND extension.
 *  - Raster images larger than MAX_EDGE px are shrunk (EXIF rotation applied), so a phone photo doesn't
 *    fill the browser's storage.
 *  - SVG is refused if it can run code or pull in outside content. SVGs are only ever shown through
 *    <img>, where scripts do not run, but a refused SVG can never become a problem later (an export, a
 *    server that inlines it, another viewer).
 */
import { ImageError, type NewAsset } from "./types";

export const ACCEPT = ".jpg,.jpeg,.png,.svg,image/jpeg,image/png,image/svg+xml";

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_SVG_BYTES = 400 * 1024;
/** Longest edge kept for photos and PNGs. */
export const MAX_EDGE = 1600;
/** Longest accepted data URL (about 1.1 MB of image). */
const MAX_DATA_URL = 1_500_000;

type Kind = NewAsset["type"];

function kindOf(file: File): Kind | null {
  const ext = file.name.toLowerCase().split(".").pop() ?? "";
  if (file.type === "image/png" || ext === "png") return "image/png";
  if (file.type === "image/jpeg" || ext === "jpg" || ext === "jpeg") return "image/jpeg";
  if (file.type === "image/svg+xml" || ext === "svg") return "image/svg+xml";
  return null;
}

/** SVG features that run code or load things from outside the file. */
const UNSAFE_SVG: RegExp[] = [
  /<\s*script/i,
  /<\s*foreignObject/i,
  /<\s*(iframe|embed|object|audio|video|link|meta|style\b[^>]*@import)/i,
  /\son[a-z]+\s*=/i, // onclick=, onload=, ...
  /javascript\s*:/i,
  /<!ENTITY/i, // entity tricks
  /(?:href|src)\s*=\s*["']?\s*(?:https?:)?\/\//i, // external references
  /url\(\s*["']?\s*(?:https?:)?\/\//i,
];

export const isSafeSvg = (text: string) => /<svg[\s>]/i.test(text) && !UNSAFE_SVG.some((re) => re.test(text));

const readAsDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new ImageError("read"));
    r.readAsDataURL(blob);
  });

async function measure(dataUrl: string): Promise<{ width: number; height: number }> {
  const img = new Image();
  img.src = dataUrl;
  try {
    await img.decode();
  } catch {
    throw new ImageError("read");
  }
  // An SVG with no width/height reports 0: fall back to the usual default box.
  return { width: img.naturalWidth || 300, height: img.naturalHeight || 150 };
}

/** `allowSvg: false` for places that need a photo or logo only (the page background): SVG then counts as the wrong type. */
export async function processImage(file: File, { allowSvg = true }: { allowSvg?: boolean } = {}): Promise<NewAsset> {
  const type = kindOf(file);
  if (!type || (type === "image/svg+xml" && !allowSvg)) throw new ImageError("type");
  if (file.size > MAX_FILE_BYTES) throw new ImageError("size");

  if (type === "image/svg+xml") {
    if (file.size > MAX_SVG_BYTES) throw new ImageError("size");
    const text = await file.text();
    if (!isSafeSvg(text)) throw new ImageError("svg");
    const dataUrl = await readAsDataUrl(new Blob([text], { type }));
    return { name: file.name, type, dataUrl, ...(await measure(dataUrl)) };
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new ImageError("read");
  }
  try {
    const { width: w, height: h } = bitmap;
    const scale = Math.min(1, MAX_EDGE / Math.max(w, h));
    let dataUrl: string;
    if (scale === 1 && file.size * 1.34 <= MAX_DATA_URL) {
      dataUrl = await readAsDataUrl(file); // small enough: keep the original bytes
    } else {
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(w * scale));
      canvas.height = Math.max(1, Math.round(h * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new ImageError("read");
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      dataUrl = canvas.toDataURL(type, type === "image/jpeg" ? 0.88 : undefined);
    }
    if (dataUrl.length > MAX_DATA_URL) throw new ImageError("size");
    const { width, height } = await measure(dataUrl);
    return { name: file.name, type, dataUrl, width, height };
  } finally {
    bitmap.close();
  }
}
