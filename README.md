# Hóa Đơn Local

**PDF/ảnh hóa đơn → dữ liệu có kiểm soát → Excel.**

Ứng dụng web local-first giúp doanh nghiệp nhỏ giảm nhập liệu hóa đơn thủ công. PDF text được đọc trực tiếp; ảnh và PDF scan được OCR tiếng Việt + tiếng Anh. Trước khi xuất, ứng dụng kiểm tra trường bắt buộc, phép cộng tiền hàng + thuế, tổng dòng hàng và hóa đơn trùng. Người dùng review từng trường rồi xuất XLSX, CSV hoặc JSON.

> Không có backend. Không cần API key. Không upload chứng từ. Không tự động coi kết quả OCR là dữ liệu kế toán đã đúng.

**Web demo:** https://nuiiie.github.io/hoadon2sheet/  
**Mã nguồn:** https://github.com/Nuiiie/hoadon2sheet

![Dashboard](docs/screenshots/01-dashboard.png)

## Vì sao chọn bài toán này?

Khảo sát ngày **05/12/2026** cho thấy nhu cầu lặp lại ở các doanh nghiệp nhỏ là chuyển hóa đơn PDF/ảnh sang Excel và xử lý hàng loạt. Các thảo luận người dùng cho thấy công cụ có sẵn có thể đắt, khó cài đặt hoặc vẫn để lại nhiều thao tác sao chép. Các hướng dẫn xử lý hóa đơn cũng nhấn mạnh: OCR chỉ là một bước; validation, duplicate check và human review mới là phần giúp dữ liệu an toàn hơn khi đưa vào kế toán.

Xem phương pháp, nguồn và giới hạn của khảo sát tại [RESEARCH.md](RESEARCH.md).

## Tính năng

- Đọc PDF có text layer bằng PDF.js, giữ thứ tự dòng theo tọa độ.
- OCR ảnh JPG/PNG/WEBP và PDF scan bằng Tesseract.js (`vie+eng`).
- Nhận diện hóa đơn Việt/Anh: nhà cung cấp, MST, số/ký hiệu, ngày, tiền hàng, thuế, tổng tiền, tiền tệ.
- Trích xuất tối đa 100 dòng hàng/hóa đơn; có thể sửa hoặc thêm dòng thủ công.
- Rule validation minh bạch:
  - thiếu trường bắt buộc;
  - `tiền hàng + thuế ≠ tổng thanh toán`;
  - tổng dòng hàng khác tiền hàng;
  - trùng nhà cung cấp + số hóa đơn + ngày + tổng tiền;
  - OCR luôn được đưa vào hàng đợi review.
- Review cạnh text nguồn để truy vết, lưu tự động trong IndexedDB.
- Xuất XLSX 3 sheet (`Hoa don`, `Dong hang`, `Canh bao`), CSV UTF-8 hoặc JSON.
- Chống spreadsheet formula injection cho các ô text lấy từ chứng từ.
- Demo có chủ đích gồm 1 hóa đơn trùng và 1 hóa đơn sai tổng.
- Tạo PDF mẫu ngay trong trình duyệt để thử toàn bộ pipeline.

## Chạy nhanh

Yêu cầu: **Node.js 20+**, npm 10+.

```bash
git clone https://github.com/Nuiiie/hoadon2sheet.git
cd hoadon2sheet
npm ci
npm run dev
```

Mở `http://localhost:5173`. Lệnh Vite trong script đã bind `0.0.0.0` để dùng được trong dev container.

### Kiểm thử và build

```bash
npm test          # parser, validation, duplicate, PDF thật sinh trong browser
npm run build     # tạo production bundle trong dist/
npm run preview   # xem bản production

# Browser smoke (cần chạy dev server và cài Chromium trước)
npx playwright install chromium
npm run test:e2e
```

Không cần biến môi trường hoặc khóa dịch vụ.

## Thử trong 60 giây

1. Bấm **“Tạo PDF mẫu và chạy thử pipeline”** để tạo PDF thật trong browser.
2. Chờ PDF.js trích xuất text và parser điền các trường.
3. Mở một hóa đơn demo có cảnh báo để sửa tổng tiền hoặc dòng hàng.
4. Bấm **Xuất dữ liệu → Excel (.xlsx)**.
5. Đối chiếu 3 sheet kết quả.

Bạn cũng có thể dùng tệp trong [`samples/`](samples/):

- `sample-invoice.pdf`: PDF có text layer.
- `sample-invoice.png`: ảnh hóa đơn để thử OCR.
- `hoa-don-demo.xlsx`: kết quả XLSX mẫu.

## Ảnh minh họa

| Dashboard | Review & cảnh báo |
|---|---|
| ![Dashboard](docs/screenshots/01-dashboard.png) | ![Review](docs/screenshots/02-review.png) |
| PDF pipeline | OCR ảnh hóa đơn |
| ![PDF](docs/screenshots/03-pdf-pipeline.png) | ![OCR](docs/screenshots/05-ocr-review.png) |

Giao diện mobile: [04-mobile.png](docs/screenshots/04-mobile.png).  
Bản GitHub Pages đã kiểm thử: [06-github-pages.png](docs/screenshots/06-github-pages.png).

## Giới hạn có chủ đích

- Đây là parser theo rule, không phải mô hình AI tổng quát; layout mới có thể cần bổ sung rule.
- PDF text: tối đa 10 trang/tệp. PDF scan: OCR tối đa 3 trang đầu/tệp.
- Tối đa 20 tệp/lượt, 15 MB/tệp, 100 dòng hàng/hóa đơn.
- OCR phụ thuộc chất lượng ảnh và cần internet ở lần đầu để tải worker/ngôn ngữ.
- Không xác thực chữ ký số, mã CQT, trạng thái hóa đơn điện tử hay tính hợp lệ thuế.
- Không thay phần mềm kế toán và không thay bước kiểm tra của người có chuyên môn.

## Kiến trúc

```text
File
 ├─ PDF có text ─ PDF.js text items → nhóm dòng theo tọa độ
 ├─ PDF scan ─── render canvas ───────┐
 └─ Image ────── Tesseract.js OCR ────┤
                                     ▼
                         normalize + rule parser
                                     ▼
                validate (math, required, duplicate)
                                     ▼
                     human review + IndexedDB
                                     ▼
                       XLSX / CSV / JSON export
```

Chi tiết module, data model và cách thêm layout: [docs/KIEN-TRUC.md](docs/KIEN-TRUC.md).

## Cấu trúc repository

```text
src/
  App.jsx                  UI, state, batch processing
  styles.css               responsive UI, không framework CSS
  lib/invoiceParser.js     parser + validation thuần, dễ unit test
  lib/processor.js         PDF text/OCR pipeline
  lib/exportData.js        XLSX/CSV/JSON + formula escaping
  lib/sampleData.js        dữ liệu demo có lỗi cố ý
  lib/samplePdf.js         tạo PDF thật không cần thư viện server
  lib/storage.js           IndexedDB persistence
tests/                     unit + PDF integration + browser smoke scripts
docs/                      ảnh và tài liệu kỹ thuật
samples/                   PDF, ảnh và XLSX mẫu
ci-templates/              GitHub Actions mẫu (cần scope workflow để kích hoạt)
```

## Triển khai web demo

Project là static Vite app, không cần server function. Bản demo được publish từ nhánh `gh-pages`. Thư mục `ci-templates/` chứa workflow mẫu để bật CI/CD sau khi cấp quyền `workflow` cho GitHub CLI.

Nếu tự triển khai trên Vercel/Netlify:

- Build command: `npm run build`
- Output directory: `dist`
- Install command: `npm ci`

`vite.config.js` dùng `base: "./"` để chạy được ở project path của GitHub Pages.

## Đóng góp

Xem [CONTRIBUTING.md](CONTRIBUTING.md). Với layout hóa đơn mới, hãy thêm một fixture ẩn danh và test trước khi sửa regex. Không commit hóa đơn thật hoặc dữ liệu khách hàng.

## Bảo mật

Xem [SECURITY.md](SECURITY.md). Ứng dụng giảm bề mặt lộ dữ liệu bằng cách xử lý cục bộ, nhưng PDF/OCR vẫn là đầu vào không tin cậy; hãy giữ dependencies được cập nhật.

## License

[MIT](LICENSE).