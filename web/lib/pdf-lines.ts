/** Minimal shape of a pdf.js TextItem that we rely on. */
export interface PdfTextItem {
  str: string;
  /** [a, b, c, d, x, y] */
  transform: number[];
  width?: number;
  height?: number;
  hasEOL?: boolean;
}

/**
 * Rebuild readable lines from pdf.js text items. pdf.js returns text runs in
 * drawing order with coordinates; joining them blindly with spaces collapses a
 * whole page into one line, which hides every heading and bullet from the
 * parser. We group runs by baseline, sort them left-to-right, and insert spaces
 * only where there is a visible horizontal gap.
 */
export function pdfItemsToText(items: PdfTextItem[]): string {
  const runs = items
    .filter((i) => typeof i.str === "string" && i.transform?.length >= 6)
    .map((i) => ({
      str: i.str,
      x: i.transform[4],
      y: i.transform[5],
      w: i.width ?? 0,
      h: Math.abs(i.height || i.transform[3] || 10),
    }))
    .filter((r) => r.str.length > 0);
  if (runs.length === 0) return "";

  // Group runs whose baselines are within ~40% of the font height.
  runs.sort((a, b) => b.y - a.y || a.x - b.x);
  const lines: Array<{ y: number; h: number; runs: typeof runs }> = [];
  for (const r of runs) {
    const line = lines.find((l) => Math.abs(l.y - r.y) <= Math.max(2, Math.min(l.h, r.h) * 0.4));
    if (line) line.runs.push(r);
    else lines.push({ y: r.y, h: r.h, runs: [r] });
  }
  lines.sort((a, b) => b.y - a.y);

  const out: string[] = [];
  let prevY: number | null = null;
  let prevH = 0;
  for (const line of lines) {
    line.runs.sort((a, b) => a.x - b.x);
    let text = "";
    let lastEnd: number | null = null;
    let wideSpace = false;
    const fontH = line.h || 10;
    for (const r of line.runs) {
      // pdf.js emits whitespace-only runs that span the gap between columns.
      if (r.str.trim() === "") {
        if (r.w > fontH * 1.2) wideSpace = true;
        else if (text && !/\s$/.test(text)) text += " ";
        lastEnd = r.x + r.w;
        continue;
      }
      if (text) {
        const gap = lastEnd === null ? 0 : r.x - lastEnd;
        // Large gaps usually separate columns (e.g. "Company        2020 - 2023").
        if (wideSpace || gap > fontH * 1.2) text = text.trimEnd() + " | ";
        else if (gap > fontH * 0.15 && !/\s$/.test(text)) text += " ";
      }
      wideSpace = false;
      text += r.str;
      lastEnd = r.x + (r.w || r.str.length * fontH * 0.5);
    }
    // A big vertical jump means a new block; keep a blank line so headings stand alone.
    if (prevY !== null && prevY - line.y > Math.max(prevH, line.h) * 1.9) out.push("");
    out.push(text.replace(/\s+\|\s+$/, "").trimEnd());
    prevY = line.y;
    prevH = line.h;
  }
  return out.join("\n");
}
