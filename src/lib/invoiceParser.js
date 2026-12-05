const LABELS = {
  seller: /(?:đơn\s*vị\s*bán\s*hàng|nhà\s*cung\s*cấp|bên\s*bán|seller|supplier|vendor)\s*[:：]?\s*(.*)$/i,
  buyer: /(?:đơn\s*vị\s*mua\s*hàng|khách\s*hàng|bên\s*mua|buyer|customer|bill\s*to)\s*[:：]?/i,
  invoiceNo: /(?:số\s*(?:hóa\s*đơn)?|invoice\s*(?:no|number|#)|inv\s*(?:no|#)|document\s*(?:no|number)|no\.)\s*[:：#]?\s*([A-Z0-9][A-Z0-9/_-]*)/i,
  serial: /(?:ký\s*hiệu|serial)\s*[:：]?\s*([A-Z0-9/_-]+)/i,
  issueDate: /(?:ngày\s*(?:hóa\s*đơn|lập)?|invoice\s*date|issue\s*date|date)\s*[:：]?\s*(.{0,40})/i,
  subtotal: /(?:cộng\s*tiền\s*hàng|tiền\s*mua\s*hàng|tổng\s*tiền\s*hàng|subtotal|sub\s*total|net\s*amount)\s*[:：]?\s*(.*)$/i,
  vat: /(?:tiền\s*thuế(?:\s*gtgt)?|thuế\s*gtgt|vat(?:\s*amount)?|tax\s*amount)\s*(?:\([^)]*\))?\s*[:：]?\s*(.*)$/i,
  total: /(?:^|\s)(?:tổng\s*cộng\s*tiền\s*thanh\s*toán|tổng\s*tiền\s*thanh\s*toán|tổng\s*cộng|amount\s*due|grand\s*total|total\s*due|total)\s*[:：]?\s*(.*)$/i,
};

const MONEY_RE = /(?:\d{1,3}(?:[.,]\d{3})+|\d+)(?:[.,]\d{1,2})?/g;
const TABLE_HEADER_RE = /(?:^|\s)(?:stt|description|tên\s*hàng|diễn\s*giải|hàng\s*hóa|dịch\s*vụ)(?:\s|$)/i;
const TABLE_END_RE = /(?:cộng\s*tiền\s*hàng|tổng\s*cộng|tổng\s*tiền|subtotal|grand\s*total|amount\s*due)/i;
const UNIT_RE = /^(?:cái|chiếc|hộp|thùng|kg|g|m|mét|lít|chai|gói|bộ|đôi|pcs?|units?|hours?|hrs?|tháng|ngày|lần|dịch\s*vụ)$/i;

const cleanText = (value = "") => String(value).replace(/\u00a0/g, " ").replace(/[ \t]+/g, " ").trim();
const stripDiacritics = (value = "") => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "");

export function normalizeDate(value = "") {
  const text = String(value).trim();
  let match = text.match(/(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})/);
  if (match) {
    const [, d, m, y] = match;
    return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
  }
  match = text.match(/(\d{4})[\/.\-](\d{1,2})[\/.\-](\d{1,2})/);
  if (match) {
    const [, y, m, d] = match;
    return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
  }
  const vn = stripDiacritics(text).match(/ngay\s*(\d{1,2})\s*thang\s*(\d{1,2})\s*nam\s*(\d{4})/i);
  if (vn) return `${vn[3]}-${vn[2].padStart(2, "0")}-${vn[1].padStart(2, "0")}`;
  return "";
}

export function parseMoneyToken(token, currency = "VND") {
  if (token == null) return null;
  let value = String(token).replace(/[^\d.,-]/g, "");
  if (!value || !/\d/.test(value)) return null;
  const negative = value.includes("-");
  value = value.replace(/-/g, "");
  const comma = value.lastIndexOf(",");
  const dot = value.lastIndexOf(".");
  let decimalSeparator = "";

  if (comma >= 0 && dot >= 0) {
    decimalSeparator = comma > dot ? "," : ".";
  } else if (comma >= 0 || dot >= 0) {
    const separator = comma >= 0 ? "," : ".";
    const count = value.split(separator).length - 1;
    const tail = value.slice(value.lastIndexOf(separator) + 1);
    if (count === 1 && tail.length !== 3) decimalSeparator = separator;
    else if (count === 1 && tail.length === 3 && currency !== "VND" && currency !== "₫") {
      // US/EU ambiguity: 4,500 means four thousand five hundred in an invoice.
      decimalSeparator = "";
    }
  }

  if (decimalSeparator) {
    const thousands = decimalSeparator === "," ? /\./g : /,/g;
    value = value.replace(thousands, "");
    const at = value.lastIndexOf(decimalSeparator);
    value = `${value.slice(0, at).replace(/[.,]/g, "")}.${value.slice(at + 1)}`;
  } else {
    value = value.replace(/[.,]/g, "");
  }

  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return null;
  return negative ? -parsed : parsed;
}

function moneyCandidates(text, currency) {
  return [...String(text).matchAll(MONEY_RE)]
    .map((match) => ({ token: match[0], value: parseMoneyToken(match[0], currency), index: match.index }))
    .filter((entry) => entry.value !== null && Number.isFinite(entry.value));
}

function lastAmount(text, currency) {
  const cleaned = String(text)
    .replace(/\b\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{2,4}\b/g, " ")
    .replace(/\d+(?:[.,]\d+)?\s*%/g, " ");
  const values = moneyCandidates(cleaned, currency);
  return values.length ? values[values.length - 1].value : null;
}

function valueAfterLabel(lines, index, match, currency) {
  const inline = lastAmount(match[1] || "", currency);
  if (inline !== null) return inline;
  for (let offset = 1; offset <= 2 && index + offset < lines.length; offset += 1) {
    const next = lines[index + offset];
    if (Object.values(LABELS).some((label) => label.test(next))) break;
    const amount = lastAmount(next, currency);
    if (amount !== null) return amount;
  }
  return null;
}

function detectCurrency(text) {
  if (/(?:USD|US\s*\$|\$\s*\d)/i.test(text)) return "USD";
  if (/EUR|€/i.test(text)) return "EUR";
  return "VND";
}

function findSupplier(lines) {
  for (let i = 0; i < Math.min(lines.length, 20); i += 1) {
    const match = lines[i].match(LABELS.seller);
    if (!match) continue;
    let supplier = cleanText(match[1]).replace(/(?:mã\s*số\s*thuế|tax\s*code|tax\s*id|mst)\s*[:：]?.*$/i, "").trim();
    if (!supplier && lines[i + 1] && !LABELS.buyer.test(lines[i + 1])) supplier = lines[i + 1];
    if (supplier) return supplier.slice(0, 180);
  }
  const fallback = lines.slice(0, 10).find((line) => {
    const plain = stripDiacritics(line).toLowerCase();
    return line.length > 3 && !/(?:hoa\s*don|invoice|receipt|phieu|ngay|date|ma\s*so|tax|ky\s*hieu|serial|ban\s*sao|copy)/i.test(plain);
  });
  return fallback ? fallback.slice(0, 180) : "";
}

function findLineItems(lines, currency) {
  const items = [];
  let inTable = false;
  for (let i = 0; i < lines.length; i += 1) {
    const line = cleanText(lines[i]);
    if (!line) continue;
    if (TABLE_END_RE.test(line)) {
      if (inTable) break;
      continue;
    }
    if (TABLE_HEADER_RE.test(line) && /(?:stt|description|tên\s*hàng|diễn\s*giải|hàng\s*hóa|dịch\s*vụ)/i.test(line)) {
      inTable = true;
      continue;
    }
    if (!inTable && !/^\d{1,3}\s+/.test(line)) continue;
    if (/^(?:đơn\s*vị\s*tính|unit|quantity|qty|amount|đơn\s*giá|thành\s*tiền)$/i.test(line)) continue;

    const row = line.replace(/^\d{1,3}[.)]?\s+/, "");
    const candidates = moneyCandidates(row, currency).filter((entry) => !/^\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{2,4}$/.test(entry.token));
    if (!candidates.length) continue;
    const last = candidates[candidates.length - 1];
    const amount = last.value;
    if (amount === null || amount <= 0) continue;

    const tailStart = candidates.length >= 2 ? candidates[Math.max(0, candidates.length - 3)].index : last.index;
    let description = row.slice(0, tailStart).trim();
    let quantity = null;
    let unitPrice = null;
    if (candidates.length >= 3) {
      quantity = candidates[candidates.length - 3].value;
      unitPrice = candidates[candidates.length - 2].value;
    } else if (candidates.length === 2) {
      quantity = candidates[0].value;
      unitPrice = quantity ? amount / quantity : null;
    }

    const descriptionParts = description.split(/\s+/);
    const possibleUnit = descriptionParts[descriptionParts.length - 1];
    let unit = "";
    if (UNIT_RE.test(possibleUnit)) {
      unit = possibleUnit;
      description = descriptionParts.slice(0, -1).join(" ");
    }
    description = description.replace(/^[|:;\-–—\s]+|[|:;\-–—\s]+$/g, "");
    if (description.length < 2 || /^(?:tổng|total|vat|thuế|tax)/i.test(description)) continue;

    items.push({
      id: globalThis.crypto?.randomUUID?.() || `line-${Date.now()}-${items.length}`,
      description: description.slice(0, 300),
      unit,
      quantity: Number.isFinite(quantity) ? quantity : null,
      unitPrice: Number.isFinite(unitPrice) ? unitPrice : null,
      amount,
    });
    if (items.length >= 100) break;
  }
  return items;
}

export function parseInvoiceText(text, options = {}) {
  const normalized = String(text || "").normalize("NFC").replace(/\r/g, "\n");
  const lines = normalized.split("\n").map(cleanText).filter(Boolean);
  const currency = detectCurrency(normalized);
  const supplier = findSupplier(lines);
  let invoiceNo = "";
  let serial = "";
  let issueDate = "";
  let subtotal = null;
  let vat = null;
  let total = null;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const candidateInvoiceNo = line.match(LABELS.invoiceNo)?.[1] || "";
    if (!invoiceNo && /\d/.test(candidateInvoiceNo)) invoiceNo = candidateInvoiceNo;
    if (!serial) serial = line.match(LABELS.serial)?.[1] || "";
    if (!issueDate) {
      const dateText = line.match(LABELS.issueDate)?.[1] || "";
      issueDate = normalizeDate(dateText);
    }
    if (subtotal === null) {
      const match = line.match(LABELS.subtotal);
      if (match) subtotal = valueAfterLabel(lines, i, match, currency);
    }
    if (vat === null) {
      const match = line.match(LABELS.vat);
      if (match) vat = valueAfterLabel(lines, i, match, currency);
    }
    if (total === null) {
      const match = line.match(LABELS.total);
      if (match) total = valueAfterLabel(lines, i, match, currency);
    }
  }
  if (!issueDate) issueDate = normalizeDate(normalized);

  const taxText = lines.slice(0, 25).join(" ");
  const taxCode = taxText.match(/(?:mã\s*số\s*thuế|tax\s*(?:code|id)|vat\s*(?:no|number)|mst)\s*[:：]?\s*(\d{10}(?:-\d{3})?|\d{12,14})/i)?.[1] || "";
  const lineItems = findLineItems(lines, currency);

  return {
    id: globalThis.crypto?.randomUUID?.() || `invoice-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    fileName: options.fileName || "",
    source: options.source || "text",
    supplier,
    taxCode,
    invoiceNo,
    serial,
    issueDate,
    currency,
    subtotal,
    vat,
    total,
    lineItems,
    rawText: normalized.slice(0, 120000),
    pageCount: options.pageCount || 1,
    createdAt: new Date().toISOString(),
  };
}

export function duplicateKey(invoice) {
  return [invoice.supplier, invoice.invoiceNo, invoice.issueDate, invoice.total]
    .map((value) => stripDiacritics(String(value ?? "")).toLowerCase().replace(/[^a-z0-9]/g, ""))
    .join("|");
}

export function validateInvoice(invoice, allInvoices = [invoice]) {
  const issues = [];
  const add = (level, message) => issues.push({ level, message });
  if (!invoice.supplier) add("error", "Thiếu tên nhà cung cấp");
  if (!invoice.invoiceNo) add("error", "Thiếu số hóa đơn");
  if (!invoice.issueDate) add("warning", "Chưa nhận diện được ngày hóa đơn");
  if (invoice.total === null || invoice.total === undefined) add("error", "Thiếu tổng tiền thanh toán");

  if (invoice.subtotal !== null && invoice.vat !== null && invoice.total !== null) {
    const expected = invoice.subtotal + invoice.vat;
    const tolerance = Math.max(invoice.currency === "VND" ? 1000 : 0.02, Math.abs(invoice.total) * 0.0001);
    if (Math.abs(expected - invoice.total) > tolerance) {
      add("error", `Tổng tiền không khớp: tiền hàng + thuế = ${expected.toLocaleString("vi-VN")}`);
    }
  }

  const lineSum = (invoice.lineItems || []).reduce((sum, line) => sum + (Number(line.amount) || 0), 0);
  if (lineSum > 0 && invoice.subtotal !== null) {
    const tolerance = Math.max(invoice.currency === "VND" ? 1000 : 0.02, Math.abs(invoice.subtotal) * 0.001);
    if (Math.abs(lineSum - invoice.subtotal) > tolerance) {
      add("warning", "Tổng các dòng hàng khác tiền hàng");
    }
  }
  if (!invoice.lineItems?.length) add("info", "Không có dòng hàng — kiểm tra phần text nguồn nếu cần");
  if (invoice.source === "ocr") add("warning", "Kết quả OCR cần đối chiếu với bản gốc");
  if (invoice.source === "ocr" && invoice.pageCount > 3) add("warning", "PDF scan chỉ được OCR 3 trang đầu — kiểm tra các trang còn lại");
  if (invoice.pageCount > 10) add("info", "Demo chỉ đọc tối đa 10 trang mỗi PDF");

  if (invoice.invoiceNo && invoice.total !== null) {
    const key = duplicateKey(invoice);
    const duplicates = allInvoices.filter((candidate) => candidate.id !== invoice.id && duplicateKey(candidate) === key);
    if (duplicates.length) add("error", `Có thể trùng với ${duplicates[0].fileName || "hóa đơn khác"}`);
  }

  const errorCount = issues.filter((issue) => issue.level === "error").length;
  const warningCount = issues.filter((issue) => issue.level === "warning").length;
  const infoCount = issues.filter((issue) => issue.level === "info").length;
  const confidence = Math.max(25, Math.min(99, 100 - errorCount * 22 - warningCount * 9 - infoCount * 3));
  return {
    ...invoice,
    issues,
    confidence,
    status: errorCount || warningCount ? "review" : "ready",
  };
}

export function validateBatch(invoices) {
  return invoices.map((invoice) => validateInvoice(invoice, invoices));
}