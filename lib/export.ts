/**
 * Client-side export of the dashboard canvas (the element with the report header,
 * grid and footer). Libraries load on demand so they don't weigh on first paint.
 * Elements marked `data-export-ignore` (edit controls, resize handles) are skipped.
 */
async function renderPng(node: HTMLElement): Promise<{ dataUrl: string; width: number; height: number }> {
  const { toPng } = await import("html-to-image");
  const background = getComputedStyle(document.body).backgroundColor;
  const dataUrl = await toPng(node, {
    pixelRatio: 2,
    backgroundColor: background,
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
  const { dataUrl } = await renderPng(node);
  download(dataUrl, `${filename}.png`);
}

export async function exportPdf(node: HTMLElement, filename: string) {
  const [{ dataUrl, width, height }, { jsPDF }] = await Promise.all([renderPng(node), import("jspdf")]);
  const pdf = new jsPDF({
    orientation: width >= height ? "landscape" : "portrait",
    unit: "px",
    format: [width, height],
    hotfixes: ["px_scaling"],
  });
  pdf.addImage(dataUrl, "PNG", 0, 0, width, height);
  pdf.save(`${filename}.pdf`);
}

/** "Adoption overview" -> "adoption-overview-2025-04-30" */
export function exportFilename(name: string, asOf: string): string {
  const slug = name
    .normalize("NFKD")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();
  return `${slug || "dashboard"}-${asOf}`;
}
