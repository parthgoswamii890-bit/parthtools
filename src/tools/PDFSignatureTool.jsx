import { useRef, useState } from "react";
import { PDFDocument } from "pdf-lib";
import { formatFileSize, getPdfPageCount, isPdfFile } from "./pdfHelpers";

export default function PDFSignatureTool({ onBack }) {
  const fileInputRef = useRef(null);
  const sigCanvasRef = useRef(null);
  const drawingRef = useRef(false);

  const [file, setFile] = useState(null);
  const [pageCount, setPageCount] = useState(0);
  const [targetPage, setTargetPage] = useState(1);
  const [position, setPosition] = useState("bottom-right");
  const [inkColor, setInkColor] = useState("#1e3a8a");
  const [hasSig, setHasSig] = useState(false);
  const [status, setStatus] = useState(null);
  const [result, setResult] = useState(null);

  const handleFile = async (incoming) => {
    const selected = Array.from(incoming || [])[0];
    if (!selected || !isPdfFile(selected)) {
      setStatus({ type: "error", text: "Please select a valid PDF file." });
      return;
    }
    setFile(selected);
    setResult(null);
    setStatus(null);
    try {
      const count = await getPdfPageCount(selected);
      setPageCount(count);
      setTargetPage(count);
    } catch {
      setStatus({ type: "error", text: "Could not load this PDF file." });
    }
  };

  const getPos = (e) => {
    const c = sigCanvasRef.current;
    const rect = c.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: ((clientX - rect.left) / rect.width) * c.width,
      y: ((clientY - rect.top) / rect.height) * c.height,
    };
  };

  const startDraw = (e) => {
    const ctx = sigCanvasRef.current?.getContext("2d");
    if (!ctx) return;
    drawingRef.current = true;
    const { x, y } = getPos(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    setHasSig(true);
  };

  const moveDraw = (e) => {
    if (!drawingRef.current) return;
    const ctx = sigCanvasRef.current?.getContext("2d");
    if (!ctx) return;
    const { x, y } = getPos(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const endDraw = () => {
    drawingRef.current = false;
  };

  const clearSignature = () => {
    const c = sigCanvasRef.current;
    if (c) c.getContext("2d").clearRect(0, 0, c.width, c.height);
    setHasSig(false);
    setResult(null);
  };

  const signPdf = async () => {
    if (!file || !hasSig) {
      setStatus({ type: "error", text: "Please upload a PDF and draw your signature." });
      return;
    }
    setStatus(null);
    try {
      const sigPngBlob = await new Promise((r) => sigCanvasRef.current.toBlob(r, "image/png"));
      const sigBytes = await sigPngBlob.arrayBuffer();
      const pdf = await PDFDocument.load(await file.arrayBuffer());
      const sigImg = await pdf.embedPng(sigBytes);
      const pageIdx = Math.min(pdf.getPageCount() - 1, Math.max(0, Number(targetPage) - 1));
      const page = pdf.getPage(pageIdx);
      const { width, height } = page.getSize();
      const drawW = 150;
      const drawH = (sigImg.height / sigImg.width) * drawW;

      let x = width - drawW - 40;
      let y = 36;
      if (position === "bottom-left") x = 40;
      else if (position === "bottom-center") x = (width - drawW) / 2;
      else if (position === "top-right") { x = width - drawW - 40; y = height - drawH - 40; }

      page.drawImage(sigImg, { x, y, width: drawW, height: drawH });
      const outBytes = await pdf.save({ useObjectStreams: true });
      setResult({
        bytes: outBytes,
        filename: `${file.name.replace(/\.pdf$/i, "")}-signed.pdf`,
        size: outBytes.byteLength,
      });
      setStatus({ type: "success", text: `Signature placed on page ${pageIdx + 1}!` });
    } catch {
      setStatus({ type: "error", text: "Could not sign this PDF." });
    }
  };

  const downloadSigned = () => {
    if (!result) return;
    const blob = new Blob([result.bytes], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = result.filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <main className="pdf-tool-page">
      <div className="pdf-tool-container">
        <button className="pdf-back" onClick={onBack} type="button">
          ← Back to Tools
        </button>

        <div className="pdf-tool-header">
          <div className="pdf-tool-badge">✒️</div>
          <div>
            <h1>PDF Signature</h1>
            <p>PRIVATE LOCAL PROCESSING — YOUR PDF &amp; SIGNATURE STAY ON YOUR DEVICE</p>
          </div>
        </div>

        <section className="pdf-tool-card">
          <div className="pdf-dropzone" onClick={() => fileInputRef.current?.click()} role="button" tabIndex={0}>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.pdf"
              hidden
              onChange={(e) => {
                handleFile(e.target.files);
                e.target.value = "";
              }}
            />
            <div className="pdf-dropzone-icon">📄</div>
            <strong>{file ? file.name : "Drop a PDF file here, or click to browse"}</strong>
            <span>{file ? `${formatFileSize(file.size)} • ${pageCount} pages` : "Processed locally in your browser"}</span>
          </div>

          <div className="pdf-options-box">
            <div className="pdf-options-header">
              <label>Draw Your Signature Below</label>
              <div className="pdf-preset-btns">
                {["#1e3a8a", "#0f172a", "#000000"].map((c) => (
                  <button key={c} type="button" className={`pdf-chip-btn ${inkColor === c ? "active-chip" : ""}`} onClick={() => setInkColor(c)}>
                    {c === "#1e3a8a" ? "Blue Ink" : c === "#0f172a" ? "Slate" : "Black"}
                  </button>
                ))}
                <button type="button" className="pdf-chip-btn" onClick={clearSignature}>Clear Pad</button>
              </div>
            </div>
            <canvas
              ref={sigCanvasRef}
              width={560}
              height={170}
              onMouseDown={startDraw}
              onMouseMove={moveDraw}
              onMouseUp={endDraw}
              onMouseLeave={endDraw}
              onTouchStart={startDraw}
              onTouchMove={moveDraw}
              onTouchEnd={endDraw}
              style={{ width: "100%", height: 160, background: "#ffffff", border: "1px solid var(--border)", borderRadius: 12, touchAction: "none", cursor: "crosshair" }}
            />
          </div>

          {file && (
            <div className="tool-grid-2">
              <div>
                <label className="tool-sub-label">Page Number (1–{pageCount})</label>
                <input type="number" min="1" max={pageCount} className="pdf-text-input" value={targetPage} onChange={(e) => setTargetPage(Number(e.target.value))} />
              </div>
              <div>
                <label className="tool-sub-label">Placement</label>
                <select className="pdf-text-input" value={position} onChange={(e) => setPosition(e.target.value)}>
                  <option value="bottom-right">Bottom Right</option>
                  <option value="bottom-center">Bottom Center</option>
                  <option value="bottom-left">Bottom Left</option>
                  <option value="top-right">Top Right</option>
                </select>
              </div>
            </div>
          )}

          <button type="button" className="pdf-action" onClick={signPdf} disabled={!file || !hasSig}>
            Sign PDF Locally
          </button>

          {status && (
            <div className={`pdf-alert ${status.type}`} role="alert">
              <span>{status.type === "success" ? "✓" : "⚠"}</span>
              <p>{status.text}</p>
            </div>
          )}

          {result && (
            <div className="pdf-result-box">
              <div><strong>{result.filename}</strong><span>{formatFileSize(result.size)}</span></div>
              <button type="button" className="pdf-download-btn" onClick={downloadSigned}>⬇ Download Signed PDF</button>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
