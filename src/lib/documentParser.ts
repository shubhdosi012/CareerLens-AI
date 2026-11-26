import * as mammoth from "mammoth";
import * as pdfjsLib from "pdfjs-dist";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export const MAX_RESUME_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

export interface ExtractedResumeFile {
  fileName: string;
  fileSize: number;
  fileType: "pdf" | "docx" | "txt";
  text: string;
  pageCount?: number;
}

export function validateResumeFile(file: File): string | null {
  if (!file) return "No file selected.";
  if (file.size === 0) return "The selected file is empty.";
  if (file.size > MAX_RESUME_FILE_BYTES) {
    return "File exceeds the 5 MB limit. Please upload a smaller PDF or DOCX file.";
  }

  const lower = file.name.toLowerCase();
  const isPdf = lower.endsWith(".pdf") || file.type === "application/pdf";
  const isDocx =
    lower.endsWith(".docx") ||
    file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  const isTxt = lower.endsWith(".txt") || file.type === "text/plain";

  if (!isPdf && !isDocx && !isTxt) {
    return "Unsupported file type. Please upload a PDF, DOCX, or TXT resume.";
  }
  return null;
}

export async function extractTextFromResumeFile(file: File): Promise<ExtractedResumeFile> {
  const validationError = validateResumeFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const lower = file.name.toLowerCase();

  if (lower.endsWith(".txt") || file.type === "text/plain") {
    const text = (await file.text()).trim();
    if (!text) throw new Error("No readable text found inside the TXT file.");
    return {
      fileName: file.name,
      fileSize: file.size,
      fileType: "txt",
      text,
    };
  }

  if (lower.endsWith(".docx")) {
    const arrayBuffer = await file.arrayBuffer();
    const result = await mammoth.extractRawText({ arrayBuffer });
    const text = result.value.replace(/\n{3,}/g, "\n\n").trim();
    if (!text || text.length < 20) {
      throw new Error("Could not extract readable text from this DOCX file. Try saving a clean text-based DOCX.");
    }
    return {
      fileName: file.name,
      fileSize: file.size,
      fileType: "docx",
      text,
    };
  }

  // PDF extraction via pdfjs-dist
  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
  const pdf = await loadingTask.promise;

  const pageTexts: string[] = [];
  for (let i = 1; i <= pdf.numPages; i += 1) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const lines: string[] = [];
    let lastY: number | null = null;
    let currentLine = "";

    for (const item of content.items) {
      if ("str" in item) {
        const y = Array.isArray(item.transform) ? item.transform[5] : null;
        if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) {
          if (currentLine.trim()) lines.push(currentLine.trim());
          currentLine = item.str;
        } else {
          currentLine += (currentLine && item.str && !currentLine.endsWith(" ") ? " " : "") + item.str;
        }
        lastY = y;
      }
    }
    if (currentLine.trim()) lines.push(currentLine.trim());
    pageTexts.push(lines.join("\n"));
  }

  const text = pageTexts.join("\n\n").trim();
  if (!text || text.length < 20) {
    throw new Error(
      "This PDF appears to be a scanned image without selectable text. Please upload a text-based PDF or DOCX, or paste your resume text directly."
    );
  }

  return {
    fileName: file.name,
    fileSize: file.size,
    fileType: "pdf",
    text,
    pageCount: pdf.numPages,
  };
}
