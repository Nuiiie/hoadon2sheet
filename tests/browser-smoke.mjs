import { chromium } from "playwright";
import fs from "node:fs/promises";

const baseUrl = "http://127.0.0.1:4173";
const browser = await chromium.launch({ headless: true });
const errors = [];

async function newPage(viewport = { width: 1440, height: 1000 }) {
  const context = await browser.newContext({ viewport, acceptDownloads: true });
  const page = await context.newPage();
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.waitForSelector(".metric-card");
  return { context, page };
}

await fs.mkdir("docs/screenshots", { recursive: true });
await fs.mkdir("docs/test-output", { recursive: true });

{
  const { context, page } = await newPage();
  await page.screenshot({ path: "docs/screenshots/01-dashboard.png", fullPage: true });
  await page.locator("tbody tr").filter({ hasText: "LOGISTICS" }).first().click();
  await page.waitForSelector(".review-drawer");
  await page.screenshot({ path: "docs/screenshots/02-review.png", fullPage: false });
  const totalInput = page.locator(".form-grid label").filter({ hasText: "Tổng thanh toán" }).locator("input");
  await totalInput.fill("13500000");
  await page.getByRole("button", { name: "Lưu & kiểm tra lại" }).click();
  await page.waitForSelector(".toast");
  console.log("Review edit:", await page.locator(".toast").first().innerText());
  await context.close();
}

{
  const { context, page } = await newPage();
  await page.getByRole("button", { name: /Tạo PDF mẫu và chạy thử pipeline/ }).click();
  await page.waitForSelector(".review-drawer", { timeout: 45000 });
  await page.waitForFunction(() => document.querySelector(".drawer-header h2")?.textContent?.includes("INV-2026-0042"), null, { timeout: 45000 });
  console.log("PDF pipeline:", await page.locator(".drawer-header h2").innerText(), "/", await page.locator(".drawer-header p").innerText());
  await page.screenshot({ path: "docs/screenshots/03-pdf-pipeline.png", fullPage: false });
  await page.getByRole("button", { name: "Đóng" }).click();
  await page.getByRole("button", { name: /Xuất dữ liệu/ }).click();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: /Excel \(\.xlsx\)/ }).click();
  const download = await downloadPromise;
  await download.saveAs("samples/hoa-don-demo.xlsx");
  console.log("XLSX download:", download.suggestedFilename);
  await context.close();
}

{
  const { context, page } = await newPage({ width: 390, height: 844 });
  await page.screenshot({ path: "docs/screenshots/04-mobile.png", fullPage: true });
  await context.close();
}

await browser.close();
if (errors.length) {
  console.error("Browser errors:", errors);
  process.exit(1);
}
console.log("Browser smoke tests passed");