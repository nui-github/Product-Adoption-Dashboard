/** "Adoption overview" -> "adoption-overview-2025-04-30" */
export function exportFilename(name: string, asOf: string): string {
  // Keep letters, digits and combining marks (\p{M}): Thai vowels and tone marks are
  // marks, so dropping them turned "ภาพรวมการใช้งาน" into "ภาพรวมการใช-งาน".
  const slug = name
    .normalize("NFC")
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();
  return `${slug || "dashboard"}-${asOf}`;
}
