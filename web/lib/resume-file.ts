"use client";

import type { MutableRefObject, DragEvent, ChangeEvent } from "react";

/**
 * Extract plain text from an uploaded resume file.
 * PDFs are parsed with pdfjs-dist; text/markdown are read directly.
 */
export async function readResumeFile(
  file: File,
): Promise<{ text: string; name: string }> {
  if (/\.pdf$/i.test(file.name) || file.type === "application/pdf") {
    const { getDocument } = await import("pdfjs-dist");
    const { GlobalWorkerOptions } = await import("pdfjs-dist");
    GlobalWorkerOptions.workerSrc = new URL(
      "pdfjs-dist/build/pdf.worker.min.mjs",
      import.meta.url,
    ).toString();
    const data = await file.arrayBuffer();
    const pdf = await getDocument({ data }).promise;
    let text = "";
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      text += content.items
        .map((item) => ("str" in item ? item.str : ""))
        .join(" ") + "\n";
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
  }
  function openPicker() {
    inputRef.current?.click();
  }
  return { onDrop, onDragOver, onSelect, openPicker };
}
