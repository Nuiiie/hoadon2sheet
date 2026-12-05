# Contributing

Cảm ơn bạn đã đóng góp cho Hóa Đơn Local.

## Quy trình

1. Fork và tạo branch từ `main`.
2. Chạy `npm ci`.
3. Với parser/layout mới, thêm test trước hoặc cùng thay đổi.
4. Chạy `npm test` và `npm run build`.
5. Mở pull request mô tả rõ input, output và giới hạn.

## Dữ liệu kiểm thử

- Không commit hóa đơn thật, mã số thuế thật, thông tin khách hàng hoặc token.
- Dùng dữ liệu giả lập hoặc đã được phép công bố.
- Ưu tiên fixture nhỏ tái hiện một lỗi cụ thể.
- Không tăng regex phức tạp nếu có thể tách hàm và test rõ hơn.

## Commit

Commit message ngắn, mô tả hành vi thay đổi. Ví dụ:

```text
fix: avoid matching Subtotal as invoice total
test: add Vietnamese invoice line item fixture
docs: document OCR page limits
```

## Phạm vi

Các đóng góp phù hợp: parser, validation, accessibility, export, test, tài liệu và localization. Các tích hợp kế toán/ERP nên bắt đầu bằng adapter tách biệt, không làm lộ dữ liệu cục bộ.