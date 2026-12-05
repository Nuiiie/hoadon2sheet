# Kiến trúc kỹ thuật

## Nguyên tắc

1. **Deterministic trước**: phép tính và validation chạy bằng JavaScript thuần, không để model “đoán” số tiền.
2. **Human review**: kết quả OCR hoặc bất thường luôn có đường quay lại cho con người.
3. **Local-first**: static app, không backend, không thu thập chứng từ.
4. **Testable**: parser và validator không phụ thuộc DOM.

## Luồng xử lý

### PDF text

`processor.js` dùng `pdfjs-dist` để lấy `textContent.items`. Các item được nhóm theo tọa độ `transform[5]`, sắp xếp theo trục Y giảm dần và X tăng dần để dựng dòng. Chỉ khi text layer có dưới 80 ký tự non-whitespace, pipeline mới chuyển sang OCR.

### Ảnh/PDF scan

PDF scan được render lên canvas ở scale 2. Tesseract.js tạo worker với ngôn ngữ `vie+eng`. Worker và language data được tải ở lần chạy đầu. Kết quả OCR được gắn `source: "ocr"` để validator luôn yêu cầu review.

### Parser

`invoiceParser.js` là module thuần:

- `normalizeDate`: `dd/mm/yyyy`, `yyyy-mm-dd`, “ngày … tháng … năm …`.
- `parseMoneyToken`: định dạng Việt Nam và quốc tế.
- `parseInvoiceText`: header, totals, line items, currency, tax code.
- `validateInvoice`: issue list, confidence và status.
- `validateBatch`: chạy lại validation toàn lô để duplicate detection đối xứng.

Parser cố ý không “sửa” tổng tiền khi sai. Ví dụ `100.000 + 8.000 ≠ 120.000` tạo issue lỗi và giữ nguyên giá trị nguồn.

## Data model chính

```js
{
  id: string,
  fileName: string,
  source: "pdf-text" | "ocr" | "text",
  supplier: string,
  taxCode: string,
  invoiceNo: string,
  serial: string,
  issueDate: "YYYY-MM-DD",
  currency: "VND" | "USD" | "EUR",
  subtotal: number | null,
  vat: number | null,
  total: number | null,
  lineItems: [{
    id: string,
    description: string,
    unit: string,
    quantity: number | null,
    unitPrice: number | null,
    amount: number | null
  }],
  rawText: string,
  pageCount: number,
  issues: [{ level: "error" | "warning" | "info", message: string }],
  confidence: number,
  status: "ready" | "review"
}
```

## Validation

- Required error: supplier, invoice number, total.
- Warning: issue date, OCR.
- Arithmetic error: subtotal + VAT khác total quá tolerance.
- Warning: tổng line amount khác subtotal quá tolerance.
- Duplicate error: cùng normalized supplier + invoice number + issue date + total.
- Confidence chỉ là chỉ báo UI, không phải xác suất thống kê.

## Export

`exportData.js` dùng SheetJS để tạo workbook nén. Text lấy từ chứng từ được prefix `'` nếu bắt đầu bằng ký tự có thể bị spreadsheet hiểu là công thức. JSON export loại `rawText`; XLSX/CSV không chứa text nguồn đầy đủ.

## Mở rộng layout mới

1. Ẩn danh hóa dữ liệu, không commit chứng từ thật.
2. Thêm test fixture vào `tests/invoiceParser.test.js`.
3. Chạy test để tái hiện lỗi.
4. Sửa label/rule trong `invoiceParser.js` với thay đổi nhỏ nhất.
5. Thêm validation nếu có cách kiểm tra chéo, thay vì chỉ tăng regex.
6. Chạy `npm test && npm run build`.

## Security notes

- PDF.js version được pin để tránh cập nhật tự động ngoài lockfile.
- Dependencies được kiểm tra bằng `npm audit` trong CI.
- Không render HTML lấy từ text hóa đơn; React escape mặc định.
- Không chèn text hóa đơn vào formula khi export.
- OCR/worker là mã bên thứ ba chạy trong browser; production có thể tự host worker/language data để kiểm soát supply chain chặt hơn.