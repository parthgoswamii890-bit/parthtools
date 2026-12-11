import { useRef, useState } from "react";
import { PDFDocument, StandardFonts, degrees, rgb } from "pdf-lib";
import { formatFileSize, getPdfPageCount, isPdfFile } from "./pdfHelpers";

function triggerPdfDownload(bytes, filename) {
  const blob = new Blob([bytes], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function parseSingleIndices(input, totalPages) {
  const parts = (input || "")
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) {
    throw new Error("Please enter at least one page number or range.");
  }
  const indices = [];
  for (const part of parts) {
    if (/^\d+$/.test(part)) {
      const n = Number(part);
      if (n < 1 || n > totalPages) {
        throw new Error(`Page ${n} is out of bounds (1-${totalPages}).`);
      }
      indices.push(n - 1);
    } else if (/^\d+\s*-\s*\d+$/.test(part)) {
      const [s, e] = part.split("-").map((x) => Number(x.trim()));
      if (s < 1 || e > totalPages || s > e) {
        throw new Error(`Invalid range "${part}" (valid: 1-${totalPages}).`);
      }
      for (let i = s; i <= e; i++) indices.push(i - 1);
    } else {
      throw new Error(`Invalid format "${part}". Use e.g. "1-3, 5".`);
    }
  }
  return indices;
}

export default function PDFExtraTools({ toolName, onBack }) {
  const fileInputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [pageCount, setPageCount] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(null);
  const [result, setResult] = useState(null);

  // Tool options
  const [angle, setAngle] = useState(90);
  const [pageInput, setPageInput] = useState("");
  const [watermarkText, setWatermarkText] = useState("CONFIDENTIAL");
  const [watermarkOpacity, setWatermarkOpacity] = useState(0.25);
  const [pageNumPosition, setPageNumPosition] = useState("bottom");

  // Metadata
  const [metaFields, setMetaFields] = useState({
    title: "",
    author: "",
    subject: "",
    keywords: "",
    creator: "",
  });

  // Certificate fields
  const [certRecipient, setCertRecipient] = useState("Parth Goswami");
  const [certCourse, setCertCourse] = useState("Full-Stack Web Development");
  const [certIssuer, setCertIssuer] = useState("PARTH TOOLS Academy");
  const [certDate, setCertDate] = useState("2026-12-11");

  // Invoice fields
  const [invFrom, setInvFrom] = useState("PARTH TOOLS Studio");
  const [invTo, setInvTo] = useState("Acme Client Ltd.");
  const [invNumber, setInvNumber] = useState("INV-2026-001");
  const [invTaxRate, setInvTaxRate] = useState(18);
  const [invItems, setInvItems] = useState([
    { desc: "Web Design & Development", qty: 1, price: 25000 },
    { desc: "Performance & SEO Audit", qty: 1, price: 5000 },
  ]);

  const isGeneratorOnly =
    toolName === "Certificate Generator" || toolName === "Invoice Generator";

  const handleFileSelect = async (incoming) => {
    const selected = Array.from(incoming || [])[0];
    if (!selected) return;
    if (!isPdfFile(selected)) {
      setStatus({ type: "error", text: "Please select a valid PDF file." });
      return;
    }
    setFile(selected);
    setResult(null);
    setStatus(null);
    try {
      const count = await getPdfPageCount(selected);
      setPageCount(count);
      if (toolName === "Reorder PDF Pages") {
        setPageInput(Array.from({ length: count }, (_, i) => i + 1).join(", "));
      } else if (toolName === "Rotate PDF") {
        setPageInput(`1-${count}`);
      } else if (toolName === "Delete PDF Pages" || toolName === "Extract PDF Pages") {
        setPageInput("1");
      }
      if (toolName === "PDF Metadata Editor") {
        const pdf = await PDFDocument.load(await selected.arrayBuffer());
        setMetaFields({
          title: pdf.getTitle() || "",
          author: pdf.getAuthor() || "",
          subject: pdf.getSubject() || "",
          keywords: pdf.getKeywords() || "",
          creator: pdf.getCreator() || "",
        });
      }
    } catch {
      setStatus({
        type: "error",
        text: "Could not read this PDF. It may be corrupted or encrypted.",
      });
    }
  };

  const runPdfTool = async () => {
    setLoading(true);
    setStatus(null);
    setResult(null);

    try {
      if (toolName === "Certificate Generator") {
        const doc = await PDFDocument.create();
        const page = doc.addPage([842, 595]); // A4 Landscape
        const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
        const fontReg = await doc.embedFont(StandardFonts.Helvetica);

        page.drawRectangle({
          x: 24,
          y: 24,
          width: 794,
          height: 547,
          borderColor: rgb(0.32, 0.27, 0.9),
          borderWidth: 4,
        });
        page.drawRectangle({
          x: 34,
          y: 34,
          width: 774,
          height: 527,
          borderColor: rgb(0.55, 0.36, 0.96),
          borderWidth: 1.5,
        });

        page.drawText("CERTIFICATE OF COMPLETION", {
          x: 195,
          y: 470,
          size: 28,
          font: fontBold,
          color: rgb(0.2, 0.24, 0.45),
        });
        page.drawText("This is proudly presented to", {
          x: 315,
          y: 410,
          size: 16,
          font: fontReg,
          color: rgb(0.35, 0.38, 0.48),
        });
        page.drawText(certRecipient || "Recipient Name", {
          x: Math.max(80, 421 - (certRecipient.length * 10)),
          y: 345,
          size: 36,
          font: fontBold,
          color: rgb(0.32, 0.27, 0.9),
        });
        page.drawText(`For successfully completing: ${certCourse}`, {
          x: 190,
          y: 275,
          size: 18,
          font: fontReg,
          color: rgb(0.15, 0.18, 0.28),
        });
        page.drawText(`Issued by ${certIssuer}  •  Date: ${certDate}`, {
          x: 230,
          y: 120,
          size: 13,
          font: fontReg,
          color: rgb(0.4, 0.44, 0.55),
        });

        const bytes = await doc.save();
        setResult({ bytes, filename: "certificate.pdf", size: bytes.byteLength });
        setStatus({ type: "success", text: "Certificate PDF generated!" });
        return;
      }

      if (toolName === "Invoice Generator") {
        const doc = await PDFDocument.create();
        const page = doc.addPage([595, 842]);
        const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
        const fontReg = await doc.embedFont(StandardFonts.Helvetica);

        page.drawText("INVOICE", { x: 48, y: 780, size: 28, font: fontBold, color: rgb(0.32, 0.27, 0.9) });
        page.drawText(`Invoice #: ${invNumber}`, { x: 48, y: 750, size: 11, font: fontReg });
        page.drawText(`From: ${invFrom}`, { x: 48, y: 724, size: 12, font: fontBold });
        page.drawText(`Bill To: ${invTo}`, { x: 48, y: 704, size: 12, font: fontReg });

        let y = 650;
        page.drawText("Item Description", { x: 48, y, size: 11, font: fontBold });
        page.drawText("Qty", { x: 350, y, size: 11, font: fontBold });
        page.drawText("Price", { x: 410, y, size: 11, font: fontBold });
        page.drawText("Total", { x: 485, y, size: 11, font: fontBold });
        y -= 16;

        let subtotal = 0;
        for (const item of invItems) {
          const lineTotal = (Number(item.qty) || 0) * (Number(item.price) || 0);
          subtotal += lineTotal;
          page.drawText(String(item.desc || "Item").slice(0, 42), { x: 48, y, size: 10, font: fontReg });
          page.drawText(String(item.qty), { x: 350, y, size: 10, font: fontReg });
          page.drawText(String(item.price), { x: 410, y, size: 10, font: fontReg });
          page.drawText(lineTotal.toFixed(2), { x: 485, y, size: 10, font: fontReg });
          y -= 20;
        }

        const tax = (subtotal * (Number(invTaxRate) || 0)) / 100;
        const grand = subtotal + tax;
        y -= 20;
        page.drawText(`Subtotal: ${subtotal.toFixed(2)}`, { x: 390, y, size: 11, font: fontReg });
        y -= 18;
        page.drawText(`Tax (${invTaxRate}%): ${tax.toFixed(2)}`, { x: 390, y, size: 11, font: fontReg });
        y -= 22;
        page.drawText(`Grand Total: ${grand.toFixed(2)}`, { x: 390, y, size: 13, font: fontBold, color: rgb(0.32, 0.27, 0.9) });

        const bytes = await doc.save();
        setResult({ bytes, filename: `${invNumber || "invoice"}.pdf`, size: bytes.byteLength });
        setStatus({ type: "success", text: "Invoice PDF generated!" });
        return;
      }

      if (!file) throw new Error("Please select a PDF file.");
      const bytes = await file.arrayBuffer();
      const base = file.name.replace(/\.pdf$/i, "") || "document";

      if (toolName === "Rotate PDF") {
        const pdf = await PDFDocument.load(bytes);
        const indices = parseSingleIndices(pageInput, pdf.getPageCount());
        const pages = pdf.getPages();
        indices.forEach((idx) => {
          const current = pages[idx].getRotation().angle;
          pages[idx].setRotation(degrees((current + angle) % 360));
        });
        const out = await pdf.save({ useObjectStreams: true });
        setResult({ bytes: out, filename: `${base}-rotated.pdf`, size: out.byteLength });
        setStatus({ type: "success", text: `Rotated ${indices.length} page(s) by ${angle}°!` });
      } else if (toolName === "Delete PDF Pages") {
        const pdf = await PDFDocument.load(bytes);
        const total = pdf.getPageCount();
        const toDelete = new Set(parseSingleIndices(pageInput, total));
        if (toDelete.size >= total) {
          throw new Error("You cannot delete all pages from the PDF.");
        }
        const keepIndices = Array.from({ length: total }, (_, i) => i).filter(
          (i) => !toDelete.has(i)
        );
        const outPdf = await PDFDocument.create();
        const copied = await outPdf.copyPages(pdf, keepIndices);
        copied.forEach((p) => outPdf.addPage(p));
        const out = await outPdf.save({ useObjectStreams: true });
        setResult({ bytes: out, filename: `${base}-edited.pdf`, size: out.byteLength });
        setStatus({ type: "success", text: `Removed ${toDelete.size} page(s). Remaining: ${keepIndices.length} pages.` });
      } else if (toolName === "Extract PDF Pages") {
        const pdf = await PDFDocument.load(bytes);
        const indices = parseSingleIndices(pageInput, pdf.getPageCount());
        const outPdf = await PDFDocument.create();
        const copied = await outPdf.copyPages(pdf, indices);
        copied.forEach((p) => outPdf.addPage(p));
        const out = await outPdf.save({ useObjectStreams: true });
        setResult({ bytes: out, filename: `${base}-extracted.pdf`, size: out.byteLength });
        setStatus({ type: "success", text: `Extracted ${indices.length} page(s) into a new PDF!` });
      } else if (toolName === "Reorder PDF Pages") {
        const pdf = await PDFDocument.load(bytes);
        const indices = parseSingleIndices(pageInput, pdf.getPageCount());
        const outPdf = await PDFDocument.create();
        const copied = await outPdf.copyPages(pdf, indices);
        copied.forEach((p) => outPdf.addPage(p));
        const out = await outPdf.save({ useObjectStreams: true });
        setResult({ bytes: out, filename: `${base}-reordered.pdf`, size: out.byteLength });
        setStatus({ type: "success", text: `Reordered PDF (${indices.length} pages)!` });
      } else if (toolName === "PDF Watermark") {
        if (!watermarkText.trim()) throw new Error("Please enter watermark text.");
        const pdf = await PDFDocument.load(bytes);
        const font = await pdf.embedFont(StandardFonts.HelveticaBold);
        const pages = pdf.getPages();
        pages.forEach((p) => {
          const { width, height } = p.getSize();
          p.drawText(watermarkText.trim(), {
            x: width * 0.18,
            y: height * 0.45,
            size: Math.max(24, Math.min(54, width / 11)),
            font,
            color: rgb(0.45, 0.45, 0.55),
            opacity: Number(watermarkOpacity),
            rotate: degrees(35),
          });
        });
        const out = await pdf.save({ useObjectStreams: true });
        setResult({ bytes: out, filename: `${base}-watermarked.pdf`, size: out.byteLength });
        setStatus({ type: "success", text: `Added watermark to ${pages.length} page(s)!` });
      } else if (toolName === "PDF Page Numbers") {
        const pdf = await PDFDocument.load(bytes);
        const font = await pdf.embedFont(StandardFonts.Helvetica);
        const pages = pdf.getPages();
        const total = pages.length;
        pages.forEach((p, idx) => {
          const { width, height } = p.getSize();
          const label = `Page ${idx + 1} of ${total}`;
          p.drawText(label, {
            x: width / 2 - label.length * 3,
            y: pageNumPosition === "top" ? height - 28 : 20,
            size: 10,
            font,
            color: rgb(0.3, 0.35, 0.45),
          });
        });
        const out = await pdf.save({ useObjectStreams: true });
        setResult({ bytes: out, filename: `${base}-numbered.pdf`, size: out.byteLength });
        setStatus({ type: "success", text: `Numbered ${total} page(s)!` });
      } else if (toolName === "PDF Metadata Editor") {
        const pdf = await PDFDocument.load(bytes);
        pdf.setTitle(metaFields.title);
        pdf.setAuthor(metaFields.author);
        pdf.setSubject(metaFields.subject);
        pdf.setKeywords(
          metaFields.keywords
            .split(",")
            .map((k) => k.trim())
            .filter(Boolean)
        );
        pdf.setCreator(metaFields.creator);
        const out = await pdf.save({ useObjectStreams: true });
        setResult({ bytes: out, filename: `${base}-metadata.pdf`, size: out.byteLength });
        setStatus({ type: "success", text: "PDF metadata updated successfully!" });
      }
    } catch (err) {
      setStatus({ type: "error", text: err?.message || "Failed to process PDF." });
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="pdf-tool-page">
      <div className="pdf-tool-container">
        <button className="pdf-back" onClick={onBack} type="button">
          ← Back to Tools
        </button>

        <div className="pdf-tool-header">
          <div className="pdf-tool-badge">📄</div>
          <div>
            <h1>{toolName}</h1>
            <p>PRIVATE LOCAL PROCESSING — YOUR FILE STAYS ON YOUR DEVICE</p>
          </div>
        </div>

        <section className="pdf-tool-card">
          {!isGeneratorOnly && (
            <>
              <div
                className={`pdf-dropzone ${isDragging ? "dragging" : ""}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  handleFileSelect(e.dataTransfer.files);
                }}
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/pdf,.pdf"
                  hidden
                  onChange={(e) => {
                    handleFileSelect(e.target.files);
                    e.target.value = "";
                  }}
                />
                <div className="pdf-dropzone-icon">📂</div>
                <strong>Drop a PDF file here, or click to browse</strong>
                <span>Processed locally in your browser</span>
              </div>

              {file && (
                <div className="pdf-file-item">
                  <div className="pdf-file-info">
                    <span className="pdf-file-icon">📄</span>
                    <div className="pdf-file-meta">
                      <strong>{file.name}</strong>
                      <span>
                        {formatFileSize(file.size)}
                        {pageCount ? ` • ${pageCount} pages` : ""}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="pdf-remove-btn"
                    onClick={() => {
                      setFile(null);
                      setPageCount(0);
                      setResult(null);
                      setStatus(null);
                    }}
                  >
                    ✕
                  </button>
                </div>
              )}
            </>
          )}

          {toolName === "Rotate PDF" && file && (
            <div className="pdf-options-box">
              <label>Rotation Angle</label>
              <div className="pdf-segmented">
                {[90, 180, 270].map((deg) => (
                  <button
                    key={deg}
                    type="button"
                    className={angle === deg ? "active" : ""}
                    onClick={() => setAngle(deg)}
                  >
                    {deg}° Clockwise
                  </button>
                ))}
              </div>
              <label htmlFor="rot-pages">Pages (1–{pageCount})</label>
              <input
                id="rot-pages"
                className="pdf-text-input"
                value={pageInput}
                onChange={(e) => setPageInput(e.target.value)}
                placeholder="e.g. 1-3, 5"
              />
            </div>
          )}

          {(toolName === "Delete PDF Pages" ||
            toolName === "Extract PDF Pages" ||
            toolName === "Reorder PDF Pages") &&
            file && (
              <div className="pdf-options-box">
                <div className="pdf-options-header">
                  <label htmlFor="pdf-pages-input">
                    {toolName === "Reorder PDF Pages"
                      ? `New Page Order (1–${pageCount})`
                      : `Pages to ${toolName === "Delete PDF Pages" ? "Delete" : "Extract"} (1–${pageCount})`}
                  </label>
                  {toolName === "Reorder PDF Pages" && (
                    <button
                      type="button"
                      className="pdf-chip-btn"
                      onClick={() =>
                        setPageInput(
                          Array.from({ length: pageCount }, (_, i) => pageCount - i).join(", ")
                        )
                      }
                    >
                      Reverse Order
                    </button>
                  )}
                </div>
                <input
                  id="pdf-pages-input"
                  className="pdf-text-input"
                  value={pageInput}
                  onChange={(e) => setPageInput(e.target.value)}
                  placeholder="e.g. 1, 3-5"
                />
              </div>
            )}

          {toolName === "PDF Watermark" && file && (
            <div className="pdf-options-box">
              <label htmlFor="wm-text">Watermark Text</label>
              <input
                id="wm-text"
                className="pdf-text-input"
                value={watermarkText}
                onChange={(e) => setWatermarkText(e.target.value)}
              />
              <label htmlFor="wm-op">Opacity ({Math.round(watermarkOpacity * 100)}%)</label>
              <input
                id="wm-op"
                type="range"
                min="0.1"
                max="0.7"
                step="0.05"
                value={watermarkOpacity}
                onChange={(e) => setWatermarkOpacity(Number(e.target.value))}
                className="tool-range"
              />
            </div>
          )}

          {toolName === "PDF Page Numbers" && file && (
            <div className="pdf-options-box">
              <label>Position</label>
              <div className="pdf-segmented">
                <button
                  type="button"
                  className={pageNumPosition === "bottom" ? "active" : ""}
                  onClick={() => setPageNumPosition("bottom")}
                >
                  Bottom Center
                </button>
                <button
                  type="button"
                  className={pageNumPosition === "top" ? "active" : ""}
                  onClick={() => setPageNumPosition("top")}
                >
                  Top Center
                </button>
              </div>
            </div>
          )}

          {toolName === "PDF Metadata Editor" && file && (
            <div className="pdf-options-box">
              {["title", "author", "subject", "keywords", "creator"].map((field) => (
                <div key={field}>
                  <label className="tool-sub-label" htmlFor={`meta-${field}`}>
                    {field.charAt(0).toUpperCase() + field.slice(1)}
                  </label>
                  <input
                    id={`meta-${field}`}
                    className="pdf-text-input"
                    value={metaFields[field]}
                    onChange={(e) =>
                      setMetaFields((prev) => ({ ...prev, [field]: e.target.value }))
                    }
                  />
                </div>
              ))}
            </div>
          )}

          {toolName === "Certificate Generator" && (
            <div className="pdf-options-box">
              <label className="tool-sub-label" htmlFor="cert-name">Recipient Name</label>
              <input id="cert-name" className="pdf-text-input" value={certRecipient} onChange={(e) => setCertRecipient(e.target.value)} />
              <label className="tool-sub-label" htmlFor="cert-course">Course / Achievement</label>
              <input id="cert-course" className="pdf-text-input" value={certCourse} onChange={(e) => setCertCourse(e.target.value)} />
              <div className="tool-grid-2">
                <div>
                  <label className="tool-sub-label" htmlFor="cert-issuer">Issuer</label>
                  <input id="cert-issuer" className="pdf-text-input" value={certIssuer} onChange={(e) => setCertIssuer(e.target.value)} />
                </div>
                <div>
                  <label className="tool-sub-label" htmlFor="cert-date">Date</label>
                  <input id="cert-date" type="date" className="pdf-text-input" value={certDate} onChange={(e) => setCertDate(e.target.value)} />
                </div>
              </div>
            </div>
          )}

          {toolName === "Invoice Generator" && (
            <div className="pdf-options-box">
              <div className="tool-grid-3">
                <div>
                  <label className="tool-sub-label">From</label>
                  <input className="pdf-text-input" value={invFrom} onChange={(e) => setInvFrom(e.target.value)} />
                </div>
                <div>
                  <label className="tool-sub-label">Bill To</label>
                  <input className="pdf-text-input" value={invTo} onChange={(e) => setInvTo(e.target.value)} />
                </div>
                <div>
                  <label className="tool-sub-label">Invoice # / Tax %</label>
                  <div className="tool-grid-2">
                    <input className="pdf-text-input" value={invNumber} onChange={(e) => setInvNumber(e.target.value)} />
                    <input type="number" className="pdf-text-input" value={invTaxRate} onChange={(e) => setInvTaxRate(Number(e.target.value))} />
                  </div>
                </div>
              </div>
              {invItems.map((item, idx) => (
                <div className="tool-grid-3" key={idx}>
                  <input
                    className="pdf-text-input"
                    placeholder="Description"
                    value={item.desc}
                    onChange={(e) =>
                      setInvItems((prev) =>
                        prev.map((it, i) => (i === idx ? { ...it, desc: e.target.value } : it))
                      )
                    }
                  />
                  <input
                    type="number"
                    className="pdf-text-input"
                    placeholder="Qty"
                    value={item.qty}
                    onChange={(e) =>
                      setInvItems((prev) =>
                        prev.map((it, i) => (i === idx ? { ...it, qty: e.target.value } : it))
                      )
                    }
                  />
                  <input
                    type="number"
                    className="pdf-text-input"
                    placeholder="Price"
                    value={item.price}
                    onChange={(e) =>
                      setInvItems((prev) =>
                        prev.map((it, i) => (i === idx ? { ...it, price: e.target.value } : it))
                      )
                    }
                  />
                </div>
              ))}
              <button
                type="button"
                className="pdf-chip-btn"
                onClick={() => setInvItems((prev) => [...prev, { desc: "New Item", qty: 1, price: 1000 }])}
              >
                + Add Line Item
              </button>
            </div>
          )}

          <button
            type="button"
            className="pdf-action"
            onClick={runPdfTool}
            disabled={loading || (!isGeneratorOnly && !file)}
          >
            {loading ? "Processing..." : `Run ${toolName}`}
          </button>

          {status && (
            <div className={`pdf-alert ${status.type}`} role="alert">
              <span>{status.type === "success" ? "✓" : "⚠"}</span>
              <p>{status.text}</p>
            </div>
          )}

          {result && (
            <div className="pdf-result-box">
              <div>
                <strong>{result.filename}</strong>
                <span>{formatFileSize(result.size)}</span>
              </div>
              <button
                type="button"
                className="pdf-download-btn"
                onClick={() => triggerPdfDownload(result.bytes, result.filename)}
              >
                ⬇ Download PDF
              </button>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
