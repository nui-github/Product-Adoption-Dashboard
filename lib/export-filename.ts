/** "Adoption overview" -> "adoption-overview-2025-04-30" */
export function exportFilename(name: string, asOf: string): string {
  const slug = name
    .normalize("NFKD")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();
  return `${slug || "dashboard"}-${asOf}`;
}
