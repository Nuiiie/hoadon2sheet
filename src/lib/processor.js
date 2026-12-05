import { parseInvoiceText, validateInvoice } from "./invoiceParser";

const MAX_FILE_SIZE = 15 * 1024 * 1024;
const MAX_TEXT_PAGES = 10;
const MAX_OCR_PAGES = 3;

export function isSupportedFile(file) {
  return /\.(pdf|png|jpe?g|webp|txt)$/i.test(file.name);
}

export async function processInvoiceFile(file, onProgress = () => {}) {
  if (!isSupportedFile(file)) throw new Error("Chỉ hỗ trợ PDF, PNG, JPG, WEBP hoặc TXT");
  if (file.size > MAX_FILE_SIZE) throw new Error("Tệp vượt quá giới hạn 15 MB");

  const extension = file.name.split(".").pop().toLowerCase();
  if (extension === "txt") {
    onProgress({ stage: "reading", progress: 35 });
    const text = await file.text();
    return validateInvoice(parseInvoiceText(text, { fileName: file.name, source: "text" }));
  }

  if (["png", "jpg", "jpeg", "webp"].includes(extension)) {
    onProgress({ stage: "ocr", progress: 5 });
    const text = await recognizeImage(file, (progress) => onProgress({ stage: "ocr", progress: Math.round(progress * 100) }));
    return validateInvoice(parseInvoiceText(text, { fileName: file.name, source: "ocr" }));
  }

  onProgress({ stage: "reading", progress: 4 });
  const pdfjs = await import("pdfjs-dist");
  const { default: workerUrl } = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
  const data = new Uint8Array(await file.arrayBuffer());
  const pdf = await pdfjs.getDocument({ data }).promise;
  const pageCount = pdf.numPages;
  const pagesToRead = Math.min(pageCount, MAX_TEXT_PAGES);
  const pageText = [];

  for (let pageNumber = 1; pageNumber <= pagesToRead; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber);
    const content = await page.getTextContent();
    const rows = new Map();
    for (const item of content.items) {
      if (!("str" in item) || !item.str.trim()) continue;
      const y = Math.round(item.transform[5] / 3) * 3;
      if (!rows.has(y)) rows.set(y, []);
      rows.get(y).push({ x: item.transform[4], text: item.str });
    }
    const lines = [...rows.entries()]
      .sort((a, b) => b[0] - a[0])
      .map(([, items]) => items.sort((a, b) => a.x - b.x).map((item) => item.text).join(" "));
    pageText.push(lines.join("\n"));
    onProgress({ stage: "reading", progress: Math.round(8 + (pageNumber / pagesToRead) * 55) });
  }

  const textLayer = pageText.join("\n").trim();
  let text = textLayer;
  let source = "pdf-text";
  if (textLayer.replace(/\s/g, "").length < 80) {
    source = "ocr";
    const ocrPages = [];
    const count = Math.min(pageCount, MAX_OCR_PAGES);
    for (let pageNumber = 1; pageNumber <= count; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      const viewport = page.getViewport({ scale: 2 });
      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      const context = canvas.getContext("2d", { alpha: false });
      await page.render({ canvasContext: context, viewport }).promise;
      const pageOcr = await recognizeImage(canvas, (progress) => {
        const overall = ((pageNumber - 1) + progress) / count;
        onProgress({ stage: "ocr", progress: Math.round(65 + overall * 32) });
      });
      ocrPages.push(pageOcr);
      canvas.width = 1;
      canvas.height = 1;
    }
    text = ocrPages.join("\n");
  }

  const parsed = parseInvoiceText(text, { fileName: file.name, source, pageCount });
  return validateInvoice(parsed);
}

async function recognizeImage(image, onProgress) {
  const { createWorker } = await import("tesseract.js");
  const worker = await createWorker("vie+eng", 1, {
    logger: (message) => {
      if (message.status === "recognizing text") onProgress(message.progress || 0);
    },
  });
  try {
    const { data } = await worker.recognize(image);
    onProgress(1);
    return data.text || "";
  } finally {
    await worker.terminate();
  }
}

export const PROCESSING_LIMITS = { MAX_FILE_SIZE, MAX_TEXT_PAGES, MAX_OCR_PAGES };