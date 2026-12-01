/**
 * Fonts for a workspace come from Google Fonts. The browser loads a stylesheet from fonts.googleapis.com
 * (and the font files from fonts.gstatic.com) when a workspace with a custom font is open: a request to Google
 * from every viewer (see docs/DESIGN-SYSTEM.md, "Workspace font"). The default, IBM Plex Sans Thai, is bundled
 * with the app (next/font in app/layout.tsx) and makes no request.
 *
 * The family name is validated (FONT_FAMILY_PATTERN) before it goes into a URL or CSS. No API key is needed:
 * the list below is a hand-picked set (all checked to serve weights 400-700), and any other family can be typed in
 * and is verified by trying to load it.
 */
import { FONT_FAMILY_PATTERN } from "@/lib/schema/branding";

export const BRAND_FONT_NAME = "IBM Plex Sans Thai";

export type FontGroup = "thai" | "sans" | "serif" | "mono";

export interface GoogleFont {
  family: string;
  group: FontGroup;
  /** Draws Thai letters. Fonts without it show Thai text in IBM Plex Sans Thai. */
  thai?: boolean;
}

/** `thai` fonts also draw Latin letters; the others are Latin only (Thai text falls back to IBM Plex Sans Thai). */
export const GOOGLE_FONTS: GoogleFont[] = [
  { family: "Noto Sans Thai", group: "thai", thai: true },
  { family: "Sarabun", group: "thai", thai: true },
  { family: "Kanit", group: "thai", thai: true },
  { family: "Prompt", group: "thai", thai: true },
  { family: "Mitr", group: "thai", thai: true },
  { family: "Niramit", group: "thai", thai: true },
  { family: "K2D", group: "thai", thai: true },
  { family: "Athiti", group: "thai", thai: true },
  { family: "Krub", group: "thai", thai: true },
  { family: "Bai Jamjuree", group: "thai", thai: true },
  { family: "Chakra Petch", group: "thai", thai: true },
  { family: "Mali", group: "thai", thai: true },
  { family: "Noto Serif Thai", group: "serif", thai: true },
  { family: "Pridi", group: "serif", thai: true },
  { family: "Taviraj", group: "serif", thai: true },
  { family: "Trirong", group: "serif", thai: true },
  { family: "Maitree", group: "serif", thai: true },
  { family: "Inter", group: "sans" },
  { family: "Roboto", group: "sans" },
  { family: "Open Sans", group: "sans" },
  { family: "Lato", group: "sans" },
  { family: "Poppins", group: "sans" },
  { family: "Montserrat", group: "sans" },
  { family: "Nunito", group: "sans" },
  { family: "DM Sans", group: "sans" },
  { family: "Source Sans 3", group: "sans" },
  { family: "Fira Sans", group: "sans" },
  { family: "Merriweather", group: "serif" },
  { family: "Playfair Display", group: "serif" },
  { family: "Roboto Mono", group: "mono" },
  { family: "JetBrains Mono", group: "mono" },
];

export const isValidFamily = (family: string) => FONT_FAMILY_PATTERN.test(family);

/** Weights the app uses (400-700). */
const WEIGHTS = "400;500;600;700";

function stylesheetUrl(family: string, weights: boolean): string {
  const name = family.trim().replace(/ +/g, "+");
  return `https://fonts.googleapis.com/css2?family=${name}${weights ? `:wght@${WEIGHTS}` : ""}&display=swap`;
}

/** The value for `font-family` / `--app-font`: the quoted family (safe: only letters, digits and spaces). */
export const cssFamily = (family: string) => `"${family}"`;

const loading = new Map<string, Promise<boolean>>();

function addSheet(family: string, href: string): Promise<boolean> {
  return new Promise((resolve) => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = href;
    link.crossOrigin = "anonymous"; // lets the PNG/PDF export read the font rules and files
    link.setAttribute("data-aibox-font", family);
    link.onload = () => resolve(true);
    link.onerror = () => {
      link.remove();
      resolve(false);
    };
    document.head.appendChild(link);
  });
}

/**
 * Loads a Google font once. Resolves true when its stylesheet loaded, false when Google doesn't know the family
 * or the request failed. A font with a single weight is retried without the weight list. The font files themselves
 * download when text first uses them (`display=swap`: text shows in the fallback font until then).
 */
export function loadGoogleFont(family: string): Promise<boolean> {
  if (!isValidFamily(family)) return Promise.resolve(false);
  if (family === BRAND_FONT_NAME) return Promise.resolve(true);
  const hit = loading.get(family);
  if (hit) return hit;
  const run = (async () => {
    if (await addSheet(family, stylesheetUrl(family, true))) return true;
    return addSheet(family, stylesheetUrl(family, false));
  })();
  loading.set(family, run);
  void run.then((ok) => {
    if (!ok) loading.delete(family); // let a later try (after a network blip) start again
  });
  return run;
}
