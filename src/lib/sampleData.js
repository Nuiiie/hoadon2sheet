import { parseInvoiceText, validateBatch } from "./invoiceParser";

const samples = [
  {
    fileName: "anphat-0000128.pdf",
    source: "pdf-text",
    text: `CÔNG TY CỔ PHẦN THIẾT BỊ SỐ AN PHÁT
Mã số thuế: 0312345678
HÓA ĐƠN GIÁ TRỊ GIA TĂNG
Ký hiệu: 1C26TAA
Số: 00000128
Ngày 28 tháng 11 năm 2026
Đơn vị mua hàng: Công ty TNHH Demo
STT Tên hàng hóa Đơn vị tính Số lượng Đơn giá Thành tiền
1 Laptop văn phòng cái 2 10.500.000 21.000.000
2 Balo chống sốc cái 5 700.000 3.500.000
Cộng tiền hàng: 24.500.000
Thuế GTGT (8%): 1.960.000
Tổng cộng tiền thanh toán: 26.460.000`,
  },
  {
    fileName: "mayviet-MCV-0941.pdf",
    source: "pdf-text",
    text: `CÔNG TY TNHH GIẢI PHÁP MÂY VIỆT
Mã số thuế: 0109876543
HÓA ĐƠN DỊCH VỤ
Số hóa đơn: MCV-2026-0941
Ngày hóa đơn: 28/11/2026
Description Unit Qty Unit price Amount
1 Cloud server subscription month 2 3.200.000 6.400.000
2 Monitoring service month 2 1.000.000 2.000.000
Subtotal: 8.400.000
VAT (10%): 840.000
Total: 9.240.000`,
  },
  {
    fileName: "saigon-office-88421.pdf",
    source: "pdf-text",
    text: `SAIGON OFFICE SUPPLIES JSC
Tax code: 0301122334
SALES INVOICE
Invoice No: SOS-88421
Invoice date: 27/11/2026
Description Unit Qty Unit price Amount
1 A4 recycled paper ream 20 95.000 1.900.000
2 Gel pen box 4 175.000 700.000
Subtotal: 2.600.000
VAT (8%): 208.000
Total: 2.808.000`,
  },
  {
    fileName: "anphat-0000128-forwarded.pdf",
    source: "ocr",
    text: `CÔNG TY CỔ PHẦN THIẾT BỊ SỐ AN PHÁT
Mã số thuế: 0312345678
HÓA ĐƠN GIÁ TRỊ GIA TĂNG
Ký hiệu: 1C26TAA
Số: 00000128
Ngày 28 tháng 11 năm 2026
1 Laptop văn phòng cái 2 10.500.000 21.000.000
2 Balo chống sốc cái 5 700.000 3.500.000
Cộng tiền hàng: 24.500.000
Thuế GTGT (8%): 1.960.000
Tổng cộng tiền thanh toán: 26.460.000`,
  },
  {
    fileName: "logistics-FTL-7781.jpg",
    source: "ocr",
    text: `CÔNG TY CỔ PHẦN LOGISTICS NHANH
Mã số thuế: 0315566778
HÓA ĐƠN VẬN CHUYỂN
Số hóa đơn: FTL-7781
Ngày hóa đơn: 26/11/2026
Description Unit Qty Unit price Amount
1 Domestic transport trip 5 2.500.000 12.500.000
Subtotal: 12.500.000
VAT (8%): 1.000.000
Total: 14.200.000`,
  },
];

export function createSampleInvoices() {
  const parsed = samples.map((sample) => parseInvoiceText(sample.text, {
    fileName: sample.fileName,
    source: sample.source,
  }));
  return validateBatch(parsed);
}