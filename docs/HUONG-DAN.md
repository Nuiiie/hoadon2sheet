# Hướng dẫn sử dụng

## 1. Mở bàn làm việc

Khi mở ứng dụng lần đầu, bạn thấy dữ liệu demo. Demo cố ý có:

- một hóa đơn được gửi lại và bị phát hiện trùng;
- một hóa đơn có `tiền hàng + thuế` khác `tổng thanh toán`;
- các hóa đơn nguồn PDF text và OCR để thấy trạng thái khác nhau.

Bấm **Reset demo** nếu muốn khôi phục dữ liệu mẫu.

## 2. Thêm chứng từ

### PDF có text layer

Kéo PDF vào vùng upload hoặc bấm để chọn. PDF.js đọc text trực tiếp, không cần OCR nên thường nhanh hơn.

### Ảnh hoặc PDF scan

Chọn JPG, PNG, WEBP hoặc PDF scan. Tesseract.js sẽ OCR tiếng Việt và tiếng Anh. Lần đầu cần internet để tải worker và dữ liệu ngôn ngữ. Nên dùng ảnh thẳng, đủ sáng, không bị cắt mép; PDF scan chỉ OCR ba trang đầu trong bản này.

### Thử pipeline không cần tệp thật

Bấm **Tạo PDF mẫu và chạy thử pipeline**. Ứng dụng tạo một PDF thật bằng JavaScript và đưa chính tệp đó qua PDF.js → parser → validation.

## 3. Review

Bấm một dòng trong bảng để mở drawer.

- **Thông tin đã trích xuất**: sửa nhà cung cấp, MST, số/ký hiệu, ngày, tiền tệ và các số tiền.
- **Dòng hàng**: sửa mô tả, ĐVT, số lượng, đơn giá, thành tiền; thêm hoặc xóa dòng.
- **Text nguồn**: đối chiếu dữ liệu với text mà PDF.js/OCR đọc được.
- Bấm **Lưu & kiểm tra lại** để chạy lại toàn bộ rule trên cả lô.

Trạng thái **Cần review** xuất hiện khi có lỗi hoặc cảnh báo. OCR luôn cần review kể cả khi phép cộng đã khớp.

## 4. Xuất dữ liệu

Bấm **Xuất dữ liệu** và chọn:

- **XLSX**: `Hoa don` cho header, `Dong hang` cho line items, `Canh bao` cho lỗi/cảnh báo.
- **CSV**: bảng header UTF-8 có BOM để Excel đọc tiếng Việt.
- **JSON**: dữ liệu đã loại text nguồn, phù hợp để tích hợp tiếp.

Các ô text bắt đầu bằng `=`, `+`, `-`, `@` được thêm dấu nháy để giảm nguy cơ formula injection khi mở CSV/XLSX.

## 5. Lưu trữ và xóa

Kết quả trích xuất được lưu trong IndexedDB của trình duyệt. Tệp gốc không được upload hay lưu lên server. Bấm **Xóa dữ liệu khỏi trình duyệt** khi hoàn tất. Chế độ private hoặc chính sách trình duyệt có thể chặn lưu trữ; khi đó hãy xuất kết quả trước khi đóng tab.

## Giới hạn cần biết

- Tối đa 20 tệp/lượt, 15 MB/tệp.
- PDF text tối đa 10 trang; PDF scan/ảnh OCR tối đa 3 trang đầu mỗi PDF.
- Tối đa 100 dòng hàng/hóa đơn.
- Parser không phải AI tổng quát. Layout mới có thể cần bổ sung rule.
- Không xác thực hóa đơn với cơ quan thuế và không kiểm tra chữ ký số.
- Luôn đối chiếu tổng tiền, thuế và số hóa đơn trước khi nhập vào phần mềm kế toán.