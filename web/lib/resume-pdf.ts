import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";

/**
 * Render plain-text resume / cover letter into a clean, single-column,
 * ATS-friendly PDF (real text, standard fonts, no tables or images).
 *
 * Resume text conventions (as produced by the apply kit):
 *   line 1            → name
 *   lines until blank → contact details
 *   UPPERCASE line    → section heading
 *   "- " / "• " line  → bullet
 */

const A4: [number, number] = [595.28, 841.89];
const MARGIN = 50;
const INK = rgb(0.1, 0.12, 0.16);
const MUTED = rgb(0.35, 0.38, 0.45);
const ACCENT = rgb(0.15, 0.35, 0.85);

// Standard PDF fonts only cover WinAnsi; map common Unicode and drop the rest.
const REPLACE: Record<string, string> = {
  "₹": "Rs. ",
  "→": "->",
  "←": "<-",
  "✓": "-",
  "✔": "-",
  "●": "•",
  "▪": "•",
  "◦": "•",
  "➢": "•",
  "►": "•",
  "": "•",
  " ": " ",
  " ": " ",
  " ": " ",
  "≥": ">=",
  "≤": "<=",
};
const WINANSI_EXTRA = new Set("€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ");

export function toWinAnsi(text: string): string {
  let out = "";
  for (const ch of text) {
    if (REPLACE[ch] !== undefined) out += REPLACE[ch];
    else if (ch === "\n" || ch === "\t") out += ch === "\t" ? " " : ch;
    else if ((ch.codePointAt(0) ?? 0) < 256 && (ch.codePointAt(0) ?? 0) >= 32) out += ch;
    else if (WINANSI_EXTRA.has(ch)) out += ch;
    // anything else (emoji, CJK…) is dropped rather than crashing the export
  }
  return out;
}

class Writer {
  page: PDFPage;
  y: number;
  constructor(
    private doc: PDFDocument,
    public regular: PDFFont,
    public bold: PDFFont,
  ) {
    this.page = doc.addPage(A4);
    this.y = A4[1] - MARGIN;
  }
  get width() {
    return A4[0] - MARGIN * 2;
  }
  ensure(h: number) {
    if (this.y - h < MARGIN) {
      this.page = this.doc.addPage(A4);
      this.y = A4[1] - MARGIN;
    }
  }
  wrap(text: string, font: PDFFont, size: number, width: number): string[] {
    const words = text.split(/\s+/).filter(Boolean);
    const lines: string[] = [];
    let line = "";
    for (const w of words) {
      const next = line ? `${line} ${w}` : w;
      if (font.widthOfTextAtSize(next, size) <= width) line = next;
      else {
        if (line) lines.push(line);
        // A single very long token (URL): hard-break it.
        let rest = w;
        while (font.widthOfTextAtSize(rest, size) > width && rest.length > 1) {
          let cut = rest.length - 1;
          while (cut > 1 && font.widthOfTextAtSize(rest.slice(0, cut), size) > width) cut--;
          lines.push(rest.slice(0, cut));
          rest = rest.slice(cut);
        }
        line = rest;
      }
    }
    if (line) lines.push(line);
    return lines;
  }
  text(
    text: string,
    opts: { font?: PDFFont; size?: number; color?: ReturnType<typeof rgb>; indent?: number; gap?: number; bullet?: boolean } = {},
  ) {
    const font = opts.font ?? this.regular;
    const size = opts.size ?? 10;
    const indent = opts.indent ?? 0;
    const lead = size * 1.38;
    const lines = this.wrap(text, font, size, this.width - indent);
    lines.forEach((l, i) => {
      this.ensure(lead);
      if (opts.bullet && i === 0) {
        this.page.drawText("•", { x: MARGIN + indent - 10, y: this.y - size, size, font: this.regular, color: INK });
      }
      this.page.drawText(l, { x: MARGIN + indent, y: this.y - size, size, font, color: opts.color ?? INK });
      this.y -= lead;
    });
    this.y -= opts.gap ?? 0;
  }
  rule() {
    this.page.drawLine({
      start: { x: MARGIN, y: this.y },
      end: { x: MARGIN + this.width, y: this.y },
      thickness: 0.6,
      color: rgb(0.82, 0.84, 0.88),
    });
    this.y -= 7;
  }
}

const isHeading = (l: string) => l.length <= 45 && /^[A-Z][A-Z0-9 &/,'()-]+$/.test(l) && /[A-Z]{3}/.test(l);
const BULLET = /^\s*(?:[-•*·–>]|\d+[.)])\s+/;

export async function resumeToPdf(resumeText: string, title = "Resume"): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(title);
  doc.setCreator("CareerNorth");
  const w = new Writer(doc, await doc.embedFont(StandardFonts.Helvetica), await doc.embedFont(StandardFonts.HelveticaBold));

  const lines = toWinAnsi(resumeText).replace(/\r\n?/g, "\n").split("\n");
  let i = 0;
  while (i < lines.length && !lines[i].trim()) i++;

  // Header: name, then contact lines until the first blank line or heading.
  if (i < lines.length) {
    w.text(lines[i].trim(), { font: w.bold, size: 20, gap: 2 });
    i++;
  }
  const contact: string[] = [];
  while (i < lines.length && lines[i].trim() && !isHeading(lines[i].trim())) {
    contact.push(lines[i].trim());
    i++;
  }
  if (contact.length) w.text(contact.join("  |  "), { size: 9.5, color: MUTED, gap: 6 });

  let first = true;
  for (; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    if (isHeading(line)) {
      w.y -= first ? 4 : 8;
      first = false;
      w.ensure(30);
      w.text(line, { font: w.bold, size: 11, color: ACCENT, gap: 1 });
      w.rule();
    } else if (BULLET.test(line)) {
      w.text(line.replace(BULLET, ""), { indent: 14, bullet: true, gap: 1.5 });
    } else {
      // A role line like "Acme — Engineer | 2020 - 2023" reads better in bold.
      const roleLike = /\b(19|20)\d{2}\b/.test(line) && line.length < 110;
      w.text(line, { font: roleLike ? w.bold : w.regular, gap: 2 });
    }
  }
  return doc.save();
}

export async function letterToPdf(letter: string, sender: { name?: string; contact?: string } = {}): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(`Cover letter${sender.name ? ` - ${sender.name}` : ""}`);
  doc.setCreator("CareerNorth");
  const w = new Writer(doc, await doc.embedFont(StandardFonts.Helvetica), await doc.embedFont(StandardFonts.HelveticaBold));
  if (sender.name) w.text(toWinAnsi(sender.name), { font: w.bold, size: 16, gap: 1 });
  if (sender.contact) w.text(toWinAnsi(sender.contact), { size: 9.5, color: MUTED, gap: 4 });
  if (sender.name || sender.contact) w.rule();
  w.text(new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }), {
    size: 10,
    color: MUTED,
    gap: 10,
  });
  for (const para of toWinAnsi(letter).replace(/\r\n?/g, "\n").split(/\n\s*\n/)) {
    const lines = para.split("\n").map((l) => l.trim()).filter(Boolean);
    // Keep short sign-off lines ("Best,\nName") on their own lines.
    if (lines.length > 1 && lines.every((l) => l.length < 40)) lines.forEach((l) => w.text(l, { size: 10.5 }));
    else w.text(lines.join(" "), { size: 10.5 });
    w.y -= 8;
  }
  return doc.save();
}

/** Trigger a browser download of PDF bytes. */
export function downloadPdf(bytes: Uint8Array, filename: string) {
  const blob = new Blob([bytes as BlobPart], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function pdfFileName(name: string | undefined, company: string | undefined, kind: string): string {
  const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return [slug(name || "candidate"), kind, company ? slug(company) : ""].filter(Boolean).join("-") + ".pdf";
}
