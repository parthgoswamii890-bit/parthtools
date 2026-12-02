import { useRef, useState } from "react";
import { PDFDocument, PDFName, PDFRawStream } from "pdf-lib";
import { formatFileSize, isPdfFile } from "./pdfHelpers";

async function inflateFlateStream(bytes) {
  if (typeof DecompressionStream === "undefined") return null;
  const stream = new Blob([bytes])
    .stream()
    .pipeThrough(new DecompressionStream("deflate"));
  const buf = await new Response(stream).arrayBuffer();
  return new Uint8Array(buf);
}

function decodePdfLiteralStrings(content) {
  const chunks = [];
  // Match literal strings (...) inside text blocks
  let i = 0;
  while (i < content.length) {
    if (content[i] === "(") {
      i++;
      let current = "";
      let depth = 1;
      while (i < content.length && depth > 0) {
        const ch = content[i];
        if (ch === "\\") {
          const next = content[i + 1];
          if (next === "n") current += "\n";
          else if (next === "r") current += "\r";
          else if (next === "t") current += "\t";
          else if (next) current += next;
          i += 2;
        } else if (ch === "(") {
          depth++;
          current += ch;
          i++;
        } else if (ch === ")") {
          depth--;
          if (depth > 0) current += ch;
          i++;
        } else {
          current += ch;
          i++;
        }
      }
      if (current.trim()) chunks.push(current);
    } else {
      i++;
    }
  }
  return chunks.join(" ").replace(/\s+/g, " ").trim();
}

async function extractTextFromPdf(file) {
  const bytes = await file.arrayBuffer();
  const pdf = await PDFDocument.load(bytes);
  const decoder = new TextDecoder("latin1");
  const pagesText = [];

  for (let p = 0; p < pdf.getPageCount(); p++) {
    const page = pdf.getPage(p);
    const contentsRef = page.node.Contents();
    if (!contentsRef) continue;

    const refs = Array.isArray(contentsRef)
      ? contentsRef
      : contentsRef.asArray
        ? contentsRef.asArray()
        : [contentsRef];

    let pageLines = [];
    for (const ref of refs) {
      const obj = pdf.context.lookup(ref);
      if (!(obj instanceof PDFRawStream)) continue;

      let rawBytes = obj.contents;
      const filter = obj.dict.get(PDFName.of("Filter"));
      if (filter === PDFName.of("FlateDecode")) {
        try {
          const inflated = await inflateFlateStream(rawBytes);
          if (inflated) rawBytes = inflated;
        } catch {
          continue;
        }
      }

      const contentStr = decoder.decode(rawBytes);
      const extracted = decodePdfLiteralStrings(contentStr);
      if (extracted) pageLines.push(extracted);
    }

    if (pageLines.length > 0) {
      pagesText.push(pageLines.join("\n"));
    }
  }

  return {
    pageCount: pdf.getPageCount(),
    text: pagesText.join("\n\n"),
  };
}

function downloadWordDoc(text, filename) {
  const escaped = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .split(/\n+/)
    .map((line) => `<p>${line}</p>`)
    .join("");

  const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>Document</title></head><body>${escaped}</body></html>`;
  const blob = new Blob(["\ufeff", html], { type: "application/msword" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function PDFToWordTool({ onBack }) {
  const fileInputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [extractedText, setExtractedText] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(null);

  const handleFile = async (incoming) => {
    const selected = Array.from(incoming || [])[0];
    if (!selected) return;

    if (!isPdfFile(selected)) {
      setStatus({ type: "error", text: "Please select a valid PDF file." });
      return;
    }

    setFile(selected);
    setExtractedText("");
    setStatus(null);
    setLoading(true);

    try {
      const res = await extractTextFromPdf(selected);
      if (!res.text.trim()) {
        setStatus({
          type: "info",
          text: `Loaded ${res.pageCount}-page PDF, but no selectable text streams were found (it may be a scanned image PDF or use custom font encoding).`,
        });
      } else {
        setExtractedText(res.text);
        setStatus({
          type: "success",
          text: `Extracted text from ${res.pageCount} page${res.pageCount === 1 ? "" : "s"}. Ready to download as Word (.doc)!`,
        });
      }
    } catch {
      setStatus({
        type: "error",
        text: "Could not read this PDF. It may be corrupted or password-protected.",
      });
    } finally {
      setLoading(false);
    }
  };

  const baseName = file?.name.replace(/\.pdf$/i, "") || "document";

  return (
    <main className="pdf-tool-page">
      <div className="pdf-tool-container">
        <button className="pdf-back" onClick={onBack} type="button">
          ← Back to Tools
        </button>

        <div className="pdf-tool-header">
          <div className="pdf-tool-badge">📝</div>
          <div>
            <h1>PDF to Word</h1>
            <p>Extract readable text from PDF documents and export as a Word (.doc) file.</p>
          </div>
        </div>

        <section className="pdf-tool-card">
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
              handleFile(e.dataTransfer.files);
            }}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
          >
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
            <div className="pdf-dropzone-icon">📝</div>
            <strong>Drop a PDF file here, or click to browse</strong>
            <span>Extracts text locally in your browser</span>
          </div>

          {file && (
            <div className="pdf-file-item">
              <div className="pdf-file-info">
                <span className="pdf-file-icon">📄</span>
                <div className="pdf-file-meta">
                  <strong>{file.name}</strong>
                  <span>{formatFileSize(file.size)}</span>
                </div>
              </div>
              <button
                type="button"
                className="pdf-remove-btn"
                onClick={() => {
                  setFile(null);
                  setExtractedText("");
                  setStatus(null);
                }}
                aria-label="Remove PDF"
              >
                ✕
              </button>
            </div>
          )}

          {loading && <p className="pdf-field-hint">Extracting text from PDF...</p>}

          {status && (
            <div className={`pdf-alert ${status.type}`} role="alert">
              <span>{status.type === "success" ? "✓" : status.type === "error" ? "⚠" : "ℹ"}</span>
              <p>{status.text}</p>
            </div>
          )}

          {extractedText && (
            <>
              <div className="pdf-options-box">
                <label htmlFor="pdf-word-preview">Extracted Text (editable)</label>
                <textarea
                  id="pdf-word-preview"
                  className="tool-textarea"
                  rows={8}
                  value={extractedText}
                  onChange={(e) => setExtractedText(e.target.value)}
                />
              </div>
              <div className="pdf-result-box">
                <div>
                  <strong>{baseName}.doc</strong>
                  <span>Word-compatible document</span>
                </div>
                <button
                  type="button"
                  className="pdf-download-btn"
                  onClick={() => downloadWordDoc(extractedText, `${baseName}.doc`)}
                >
                  ⬇ Download Word (.doc)
                </button>
              </div>
            </>
          )}
        </section>

        <p className="pdf-privacy-note">
          🔒 100% private: PDFs are processed locally in your browser.
        </p>
      </div>
    </main>
  );
}
