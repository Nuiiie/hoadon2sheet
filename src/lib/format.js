export function formatMoney(value, currency = "VND") {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return "—";
  try {
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency,
      maximumFractionDigits: currency === "VND" ? 0 : 2,
    }).format(Number(value));
  } catch {
    return `${new Intl.NumberFormat("vi-VN").format(Number(value))} ${currency}`;
  }
}

export function formatCompactMoney(value, currency = "VND") {
  if (value === null || value === undefined) return "—";
  if (currency !== "VND") return formatMoney(value, currency);
  const number = Number(value);
  if (Math.abs(number) >= 1_000_000_000) return `${(number / 1_000_000_000).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} tỷ ₫`;
  if (Math.abs(number) >= 1_000_000) return `${(number / 1_000_000).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} tr ₫`;
  return formatMoney(number, currency);
}

export function formatDate(value) {
  if (!value) return "—";
  const [year, month, day] = value.split("-");
  return year && month && day ? `${day}/${month}/${year}` : value;
}

export function initials(value = "") {
  const words = value.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "HD";
  return words.slice(0, 2).map((word) => word[0]).join("").toUpperCase();
}

export const sourceLabels = {
  "pdf-text": "PDF text",
  ocr: "OCR",
  text: "Text",
};

export function statusLabel(status) {
  return status === "ready" ? "Sẵn sàng" : "Cần review";
}