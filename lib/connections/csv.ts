/** Tiny CSV helpers: enough to read a header row and to print a sample. Not a full parser. */

/** Splits one CSV line, honouring "quoted, values". */
export function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      out.push(cur.trim());
      cur = "";
    } else cur += ch;
  }
  out.push(cur.trim());
  return out;
}

/** Column names and the number of data rows of a CSV text. */
export function readCsvShape(text: string): { columns: string[]; rowCount: number } {
  const lines = text.replace(/^﻿/, "").split(/\r?\n/).filter((l) => l.trim());
  return { columns: lines.length ? splitCsvLine(lines[0]).filter(Boolean) : [], rowCount: Math.max(0, lines.length - 1) };
}

const cell = (v: string | number | null) => {
  const s = v === null ? "" : String(v);
  return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
};

/** CSV text from a header and rows (for the sample preview). */
export function toCsv(header: string[], rows: Array<Array<string | number | null>>): string {
  return [header.map(cell).join(","), ...rows.map((r) => r.map(cell).join(","))].join("\n");
}
