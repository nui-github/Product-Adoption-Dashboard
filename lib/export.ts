/**
 * Client-side export of the dashboard canvas (the element with the report header,
 * grid and footer). Libraries load on demand so they don't weigh on first paint.
 * Elements marked `data-export-ignore` (edit controls, resize handles) are skipped.
 */
/**
 * PNG for the image download (lossless, sharp text). JPEG for the PDF: jsPDF stores
 * PNG pixels almost uncompressed (~19 MB for one dashboard), JPEG keeps it near 1 MB.
 */
/**
 * The page background (a preset or the person's photo) lives outside the exported element, so it is painted
 * onto the copy that gets rendered. The glass blur can't be captured by html-to-image: panels stay see-through.
 */
function pageBackground(): Partial<CSSStyleDeclaration> {
  const layer = document.querySelector<HTMLElement>("[data-app-bg]");
  if (!layer) return {};
  const cs = getComputedStyle(layer);
  const img = layer.querySelector("img");
  const scrim = layer.querySelector(".app-bg-scrim");
  const base = { backgroundSize: "cover", backgroundPosition: "center", backgroundRepeat: "no-repeat" };
  if (img?.src) {
    const dim = scrim ? getComputedStyle(scrim).backgroundColor : "transparent";
    return { ...base, backgroundImage: `linear-gradient(${dim}, ${dim}), url("${img.src}")` };
  }
  return cs.backgroundImage !== "none" ? { ...base, backgroundImage: cs.backgroundImage } : {};
}

async function render(
  node: HTMLElement,
  format: "png" | "jpeg",
): Promise<{ dataUrl: string; width: number; height: number }> {
  const { toPng, toJpeg } = await import("html-to-image");
  const background = getComputedStyle(document.body).backgroundColor;
  const dataUrl = await (format === "png" ? toPng : toJpeg)(node, {
    quality: 0.92,
    pixelRatio: 2,
    backgroundColor: background,
    style: pageBackground() as Record<string, string>,
    cacheBust: true,
    filter: (el) =>
      !(el instanceof HTMLElement) ||
      (!el.hasAttribute("data-export-ignore") && !el.classList.contains("react-resizable-handle")),
  });
  return { dataUrl, width: node.offsetWidth, height: node.offsetHeight };
}

function download(href: string, filename: string) {
  const a = document.createElement("a");
  a.href = href;
  a.download = filename;
  a.click();
}

export async function exportPng(node: HTMLElement, filename: string) {
  const { dataUrl } = await render(node, "png");
  download(dataUrl, `${filename}.png`);
}

export async function exportPdf(node: HTMLElement, filename: string) {
  const [{ dataUrl, width, height }, { jsPDF }] = await Promise.all([render(node, "jpeg"), import("jspdf")]);
  const pdf = new jsPDF({
    orientation: width >= height ? "landscape" : "portrait",
    unit: "px",
    format: [width, height],
    hotfixes: ["px_scaling"],
  });
  pdf.addImage(dataUrl, "JPEG", 0, 0, width, height);
  pdf.save(`${filename}.pdf`);
}

