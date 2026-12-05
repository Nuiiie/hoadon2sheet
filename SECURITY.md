# Security Policy

## Báo cáo lỗ hổng

Không mở public issue cho lỗ hổng có thể khai thác hoặc dữ liệu nhạy cảm. Hãy liên hệ maintainer của repository qua kênh riêng và cung cấp:

- phiên bản/commit bị ảnh hưởng;
- bước tái hiện tối thiểu;
- tác động dự kiến;
- bản vá đề xuất nếu có.

## Nguyên tắc xử lý dữ liệu

- Không đính kèm hóa đơn thật trong issue.
- Không gửi dữ liệu khách hàng hoặc thông tin đăng nhập.
- Local-first không có nghĩa là tuyệt đối an toàn: máy bị nhiễm mã độc, extension độc hại hoặc dependency bị xâm nhập vẫn có thể đọc dữ liệu browser.

## Dependencies

Trước khi merge/phát hành, maintainer chạy `npm audit --omit=dev`. Các template trong `ci-templates/` có thể tự động hóa bước này khi được thêm vào `.github/workflows/`. PDF.js được pin chính xác vì parser PDF là bề mặt tấn công quan trọng. Khi nâng cấp, chạy lại toàn bộ test và browser smoke trước khi phát hành.