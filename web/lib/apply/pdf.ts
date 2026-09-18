/**
 * Minimal dependency-free PDF writer used to turn a tailored resume into a
 * parseable text PDF for ATS upload fields. Single-column Courier, like a
 * classic ATS-safe resume.
 */

const PAGE_W = 612;
const PAGE_H = 792;
const MARGIN = 54;
const FONT_SIZE = 10;
const LINE_H = 14;
const CHAR_W = FONT_SIZE * 0.6; // Courier advance width
const MAX_CHARS = Math.floor((PAGE_W - MARGIN * 2) / CHAR_W);
const LINES_PER_PAGE = Math.floor((PAGE_H - MARGIN * 2) / LINE_H);

function escapePdf(s: string): string {
  const replace: Record<string, string> = {
    "—": "-",
    "–": "-",
    "•": "-",
    "·": ".",
    "‘": "'",
    "’": "'",
    "“": '"',
    "”": '"',
    "…": "...",
    "₹": "Rs.",
  };
  let out = "";
  for (const ch of s) {
    const code = ch.charCodeAt(0);
    if (ch === "\\") out += "\\\\";
    else if (ch === "(") out += "\\(";
    else if (ch === ")") out += "\\)";
    else if (code >= 0x20 && code <= 0x7e) out += ch;
    else out += replace[ch] ?? "?";
  }
  return out;
}

function wrapLine(line: string): string[] {
  if (line.length <= MAX_CHARS) return [line];
  const words = line.split(/\s+/);
  const out: string[] = [];
  let cur = "";
  for (const word of words) {
    const next = cur ? `${cur} ${word}` : word;
    if (next.length <= MAX_CHARS) {
      cur = next;
    } else {
      if (cur) out.push(cur);
      cur = word;
    }
  }
  if (cur) out.push(cur);
  return out;
}

/** Build a single content-stream object body for the given visual lines. */
function contentStream(lines: string[]): string {
  const ops: string[] = [];
  let y = PAGE_H - MARGIN;
  for (const raw of lines) {
    for (const chunk of wrapLine(raw)) {
      ops.push(`1 0 0 1 ${MARGIN} ${y} Tm (${escapePdf(chunk)}) Tj`);
      y -= LINE_H;
      if (y < MARGIN) y = PAGE_H - MARGIN;
    }
    y -= LINE_H;
    if (y < MARGIN) y = PAGE_H - MARGIN;
  }
  const body = `BT\n/F1 ${FONT_SIZE} Tf\n${ops.join("\n")}\nET`;
  return body;
}

export function textToPdf(text: string): Buffer {
  const logical = text.replace(/\r\n/g, "\n").split("\n");

  // Paginate respecting the visual line budget.
  const visual: string[][] = [[]];
  let pageIndex = 0;
  let count = 0;
  const emitBlank = () => {
    if (count < LINES_PER_PAGE) {
      visual[pageIndex].push("");
      count++;
    }
  };
  for (const raw of logical) {
    if (raw.trim() === "") {
      emitBlank();
      continue;
    }
    for (const chunk of wrapLine(raw)) {
      if (count >= LINES_PER_PAGE) {
        visual.push([]);
        pageIndex++;
        count = 0;
      }
      visual[pageIndex].push(chunk);
      count++;
    }
  }
  // Drop trailing blank lines from each page.
  for (const page of visual) {
    while (page.length > 0 && page[page.length - 1] === "") page.pop();
  }

  const streams = visual.map((page) => contentStream(page));
  const pageCount = visual.length || 1;

  const objects: string[] = [];
  objects[1] = "<< /Type /Catalog /Pages 2 0 R >>";
  objects[2] = `<< /Type /Pages /Kids [${Array.from(
    { length: pageCount },
    (_, i) => `${3 + i} 0 R`,
  ).join(" ")}] /Count ${pageCount} >>`;
  for (let i = 0; i < pageCount; i++) {
    const pageNum = 3 + i;
    const contentNum = 3 + pageCount + i;
    objects[pageNum] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Contents ${contentNum} 0 R /Resources << /Font << /F1 ${3 + pageCount * 2} 0 R >> >> >>`;
  }
  for (let i = 0; i < pageCount; i++) {
    const contentNum = 3 + pageCount + i;
    const stream = streams[i];
    objects[contentNum] = `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`;
  }
  objects[3 + pageCount * 2] = "<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>";

  let doc = "%PDF-1.4\n";
  const offsets: number[] = [];
  for (let i = 1; i < objects.length; i++) {
    offsets[i] = doc.length;
    doc += `${i} 0 obj\n${objects[i]}\nendobj\n`;
  }
  const xrefStart = doc.length;
  doc += `xref\n0 ${objects.length}\n0000000000 65535 f \n`;
  for (let i = 1; i < objects.length; i++) {
    doc += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  doc += `trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;
  return Buffer.from(doc, "ascii");
}
