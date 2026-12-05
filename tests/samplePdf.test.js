import { describe, expect, it } from "vitest";
import { createSamplePdfBlob } from "../src/lib/samplePdf.js";
import { parseInvoiceText, validateInvoice } from "../src/lib/invoiceParser.js";

describe("generated sample PDF", () => {
  it("is a readable PDF and survives the real text extraction path", async () => {
    const blob = createSamplePdfBlob();
    expect(blob.type).toBe("application/pdf");
    const data = new Uint8Array(await blob.arrayBuffer());
    expect(new TextDecoder().decode(data.slice(0, 5))).toBe("%PDF-");

    const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
    const pdf = await pdfjs.getDocument({ data, disableWorker: true }).promise;
    const page = await pdf.getPage(1);
    const content = await page.getTextContent();
    const rows = new Map();
    for (const item of content.items) {
      const y = Math.round(item.transform[5] / 3) * 3;
      if (!rows.has(y)) rows.set(y, []);
      rows.get(y).push({ x: item.transform[4], text: item.str });
    }
    const text = [...rows.entries()].sort((a, b) => b[0] - a[0]).map(([, items]) => items.sort((a, b) => a.x - b.x).map((item) => item.text).join(" ")).join("\n");
    const invoice = validateInvoice(parseInvoiceText(text, { fileName: "sample.pdf", source: "pdf-text" }));
    expect(invoice.invoiceNo).toBe("INV-2026-0042");
    expect(invoice.total).toBe(7700000);
    expect(invoice.lineItems).toHaveLength(2);
    expect(invoice.status).toBe("ready");
    await pdf.destroy();
  }, 20000);
});