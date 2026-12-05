import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle, ArrowRight, CheckCircle2, ChevronDown, CircleHelp, Database,
  Download, FileCheck2, FileJson, FileSpreadsheet, Info, LockKeyhole,
  Plus, RotateCcw, ScanLine, Search, ShieldCheck, Sparkles, Table2,
  Trash2, UploadCloud, X,
} from "lucide-react";
import { processInvoiceFile } from "./lib/processor";
import { createSampleInvoices } from "./lib/sampleData";
import { createSamplePdfFile } from "./lib/samplePdf";
import { validateBatch } from "./lib/invoiceParser";
import { clearWorkspace, loadWorkspace, saveWorkspace } from "./lib/storage";
import { downloadCsv, downloadJson, exportWorkbook } from "./lib/exportData";
import { formatCompactMoney, formatDate, formatMoney, initials, sourceLabels, statusLabel } from "./lib/format";

const filters = [
  { id: "all", label: "Tất cả" },
  { id: "review", label: "Cần review" },
  { id: "ready", label: "Sẵn sàng" },
];

export default function App() {
  const [invoices, setInvoices] = useState([]);
  const [hydrated, setHydrated] = useState(false);
  const [isDemo, setIsDemo] = useState(true);
  const [busy, setBusy] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [selectedId, setSelectedId] = useState(null);
  const [toasts, setToasts] = useState([]);
  const [exportOpen, setExportOpen] = useState(false);
  const fileInput = useRef(null);

  useEffect(() => {
    let active = true;
    loadWorkspace().then((saved) => {
      if (!active) return;
      if (saved?.invoices?.length) {
        setInvoices(validateBatch(saved.invoices));
        setIsDemo(false);
      } else {
        setInvoices(createSampleInvoices());
      }
      setHydrated(true);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (hydrated) saveWorkspace(invoices);
  }, [invoices, hydrated]);

  const notify = (message, type = "success") => {
    const id = Date.now() + Math.random();
    setToasts((current) => [...current, { id, message, type }]);
    setTimeout(() => setToasts((current) => current.filter((toast) => toast.id !== id)), 5000);
  };

  const processFiles = async (fileList) => {
    const files = [...fileList];
    if (!files.length) return;
    const accepted = files.slice(0, 20);
    const newInvoices = [];
    const failures = [];
    setBusy({ fileName: "", progress: 0, stage: "reading", current: 0, total: accepted.length });

    for (let index = 0; index < accepted.length; index += 1) {
      const file = accepted[index];
      setBusy({ fileName: file.name, progress: 0, stage: "reading", current: index + 1, total: accepted.length });
      try {
        const invoice = await processInvoiceFile(file, ({ stage, progress }) => {
          setBusy({ fileName: file.name, progress, stage, current: index + 1, total: accepted.length });
        });
        newInvoices.push(invoice);
      } catch (error) {
        failures.push(`${file.name}: ${error.message || "Không thể xử lý"}`);
      }
    }

    if (newInvoices.length) {
      setInvoices((current) => validateBatch([...newInvoices, ...(isDemo ? [] : current)]));
      setIsDemo(false);
      setSelectedId(newInvoices[0].id);
      notify(`Đã xử lý ${newInvoices.length} tệp. Hãy kiểm tra các trường được đánh dấu.`);
    }
    if (failures.length) notify(failures.join(" · "), "error");
    if (files.length > 20) notify("Mỗi lượt chỉ xử lý 20 tệp đầu tiên.", "info");
    setBusy(null);
    if (fileInput.current) fileInput.current.value = "";
  };

  const handleSamplePdf = () => processFiles([createSamplePdfFile()]);

  const resetDemo = () => {
    setInvoices(createSampleInvoices());
    setIsDemo(true);
    setSelectedId(null);
    setQuery("");
    setFilter("all");
    notify("Đã khôi phục bộ dữ liệu demo.");
  };

  const clearAll = async () => {
    setInvoices([]);
    setIsDemo(false);
    setSelectedId(null);
    await clearWorkspace();
    notify("Đã xóa dữ liệu khỏi trình duyệt.");
  };

  const saveInvoice = (draft) => {
    setInvoices((current) => validateBatch(current.map((invoice) => invoice.id === draft.id ? draft : invoice)));
    setSelectedId(null);
    notify("Đã lưu thay đổi và kiểm tra lại hóa đơn.");
  };

  const deleteInvoice = (id) => {
    setInvoices((current) => validateBatch(current.filter((invoice) => invoice.id !== id)));
    setSelectedId(null);
    notify("Đã xóa hóa đơn khỏi lô xử lý.");
  };

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return invoices.filter((invoice) => {
      const matchesFilter = filter === "all" || invoice.status === filter;
      const haystack = `${invoice.supplier} ${invoice.invoiceNo} ${invoice.fileName} ${invoice.taxCode}`.toLowerCase();
      return matchesFilter && (!needle || haystack.includes(needle));
    });
  }, [invoices, query, filter]);

  const stats = useMemo(() => {
    const review = invoices.filter((invoice) => invoice.status === "review").length;
    const vnd = invoices.filter((invoice) => invoice.currency === "VND");
    return {
      total: invoices.length,
      review,
      ready: invoices.length - review,
      value: vnd.reduce((sum, invoice) => sum + (Number(invoice.total) || 0), 0),
      lines: invoices.reduce((sum, invoice) => sum + (invoice.lineItems?.length || 0), 0),
      confidence: invoices.length ? Math.round(invoices.reduce((sum, invoice) => sum + invoice.confidence, 0) / invoices.length) : 0,
    };
  }, [invoices]);

  const selected = invoices.find((invoice) => invoice.id === selectedId);

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <a className="brand" href="#top" aria-label="Hóa Đơn Local - về đầu trang">
            <span className="brand-mark"><FileSpreadsheet size={22} /></span>
            <span><strong>Hóa Đơn Local</strong><small>PDF / ảnh → Excel</small></span>
          </a>
          <nav aria-label="Điều hướng chính">
            <a href="#workspace">Bàn làm việc</a>
            <a href="#guide">Hướng dẫn</a>
            <a href="#privacy">Bảo mật</a>
          </nav>
          <div className="local-badge"><LockKeyhole size={15} /> Xử lý trên thiết bị</div>
        </div>
      </header>

      <main id="top">
        <section className="hero">
          <div className="hero-copy">
            <div className="eyebrow"><Sparkles size={15} /> Tự động hóa việc nhập liệu, không tự động hóa sự tin tưởng</div>
            <h1>Hóa đơn vào.<br /><span>Bảng tính sạch ra.</span></h1>
            <p className="hero-description">
              Trích xuất hóa đơn Việt/Anh, kiểm tra tổng tiền và trùng lặp, review từng trường rồi xuất Excel.
              Không cần tài khoản, không cần API key.
            </p>
            <div className="hero-points">
              <span><CheckCircle2 size={17} /> PDF text + OCR tiếng Việt</span>
              <span><CheckCircle2 size={17} /> Dòng hàng, thuế, tổng tiền</span>
              <span><CheckCircle2 size={17} /> XLSX, CSV và JSON</span>
            </div>
            <div className="privacy-inline"><ShieldCheck size={19} /><span><strong>Riêng tư theo mặc định.</strong> Tệp không rời khỏi trình duyệt của bạn.</span></div>
          </div>

          <div className={`upload-card ${dragActive ? "dragging" : ""}`}>
            <input
              ref={fileInput}
              type="file"
              multiple
              accept=".pdf,.png,.jpg,.jpeg,.webp,.txt"
              onChange={(event) => processFiles(event.target.files)}
              hidden
            />
            {busy ? (
              <div className="processing-state">
                <div className="processing-icon"><ScanLine size={31} /></div>
                <span className="step-label">Đang xử lý {busy.current}/{busy.total}</span>
                <h2>{busy.stage === "ocr" ? "Đang đọc chữ bằng OCR…" : "Đang đọc cấu trúc hóa đơn…"}</h2>
                <p title={busy.fileName}>{busy.fileName}</p>
                <div className="progress-track"><span style={{ width: `${Math.max(4, busy.progress)}%` }} /></div>
                <small>{busy.progress}% · {busy.stage === "ocr" ? "OCR có thể mất 20–60 giây/trang" : "Đang trích xuất text layer"}</small>
              </div>
            ) : (
              <div
                className="dropzone"
                role="button"
                tabIndex={0}
                onClick={() => fileInput.current?.click()}
                onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") fileInput.current?.click(); }}
                onDragOver={(event) => { event.preventDefault(); setDragActive(true); }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(event) => { event.preventDefault(); setDragActive(false); processFiles(event.dataTransfer.files); }}
              >
                <div className="upload-icon"><UploadCloud size={31} /></div>
                <span className="step-label">Bước 1 · Thêm chứng từ</span>
                <h2>Kéo thả hóa đơn vào đây</h2>
                <p>hoặc <strong>chọn tệp từ máy tính</strong></p>
                <div className="file-types"><span>PDF</span><span>JPG / PNG</span><span>WEBP</span><span>TXT</span></div>
                <small>Tối đa 20 tệp/lượt · 15 MB/tệp · PDF scan đọc 3 trang đầu</small>
              </div>
            )}
            <button className="sample-pdf-button" onClick={handleSamplePdf} disabled={Boolean(busy)}>
              <FileCheck2 size={17} /> Tạo PDF mẫu và chạy thử pipeline <ArrowRight size={16} />
            </button>
          </div>
        </section>

        <section className="workspace" id="workspace">
          <div className="section-heading">
            <div>
              <span className="section-kicker">Bàn làm việc</span>
              <h2>Lô hóa đơn của bạn</h2>
              <p>{stats.total ? `${stats.total} chứng từ · ${stats.lines} dòng hàng đã nhận diện` : "Sẵn sàng cho lô hóa đơn đầu tiên"}</p>
            </div>
            <div className="heading-actions">
              {isDemo && <button className="button ghost" onClick={resetDemo}><RotateCcw size={16} /> Reset demo</button>}
              <button className="button secondary" onClick={() => fileInput.current?.click()} disabled={Boolean(busy)}><Plus size={17} /> Thêm hóa đơn</button>
              <div className="export-wrap">
                <button className="button primary" disabled={!invoices.length} onClick={() => setExportOpen((open) => !open)}>
                  <Download size={17} /> Xuất dữ liệu <ChevronDown size={15} />
                </button>
                {exportOpen && (
                  <div className="export-menu">
                    <button onClick={() => { exportWorkbook(invoices); setExportOpen(false); }}><FileSpreadsheet size={18} /><span><strong>Excel (.xlsx)</strong><small>3 sheet: hóa đơn, dòng hàng, cảnh báo</small></span></button>
                    <button onClick={() => { downloadCsv(invoices); setExportOpen(false); }}><Table2 size={18} /><span><strong>CSV</strong><small>Bảng tổng hợp, UTF-8 cho Excel</small></span></button>
                    <button onClick={() => { downloadJson(invoices); setExportOpen(false); }}><FileJson size={18} /><span><strong>JSON</strong><small>Dữ liệu có cấu trúc để tích hợp</small></span></button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {isDemo && invoices.length > 0 && (
            <div className="demo-banner"><Info size={18} /><span><strong>Bạn đang xem dữ liệu mẫu.</strong> Có 1 hóa đơn trùng và 1 hóa đơn sai tổng để bạn thử review. Tải tệp thật lên sẽ thay dữ liệu mẫu.</span><button onClick={() => setIsDemo(false)}>Ẩn</button></div>
          )}

          {invoices.length > 0 ? (
            <>
              <div className="metrics-grid">
                <Metric icon={<FileCheck2 />} label="Tổng chứng từ" value={stats.total} note={`${stats.lines} dòng hàng`} tone="blue" />
                <Metric icon={<CheckCircle2 />} label="Sẵn sàng xuất" value={stats.ready} note={`${Math.round(stats.ready / stats.total * 100)}% lô hiện tại`} tone="green" />
                <Metric icon={<AlertCircle />} label="Cần kiểm tra" value={stats.review} note="Có lỗi hoặc cảnh báo" tone="amber" />
                <Metric icon={<Database />} label="Giá trị hóa đơn VND" value={formatCompactMoney(stats.value)} note={`Độ tin cậy TB ${stats.confidence}%`} tone="violet" />
              </div>

              <div className="work-grid">
                <div className="invoice-panel">
                  <div className="table-toolbar">
                    <div className="search-box"><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tìm nhà cung cấp, số hóa đơn…" aria-label="Tìm hóa đơn" /></div>
                    <div className="filter-tabs" role="tablist" aria-label="Lọc trạng thái">
                      {filters.map((item) => <button key={item.id} className={filter === item.id ? "active" : ""} onClick={() => setFilter(item.id)}>{item.label}</button>)}
                    </div>
                  </div>
                  <InvoiceTable invoices={filtered} onOpen={(invoice) => setSelectedId(invoice.id)} />
                </div>
                <QualityPanel invoices={invoices} onOpen={(invoice) => setSelectedId(invoice.id)} onExport={() => exportWorkbook(invoices)} />
              </div>
            </>
          ) : (
            <div className="empty-state">
              <div className="empty-icon"><FileSpreadsheet size={35} /></div>
              <h3>Chưa có hóa đơn nào trong lô</h3>
              <p>Thêm PDF/ảnh hoặc nạp lại dữ liệu mẫu để khám phá quy trình.</p>
              <div><button className="button primary" onClick={() => fileInput.current?.click()}><UploadCloud size={17} /> Chọn hóa đơn</button><button className="button secondary" onClick={resetDemo}><Sparkles size={17} /> Nạp dữ liệu mẫu</button></div>
            </div>
          )}
          {invoices.length > 0 && <button className="clear-button" onClick={clearAll}><Trash2 size={14} /> Xóa dữ liệu khỏi trình duyệt</button>}
        </section>

        <Guide onSamplePdf={handleSamplePdf} busy={Boolean(busy)} />
      </main>

      <footer><div><strong>Hóa Đơn Local</strong><span>Công cụ deterministic parser + human review, không phải dịch vụ tư vấn thuế.</span></div><span>Dữ liệu lưu trong IndexedDB · Không có backend</span></footer>

      {selected && <ReviewDrawer invoice={selected} onClose={() => setSelectedId(null)} onSave={saveInvoice} onDelete={deleteInvoice} />}
      <div className="toast-stack" aria-live="polite">
        {toasts.map((toast) => <div key={toast.id} className={`toast ${toast.type}`}>{toast.type === "error" ? <AlertCircle size={19} /> : <CheckCircle2 size={19} />}<span>{toast.message}</span><button onClick={() => setToasts((current) => current.filter((item) => item.id !== toast.id))}><X size={15} /></button></div>)}
      </div>
    </div>
  );
}

function Metric({ icon, label, value, note, tone }) {
  return <div className="metric-card"><div className={`metric-icon ${tone}`}>{icon}</div><div><span>{label}</span><strong>{value}</strong><small>{note}</small></div></div>;
}

function InvoiceTable({ invoices, onOpen }) {
  if (!invoices.length) return <div className="no-results"><Search size={25} /><strong>Không tìm thấy hóa đơn</strong><span>Thử đổi từ khóa hoặc bộ lọc.</span></div>;
  return (
    <div className="table-scroll">
      <table>
        <thead><tr><th>Nhà cung cấp</th><th>Số hóa đơn</th><th>Ngày</th><th>Nguồn</th><th>Tổng tiền</th><th>Trạng thái</th><th aria-label="Mở" /></tr></thead>
        <tbody>
          {invoices.map((invoice) => (
            <tr key={invoice.id} onClick={() => onOpen(invoice)} tabIndex={0} onKeyDown={(event) => { if (event.key === "Enter") onOpen(invoice); }}>
              <td><div className="supplier-cell"><span className="supplier-avatar">{initials(invoice.supplier)}</span><span><strong>{invoice.supplier || "Chưa nhận diện"}</strong><small>{invoice.fileName}</small></span></div></td>
              <td><span className="invoice-number">{invoice.invoiceNo || "—"}</span><small className="mobile-date">{formatDate(invoice.issueDate)}</small></td>
              <td>{formatDate(invoice.issueDate)}</td>
              <td><span className={`source-badge ${invoice.source}`}>{sourceLabels[invoice.source] || invoice.source}</span></td>
              <td><strong>{formatMoney(invoice.total, invoice.currency)}</strong></td>
              <td><span className={`status-badge ${invoice.status}`}>{invoice.status === "ready" ? <CheckCircle2 size={13} /> : <AlertCircle size={13} />}{statusLabel(invoice.status)}</span></td>
              <td><button className="row-open" aria-label={`Review ${invoice.invoiceNo}`} onClick={(event) => { event.stopPropagation(); onOpen(invoice); }}><ArrowRight size={17} /></button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function QualityPanel({ invoices, onOpen, onExport }) {
  const ready = invoices.filter((invoice) => invoice.status === "ready").length;
  const percent = Math.round(ready / invoices.length * 100);
  const issueInvoices = invoices.filter((invoice) => invoice.issues?.length).sort((a, b) => a.confidence - b.confidence).slice(0, 3);
  return (
    <aside className="quality-panel">
      <div className="quality-header"><div><span className="section-kicker">Kiểm soát chất lượng</span><h3>Trước khi xuất</h3></div><ShieldCheck size={23} /></div>
      <div className="quality-score"><div className="score-ring" style={{ "--score": `${percent * 3.6}deg` }}><span>{percent}%</span></div><div><strong>{ready}/{invoices.length} sẵn sàng</strong><p>Chỉ nên đưa hóa đơn “Sẵn sàng” vào phần mềm kế toán.</p></div></div>
      <div className="issue-list">
        {issueInvoices.length ? issueInvoices.map((invoice) => (
          <button key={invoice.id} onClick={() => onOpen(invoice)}>
            <span className={`issue-dot ${invoice.status}`}><AlertCircle size={16} /></span>
            <span><strong>{invoice.supplier || invoice.fileName}</strong><small>{invoice.issues[0].message}</small></span><ArrowRight size={15} />
          </button>
        )) : <div className="all-clear"><CheckCircle2 size={22} /><strong>Không có cảnh báo</strong><span>Lô dữ liệu đã qua các rule kiểm tra.</span></div>}
      </div>
      <div className="export-checklist"><span><CheckCircle2 size={14} /> Đối chiếu tổng tiền</span><span><CheckCircle2 size={14} /> Phát hiện trùng lặp</span><span><CheckCircle2 size={14} /> Lưu text nguồn để truy vết</span></div>
      <button className="button primary full" onClick={onExport}><Download size={17} /> Xuất Excel đã kiểm tra</button>
    </aside>
  );
}

function ReviewDrawer({ invoice, onClose, onSave, onDelete }) {
  const [draft, setDraft] = useState(invoice);
  const [tab, setTab] = useState("fields");
  useEffect(() => setDraft(invoice), [invoice]);
  const update = (field, value) => setDraft((current) => ({ ...current, [field]: value }));
  const updateLine = (id, field, value) => setDraft((current) => ({
    ...current,
    lineItems: current.lineItems.map((line) => line.id === id ? { ...line, [field]: value } : line),
  }));
  const addLine = () => setDraft((current) => ({
    ...current,
    lineItems: [...current.lineItems, { id: crypto.randomUUID(), description: "", unit: "", quantity: 1, unitPrice: null, amount: null }],
  }));

  return (
    <div className="drawer-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <aside className="review-drawer" role="dialog" aria-modal="true" aria-label="Review hóa đơn">
        <div className="drawer-header">
          <div><span className="section-kicker">Human review · {draft.confidence}% tin cậy</span><h2>{draft.invoiceNo || "Hóa đơn chưa có số"}</h2><p>{draft.fileName}</p></div>
          <button className="icon-button" onClick={onClose} aria-label="Đóng"><X size={21} /></button>
        </div>
        {draft.issues?.length > 0 && <div className="review-issues">{draft.issues.map((issue, index) => <div key={index} className={issue.level}>{issue.level === "error" ? <AlertCircle size={16} /> : issue.level === "warning" ? <AlertCircle size={16} /> : <Info size={16} />}{issue.message}</div>)}</div>}
        <div className="drawer-tabs"><button className={tab === "fields" ? "active" : ""} onClick={() => setTab("fields")}>Thông tin đã trích xuất</button><button className={tab === "raw" ? "active" : ""} onClick={() => setTab("raw")}>Text nguồn</button></div>
        <div className="drawer-body">
          {tab === "fields" ? (
            <>
              <div className="form-grid">
                <label className="wide">Nhà cung cấp<input value={draft.supplier} onChange={(event) => update("supplier", event.target.value)} /></label>
                <label>Mã số thuế<input value={draft.taxCode} onChange={(event) => update("taxCode", event.target.value)} /></label>
                <label>Số hóa đơn<input value={draft.invoiceNo} onChange={(event) => update("invoiceNo", event.target.value)} /></label>
                <label>Ký hiệu<input value={draft.serial} onChange={(event) => update("serial", event.target.value)} /></label>
                <label>Ngày hóa đơn<input type="date" value={draft.issueDate} onChange={(event) => update("issueDate", event.target.value)} /></label>
                <label>Tiền tệ<select value={draft.currency} onChange={(event) => update("currency", event.target.value)}><option>VND</option><option>USD</option><option>EUR</option></select></label>
                <NumberField label="Tiền hàng" value={draft.subtotal} onChange={(value) => update("subtotal", value)} />
                <NumberField label="Thuế" value={draft.vat} onChange={(value) => update("vat", value)} />
                <NumberField label="Tổng thanh toán" value={draft.total} onChange={(value) => update("total", value)} />
              </div>
              <div className="line-editor-heading"><div><h3>Dòng hàng</h3><p>Sửa trực tiếp nếu OCR nhận nhầm số lượng hoặc đơn giá.</p></div><button className="button small secondary" onClick={addLine}><Plus size={14} /> Thêm dòng</button></div>
              <div className="line-editor">
                {draft.lineItems.length === 0 && <div className="no-lines">Không có dòng hàng. Bạn có thể thêm thủ công hoặc đối chiếu text nguồn.</div>}
                {draft.lineItems.map((line, index) => (
                  <div className="line-item" key={line.id}>
                    <span className="line-index">{index + 1}</span>
                    <input className="line-description" aria-label="Mô tả" value={line.description} onChange={(event) => updateLine(line.id, "description", event.target.value)} placeholder="Mô tả hàng hóa / dịch vụ" />
                    <input className="line-unit" aria-label="Đơn vị" value={line.unit} onChange={(event) => updateLine(line.id, "unit", event.target.value)} placeholder="ĐVT" />
                    <input aria-label="Số lượng" type="number" value={line.quantity ?? ""} onChange={(event) => updateLine(line.id, "quantity", event.target.value === "" ? null : Number(event.target.value))} placeholder="SL" />
                    <input aria-label="Đơn giá" type="number" value={line.unitPrice ?? ""} onChange={(event) => updateLine(line.id, "unitPrice", event.target.value === "" ? null : Number(event.target.value))} placeholder="Đơn giá" />
                    <input aria-label="Thành tiền" type="number" value={line.amount ?? ""} onChange={(event) => updateLine(line.id, "amount", event.target.value === "" ? null : Number(event.target.value))} placeholder="Thành tiền" />
                    <button className="line-delete" aria-label="Xóa dòng" onClick={() => setDraft((current) => ({ ...current, lineItems: current.lineItems.filter((item) => item.id !== line.id) }))}><Trash2 size={15} /></button>
                  </div>
                ))}
              </div>
            </>
          ) : <pre className="raw-text">{draft.rawText || "Không có text nguồn."}</pre>}
        </div>
        <div className="drawer-footer"><button className="button danger-ghost" onClick={() => onDelete(draft.id)}><Trash2 size={16} /> Xóa</button><div><button className="button secondary" onClick={onClose}>Hủy</button><button className="button primary" onClick={() => onSave(draft)}><CheckCircle2 size={17} /> Lưu & kiểm tra lại</button></div></div>
      </aside>
    </div>
  );
}

function NumberField({ label, value, onChange }) {
  return <label>{label}<input type="number" value={value ?? ""} onChange={(event) => onChange(event.target.value === "" ? null : Number(event.target.value))} /></label>;
}

function Guide({ onSamplePdf, busy }) {
  return (
    <section className="guide" id="guide">
      <div className="guide-heading"><span className="section-kicker">Hướng dẫn nhanh</span><h2>Từ chứng từ đến dữ liệu dùng được trong 3 bước</h2><p>Không cần cài đặt hay huấn luyện mô hình. Parser là các rule minh bạch, dễ kiểm thử và mở rộng.</p></div>
      <div className="steps-grid">
        <article><span className="step-number">01</span><div className="step-icon"><UploadCloud size={23} /></div><h3>Thêm hóa đơn</h3><p>Kéo thả PDF, ảnh chụp hoặc ảnh scan. PDF có text layer được đọc trực tiếp; PDF scan/ảnh sẽ chạy OCR Việt + Anh.</p></article>
        <article><span className="step-number">02</span><div className="step-icon"><CircleHelp size={23} /></div><h3>Review cảnh báo</h3><p>Bấm vào từng hóa đơn để sửa trường, thêm dòng hàng và đối chiếu với text nguồn. Rule kiểm tra sẽ chạy lại sau khi lưu.</p></article>
        <article><span className="step-number">03</span><div className="step-icon"><Download size={23} /></div><h3>Xuất & đối soát</h3><p>Tải XLSX gồm 3 sheet, CSV UTF-8 hoặc JSON. Kiểm tra tổng tiền, thuế và dòng hàng trước khi nhập vào hệ thống kế toán.</p></article>
      </div>
      <div className="guide-demo"><div><span className="section-kicker">Thử ngay, không cần dữ liệu thật</span><h3>Tạo một PDF hóa đơn mẫu ngay trong trình duyệt</h3><p>PDF này đi qua cùng pipeline đọc text, parse và validation như tệp bạn tải lên.</p></div><button className="button secondary" onClick={onSamplePdf} disabled={busy}><FileCheck2 size={17} /> Chạy PDF mẫu <ArrowRight size={16} /></button></div>
      <div className="privacy-section" id="privacy">
        <div className="privacy-icon"><ShieldCheck size={30} /></div>
        <div><span className="section-kicker">Local-first, có giới hạn rõ ràng</span><h2>Dữ liệu của bạn ở lại trên thiết bị</h2><p>Ứng dụng không có backend và không gửi tệp đi đâu. Kết quả được lưu trong IndexedDB để bạn có thể đóng tab và quay lại. OCR chạy trong trình duyệt; lần đầu cần internet để tải worker và dữ liệu ngôn ngữ.</p></div>
        <ul><li><CheckCircle2 size={16} /> Không tracking, quảng cáo hoặc tài khoản</li><li><CheckCircle2 size={16} /> OCR: tối đa 3 trang/PDF, text PDF: 10 trang</li><li><CheckCircle2 size={16} /> Không thay thế kiểm tra của kế toán</li></ul>
      </div>
    </section>
  );
}