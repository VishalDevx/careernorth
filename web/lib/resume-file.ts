"use client";

import type { MutableRefObject, DragEvent, ChangeEvent } from "react";
import { pdfItemsToText, type PdfTextItem } from "./pdf-lines";

export const MAX_RESUME_BYTES = 5 * 1024 * 1024;
export const ACCEPTED_RESUME_TYPES = ".pdf,.txt,.md,.markdown,.text";

/**
 * Extract plain text from an uploaded resume file.
 * PDFs are parsed with pdfjs-dist (line layout preserved); text/markdown are read directly.
 */
export async function readResumeFile(file: File): Promise<{ text: string; name: string }> {
  if (file.size > MAX_RESUME_BYTES) {
    throw new Error("That file is larger than 5 MB. Export a lighter PDF or paste the text instead.");
  }
  if (/\.(docx?|pages|odt|rtf)$/i.test(file.name)) {
    throw new Error("Word files aren't supported yet. Save as PDF (File → Save as → PDF) or paste the text.");
  }

  if (/\.pdf$/i.test(file.name) || file.type === "application/pdf") {
    const pdfjs = await import("pdfjs-dist");
    pdfjs.GlobalWorkerOptions.workerSrc = new URL(
      "pdfjs-dist/build/pdf.worker.min.mjs",
      import.meta.url,
    ).toString();
    const data = await file.arrayBuffer();
    const pdf = await pdfjs.getDocument({ data }).promise;
    const pages: string[] = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      pages.push(pdfItemsToText(content.items as PdfTextItem[]));
    }
    const text = pages.join("\n\n").trim();
    if (text.length < 40) {
      throw new Error(
        "This PDF has no selectable text (it is probably a scanned image). Export it from your editor as a text PDF, or paste the text.",
      );
    }
    return { text, name: file.name };
  }

  const text = await file.text();
  return { text, name: file.name };
}

export function useDropzone(
  onFile: (file: File) => void,
  inputRef: MutableRefObject<HTMLInputElement | null>,
) {
  function onDrop(e: DragEvent) {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) onFile(file);
  }
  function onDragOver(e: DragEvent) {
    e.preventDefault();
  }
  function onSelect(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) onFile(file);
    // Allow picking the same file again after an error.
    e.target.value = "";
  }
  function openPicker() {
    inputRef.current?.click();
  }
  return { onDrop, onDragOver, onSelect, openPicker };
}
