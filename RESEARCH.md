# Khảo sát nhu cầu — 05/12/2026

## Câu hỏi

Người dùng và doanh nghiệp nhỏ đang cần tự động hóa việc xử lý dữ liệu nào đủ thường xuyên để một dự án mã nguồn mở nhỏ có thể giải quyết hữu ích?

## Tín hiệu tìm thấy

### 1. Nhập hóa đơn từ PDF/ảnh vào Excel vẫn là công việc thủ công

Trong một thảo luận trên `r/smallbusiness`, chủ doanh nghiệp mô tả quy trình nhận hóa đơn PDF và nhập dòng hàng vào Excel. Có trường hợp được kể lại khoảng 50 hóa đơn/tuần, mất khoảng 4 giờ mỗi tuần; các phản hồi cũng chỉ ra chi phí và độ phức tạp của công cụ có sẵn. Đây là **bằng chứng định tính**, không phải số liệu đại diện cho toàn thị trường.

Nguồn:

- [How do you guys handle data entry from PDFs/Invoices without going crazy?](https://www.reddit.com/r/smallbusiness/comments/1p2of5v/how_do_you_guys_handle_data_entry_from/) — 21/11/2025.
- [How do you handle data entry from PDF invoices?](https://www.reddit.com/r/smallbusiness/comments/1wz0rac/how_do_you_handle_data_entry_from_pdf_invoices/) — 10/2026.

### 2. OCR là chưa đủ; validation và review là phần quan trọng

Các hướng dẫn xử lý hóa đơn năm 2026 mô tả cùng một pipeline: tiếp nhận, tiền xử lý, phân loại, trích xuất, kiểm tra, đối chiếu, review và chuyển dữ liệu. Các lỗi thường gặp gồm dòng hàng nhiều trang, sai số lượng/đơn giá, hóa đơn trùng, nhà cung cấp không khớp và tổng tiền không khớp.

Nguồn:

- [OCR Invoice Automation: The 2026 Advisory Guide for CPAs and EAs](https://unclekam.com/tax-strategy-blog/ocr-invoice-automation-the-2026-advisory-guide-for-cpas-and-eas/) — 04/12/2026.
- [Best OCR Software for Invoice Processing in 2026](https://invoicedataextraction.com/blog/best-ocr-software-for-invoice-processing) — 07/2026.
- [Invoice Processing Automation: Complete AP Workflow Guide for 2026](https://www.billsdeck.com/blog/invoice-processing-automation-ap-workflow-guide) — 06/2026.

### 3. Local-first là điểm khác biệt hữu ích cho bản demo

Người dùng có thể thử bằng dữ liệu mẫu mà không cần tạo tài khoản, cấp API key hoặc gửi chứng từ tài chính cho một server mới. PDF/OCR chạy trong browser; người dùng có thể xuất dữ liệu và xóa workspace cục bộ.

## Quyết định sản phẩm

Xây **Hóa Đơn Local** với phạm vi hẹp:

1. Một loại đầu vào rõ ràng: PDF/ảnh hóa đơn.
2. Một đầu ra hữu ích: Excel/CSV/JSON.
3. Một lớp an toàn rõ ràng: deterministic validation + human review.
4. Một kiến trúc đơn giản: static web app, không backend.
5. Một bộ test có thể kiểm chứng: parser unit tests, PDF integration, browser smoke và OCR sample.

## Những gì không kết luận

- Không kết luận sản phẩm này chính xác hơn các dịch vụ OCR thương mại.
- Không ngoại suy tần suất hoặc thời gian tiết kiệm từ vài bài đăng cộng đồng.
- Không tuyên bố tự động hóa 100% hoặc thay thế kế toán.
- Không coi dữ liệu demo là benchmark độ chính xác.

## Thước đo cho phiên bản tiếp theo

- Field-level precision/recall trên một tập hóa đơn ẩn danh có nhãn.
- Tỷ lệ hóa đơn cần sửa sau OCR.
- Thời gian review trung vị/hóa đơn.
- Tỷ lệ false positive/false negative của duplicate detection.
- Số layout mới cần thêm rule và chi phí bảo trì rule.