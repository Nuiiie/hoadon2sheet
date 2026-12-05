import * as XLSX from "xlsx";

const safe = (value) => {
  if (typeof value !== "string") return value;
  return /^[=+\-@]/.test(value) ? `'${value}` : value;
};

const invoiceRow = (invoice) => ({
  "Tệp nguồn": safe(invoice.fileName),
  "Nhà cung cấp": safe(invoice.supplier),
  "Mã số thuế": safe(invoice.taxCode),
  "Số hóa đơn": safe(invoice.invoiceNo),
  "Ký hiệu": safe(invoice.serial),
  Ngày: invoice.issueDate,
  "Tiền tệ": invoice.currency,
  "Tiền hàng": invoice.subtotal,
  Thuế: invoice.vat,
  "Tổng thanh toán": invoice.total,
  "Nguồn đọc": invoice.source,
  "Độ tin cậy": `${invoice.confidence}%`,
  "Trạng thái": invoice.status === "ready" ? "Sẵn sàng" : "Cần review",
  "Cảnh báo": safe((invoice.issues || []).map((issue) => issue.message).join("; ")),
});

export function exportWorkbook(invoices) {
  const workbook = XLSX.utils.book_new();
  const summary = XLSX.utils.json_to_sheet(invoices.map(invoiceRow));
  summary["!cols"] = [
    { wch: 24 }, { wch: 34 }, { wch: 16 }, { wch: 18 }, { wch: 14 }, { wch: 12 },
    { wch: 10 }, { wch: 16 }, { wch: 14 }, { wch: 18 }, { wch: 12 }, { wch: 12 }, { wch: 14 }, { wch: 48 },
  ];
  XLSX.utils.book_append_sheet(workbook, summary, "Hoa don");

  const lines = invoices.flatMap((invoice) => (invoice.lineItems || []).map((line, index) => ({
    "Tệp nguồn": safe(invoice.fileName),
    "Số hóa đơn": safe(invoice.invoiceNo),
    "Nhà cung cấp": safe(invoice.supplier),
    STT: index + 1,
    "Mô tả": safe(line.description),
    "Đơn vị": safe(line.unit),
    "Số lượng": line.quantity,
    "Đơn giá": line.unitPrice,
    "Thành tiền": line.amount,
    "Tiền tệ": invoice.currency,
  })));
  const lineSheet = XLSX.utils.json_to_sheet(lines.length ? lines : [{ "Ghi chú": "Không có dòng hàng được nhận diện" }]);
  lineSheet["!cols"] = [{ wch: 24 }, { wch: 18 }, { wch: 30 }, { wch: 8 }, { wch: 48 }, { wch: 12 }, { wch: 12 }, { wch: 16 }, { wch: 18 }, { wch: 10 }];
  XLSX.utils.book_append_sheet(workbook, lineSheet, "Dong hang");

  const exceptions = invoices.flatMap((invoice) => (invoice.issues || []).map((issue) => ({
    "Tệp nguồn": safe(invoice.fileName),
    "Số hóa đơn": safe(invoice.invoiceNo),
    "Mức độ": issue.level,
    "Nội dung": safe(issue.message),
  })));
  const exceptionSheet = XLSX.utils.json_to_sheet(exceptions.length ? exceptions : [{ "Ghi chú": "Không có cảnh báo" }]);
  exceptionSheet["!cols"] = [{ wch: 26 }, { wch: 20 }, { wch: 12 }, { wch: 70 }];
  XLSX.utils.book_append_sheet(workbook, exceptionSheet, "Canh bao");

  const date = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(workbook, `hoa-don-${date}.xlsx`, { compression: true });
}

export function downloadCsv(invoices) {
  const sheet = XLSX.utils.json_to_sheet(invoices.map(invoiceRow));
  const csv = XLSX.utils.sheet_to_csv(sheet);
  const blob = new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" });
  triggerDownload(blob, `hoa-don-${new Date().toISOString().slice(0, 10)}.csv`);
}

export function downloadJson(invoices) {
  const clean = invoices.map(({ rawText, ...invoice }) => invoice);
  const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), invoices: clean }, null, 2)], { type: "application/json" });
  triggerDownload(blob, `hoa-don-${new Date().toISOString().slice(0, 10)}.json`);
}

export function triggerDownload(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}