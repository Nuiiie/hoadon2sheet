import { chromium } from "playwright";

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1100, height: 1200 }, acceptDownloads: true });

await page.setContent(`<!doctype html><html><body style="margin:0;background:white"><main style="width:900px;margin:50px auto;font:26px Arial,sans-serif;line-height:1.8;color:#111">
<h1 style="font-size:34px;margin:0">CÔNG TY TNHH MẪU VIỆT NAM</h1>
<div>Mã số thuế: 0312345678</div>
<h2 style="font-size:30px">HÓA ĐƠN GIÁ TRỊ GIA TĂNG</h2>
<div>Ký hiệu: 1C26TAA &nbsp;&nbsp; Số: 00000256</div>
<div>Ngày 05 tháng 12 năm 2026</div>
<hr>
<div>1. Dịch vụ lưu trữ đám mây &nbsp; 1 &nbsp; 3.000.000 &nbsp; 3.000.000</div>
<div>2. Hỗ trợ kỹ thuật &nbsp; 2 &nbsp; 500.000 &nbsp; 1.000.000</div>
<hr>
<div>Cộng tiền hàng: 4.000.000</div>
<div>Thuế GTGT (10%): 400.000</div>
<div><strong>Tổng cộng tiền thanh toán: 4.400.000</strong></div>
</main></body></html>`);
await page.screenshot({ path: "samples/sample-invoice.png", fullPage: false });

await page.goto("http://127.0.0.1:4173", { waitUntil: "networkidle" });
const downloadPromise = page.waitForEvent("download");
await page.evaluate(async () => {
  const { createSamplePdfFile } = await import("/src/lib/samplePdf.js");
  const file = createSamplePdfFile();
  const url = URL.createObjectURL(file);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "sample-invoice.pdf";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
const download = await downloadPromise;
await download.saveAs("samples/sample-invoice.pdf");
console.log("Saved sample PDF");

const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
const app = await context.newPage();
await app.goto("http://127.0.0.1:4173", { waitUntil: "networkidle" });
await app.locator('input[type="file"]').setInputFiles("samples/sample-invoice.png");
await app.waitForSelector(".review-drawer", { timeout: 150000 });
await app.waitForFunction(() => !document.querySelector(".processing-state"), null, { timeout: 150000 });
console.log("OCR result:", await app.locator(".drawer-header h2").innerText());
console.log("Supplier:", await app.locator('.form-grid label:has-text("Nhà cung cấp") input').inputValue());
console.log("Total:", await app.locator('.form-grid label:has-text("Tổng thanh toán") input').inputValue());
await app.screenshot({ path: "docs/screenshots/05-ocr-review.png" });
await context.close();
await browser.close();