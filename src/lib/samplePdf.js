const SAMPLE_LINES = [
  "ACME VIETNAM CO., LTD",
  "Tax code: 0101234567",
  "SALES INVOICE",
  "Invoice No: INV-2026-0042",
  "Invoice date: 05/12/2026",
  "Currency: VND",
  "Description Unit Qty Unit price Amount",
  "1 Cloud server subscription month 1 4,500,000 4,500,000",
  "2 Technical support hour 10 250,000 2,500,000",
  "Subtotal: 7,000,000",
  "VAT (10%): 700,000",
  "Total: 7,700,000",
  "Thank you for your business",
];

const escapePdf = (value) => value.replace(/[\\()]/g, "\\$&");

export function createSamplePdfBlob() {
  const content = [
    "BT",
    "/F1 11 Tf",
    "50 790 Td",
    "18 TL",
    ...SAMPLE_LINES.map((line, index) => `${index === 0 ? "" : "T*"}(${escapePdf(line)}) Tj`),
    "ET",
  ].join("\n");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(pdf.length);
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.slice(1).forEach((offset) => {
    pdf += `${String(offset).padStart(10, "0")} 00000 n \n`;
  });
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new Blob([pdf], { type: "application/pdf" });
}

export function createSamplePdfFile() {
  return new File([createSamplePdfBlob()], "pdf-mau-acme.pdf", { type: "application/pdf" });
}