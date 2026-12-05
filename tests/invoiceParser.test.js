import { describe, expect, it } from "vitest";
import { normalizeDate, parseInvoiceText, parseMoneyToken, validateBatch, validateInvoice } from "../src/lib/invoiceParser.js";
import { createSampleInvoices } from "../src/lib/sampleData.js";

describe("money and date normalization", () => {
  it("parses Vietnamese thousands and decimals", () => {
    expect(parseMoneyToken("26.460.000")).toBe(26460000);
    expect(parseMoneyToken("1.234.567,89")).toBe(1234567.89);
    expect(parseMoneyToken("12,5")).toBe(12.5);
  });

  it("parses international formats", () => {
    expect(parseMoneyToken("1,234,567.89", "USD")).toBe(1234567.89);
    expect(parseMoneyToken("4,500,000", "USD")).toBe(4500000);
    expect(parseMoneyToken("1250.50", "USD")).toBe(1250.5);
  });

  it("normalizes common invoice dates", () => {
    expect(normalizeDate("28/11/2026")).toBe("2026-11-28");
    expect(normalizeDate("2026-11-28")).toBe("2026-11-28");
    expect(normalizeDate("Ngày 28 tháng 11 năm 2026")).toBe("2026-11-28");
  });
});

describe("invoice parser", () => {
  const vietnamese = `CÔNG TY CỔ PHẦN THIẾT BỊ SỐ AN PHÁT
Mã số thuế: 0312345678
HÓA ĐƠN GIÁ TRỊ GIA TĂNG
Ký hiệu: 1C26TAA
Số: 00000128
Ngày 28 tháng 11 năm 2026
STT Tên hàng hóa Đơn vị tính Số lượng Đơn giá Thành tiền
1 Laptop văn phòng cái 2 10.500.000 21.000.000
2 Balo chống sốc cái 5 700.000 3.500.000
Cộng tiền hàng: 24.500.000
Thuế GTGT (8%): 1.960.000
Tổng cộng tiền thanh toán: 26.460.000`;

  it("extracts Vietnamese header, totals and line items", () => {
    const invoice = validateInvoice(parseInvoiceText(vietnamese, { fileName: "test.pdf" }));
    expect(invoice.supplier).toContain("AN PHÁT");
    expect(invoice.taxCode).toBe("0312345678");
    expect(invoice.invoiceNo).toBe("00000128");
    expect(invoice.serial).toBe("1C26TAA");
    expect(invoice.issueDate).toBe("2026-11-28");
    expect(invoice.subtotal).toBe(24500000);
    expect(invoice.vat).toBe(1960000);
    expect(invoice.total).toBe(26460000);
    expect(invoice.lineItems).toHaveLength(2);
    expect(invoice.lineItems[0]).toMatchObject({ quantity: 2, unitPrice: 10500000, amount: 21000000 });
    expect(invoice.status).toBe("ready");
  });

  it("extracts English invoices", () => {
    const invoice = parseInvoiceText(`ACME VIETNAM CO., LTD\nTax code: 0101234567\nSALES INVOICE\nInvoice No: INV-2026-0042\nInvoice date: 05/12/2026\nDescription Unit Qty Unit price Amount\n1 Cloud server subscription month 1 4,500,000 4,500,000\nSubtotal: 7,000,000\nVAT (10%): 700,000\nTotal: 7,700,000`);
    expect(invoice.supplier).toBe("ACME VIETNAM CO., LTD");
    expect(invoice.invoiceNo).toBe("INV-2026-0042");
    expect(invoice.total).toBe(7700000);
    expect(invoice.lineItems[0].amount).toBe(4500000);
  });

  it("flags arithmetic mismatches instead of silently correcting them", () => {
    const invoice = validateInvoice(parseInvoiceText("Vendor A\nInvoice No: A-1\nDate: 01/12/2026\nSubtotal: 100.000\nVAT: 8.000\nTotal: 120.000"));
    expect(invoice.status).toBe("review");
    expect(invoice.issues.some((issue) => issue.level === "error" && issue.message.includes("không khớp"))).toBe(true);
  });

  it("always routes OCR output through review", () => {
    const invoice = validateInvoice(parseInvoiceText("Vendor A\nInvoice No: A-1\nDate: 01/12/2026\nTotal: 100.000", { source: "ocr" }));
    expect(invoice.status).toBe("review");
    expect(invoice.issues.some((issue) => issue.message.includes("OCR"))).toBe(true);
  });

  it("warns when a scanned PDF has pages beyond the OCR limit", () => {
    const invoice = validateInvoice(parseInvoiceText("Vendor A\nInvoice No: A-1\nDate: 01/12/2026\nTotal: 100.000", { source: "ocr", pageCount: 5 }));
    expect(invoice.issues.some((issue) => issue.message.includes("3 trang đầu"))).toBe(true);
  });
});

describe("batch validation and demo", () => {
  it("detects duplicate invoices in either direction", () => {
    const first = parseInvoiceText("Vendor A\nInvoice No: A-1\nDate: 01/12/2026\nTotal: 100.000", { fileName: "a.pdf" });
    const second = { ...first, id: "second", fileName: "a-forwarded.pdf" };
    const result = validateBatch([first, second]);
    expect(result[0].status).toBe("review");
    expect(result[1].issues.some((issue) => issue.message.includes("trùng"))).toBe(true);
  });

  it("ships a demo with deliberate exceptions", () => {
    const result = createSampleInvoices();
    expect(result).toHaveLength(5);
    expect(result.some((invoice) => invoice.issues.some((issue) => issue.message.includes("trùng")))).toBe(true);
    expect(result.some((invoice) => invoice.issues.some((issue) => issue.message.includes("không khớp")))).toBe(true);
  });
});