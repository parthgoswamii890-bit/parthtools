import { useEffect, useMemo, useRef, useState } from "react";
import {
  compressPDFDocument,
  convertImagesToPDF,
  formatFileSize,
  getPdfPageCount,
  isPdfFile,
  isSupportedImageFile,
  mergePDFDocuments,
  splitPDFDocument,
} from "./pdfHelpers";

const TOOL_META = {
  "PDF Merger": {
    icon: "📄",
    subtitle: "Combine multiple PDF files into one organized document.",
    accept: "application/pdf,.pdf",
    multiple: true,
    dropHint: "Drop PDF files here, or click to browse",
    actionLabel: "Merge PDFs",
  },
  "PDF Splitter": {
    icon: "✂️",
    subtitle: "Extract specific page ranges and download separate PDFs.",
    accept: "application/pdf,.pdf",
    multiple: false,
    dropHint: "Drop a PDF file here, or click to browse",
    actionLabel: "Split PDF",
  },
  "Images to PDF": {
    icon: "🖼️",
    subtitle: "Convert multiple JPG and PNG images into a single PDF.",
    accept: "image/jpeg,image/png,.jpg,.jpeg,.png",
    multiple: true,
    dropHint: "Drop JPG or PNG images here, or click to browse",
    actionLabel: "Convert to PDF",
  },
  "PDF Compressor": {
    icon: "🗜️",
    subtitle: "Reduce PDF file size locally with genuine stream and image optimization.",
    accept: "application/pdf,.pdf",
    multiple: false,
    dropHint: "Drop a PDF file here, or click to browse",
    actionLabel: "Compress PDF",
  },
};

function triggerDownload(bytes, filename) {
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

export default function PDFTools({ toolName, onBack }) {
  const meta = TOOL_META[toolName] || TOOL_META["PDF Merger"];
  const fileInputRef = useRef(null);

  const [files, setFiles] = useState([]);
  const [isDragging, setIsDragging] = useState(false);

  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressText, setProgressText] = useState("");

  const [status, setStatus] = useState(null); // { type: 'success' | 'error' | 'info', text: string }
  const [result, setResult] = useState(null); // Single result or array for splitter

  // Tool-specific options
  const [pdfPageCount, setPdfPageCount] = useState(null);
  const [splitRanges, setSplitRanges] = useState("");
  const [imagePageSize, setImagePageSize] = useState("fit");
  const [compressionLevel, setCompressionLevel] = useState("balanced");

  const isMerge = toolName === "PDF Merger";
  const isSplit = toolName === "PDF Splitter";
  const isImages = toolName === "Images to PDF";
  const isCompress = toolName === "PDF Compressor";

  // Manage object URLs for image thumbnails
  const imagePreviews = useMemo(() => {
    if (!isImages) return {};
    const nextPreviews = {};
    for (const f of files) {
      const key = `${f.name}-${f.size}-${f.lastModified}`;
      nextPreviews[key] = URL.createObjectURL(f);
    }
    return nextPreviews;
  }, [files, isImages]);

  useEffect(() => {
    return () => {
      Object.values(imagePreviews).forEach((url) => URL.revokeObjectURL(url));
    };
  }, [imagePreviews]);

  const handleIncomingFiles = async (incomingList) => {
    const incoming = Array.from(incomingList || []);
    if (incoming.length === 0) return;

    const valid = incoming.filter((f) =>
      isImages ? isSupportedImageFile(f) : isPdfFile(f)
    );
    const rejectedCount = incoming.length - valid.length;

    if (valid.length === 0) {
      setStatus({
        type: "error",
        text: isImages
          ? "Unsupported file type. Please select JPG or PNG images."
          : "Unsupported file type. Please select valid PDF files.",
      });
      return;
    }

    setResult(null);
    setStatus(
      rejectedCount > 0
        ? {
            type: "info",
            text: `${rejectedCount} unsupported file(s) were skipped.`,
          }
        : null
    );

    if (meta.multiple) {
      setFiles((prev) => [...prev, ...valid]);
    } else {
      const singleFile = valid[0];
      setFiles([singleFile]);

      if (isSplit) {
        try {
          const count = await getPdfPageCount(singleFile);
          setPdfPageCount(count);
          setSplitRanges(count > 1 ? `1-${Math.ceil(count / 2)}, ${Math.ceil(count / 2) + 1}-${count}` : "1");
        } catch {
          setPdfPageCount(null);
          setSplitRanges("");
          setStatus({
            type: "error",
            text: `Could not read "${singleFile.name}". It may be corrupted or password-protected.`,
          });
        }
      }
    }
  };

  const removeFile = (index) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
    setResult(null);
    setStatus(null);
    if (isSplit) {
      setPdfPageCount(null);
      setSplitRanges("");
    }
  };

  const moveFile = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= files.length) return;
    setFiles((prev) => {
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
    setResult(null);
  };

  const clearAllFiles = () => {
    setFiles([]);
    setResult(null);
    setStatus(null);
    setPdfPageCount(null);
    setSplitRanges("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const applySplitPreset = (mode) => {
    if (!pdfPageCount) return;
    if (mode === "every") {
      const all = Array.from({ length: pdfPageCount }, (_, i) => String(i + 1)).join(", ");
      setSplitRanges(all);
    } else if (mode === "halves") {
      if (pdfPageCount === 1) {
        setSplitRanges("1");
      } else {
        const mid = Math.ceil(pdfPageCount / 2);
        setSplitRanges(`1-${mid}, ${mid + 1}-${pdfPageCount}`);
      }
    }
  };

  const handleRun = async () => {
    setStatus(null);
    setResult(null);
    setLoading(true);
    setProgress(5);
    setProgressText("Starting...");

    const updateProgress = (pct, text) => {
      setProgress(pct);
      if (text) setProgressText(text);
    };

    try {
      if (isMerge) {
        const output = await mergePDFDocuments(files, updateProgress);
        setResult({ kind: "single", ...output });
        setStatus({
          type: "success",
          text: `Merged ${files.length} PDFs (${output.pageCount} total pages, ${formatFileSize(output.size)}).`,
        });
      } else if (isSplit) {
        const outputs = await splitPDFDocument(files[0], splitRanges, updateProgress);
        setResult({ kind: "multi", items: outputs });
        setStatus({
          type: "success",
          text: `Created ${outputs.length} separate PDF file${outputs.length === 1 ? "" : "s"}!`,
        });
      } else if (isImages) {
        const output = await convertImagesToPDF(files, imagePageSize, updateProgress);
        setResult({ kind: "single", ...output });
        setStatus({
          type: "success",
          text: `Converted ${files.length} image${files.length === 1 ? "" : "s"} into a ${output.pageCount}-page PDF (${formatFileSize(output.size)}).`,
        });
      } else if (isCompress) {
        const output = await compressPDFDocument(files[0], compressionLevel, updateProgress);
        setResult({ kind: "compress", ...output });
        if (output.wasReduced) {
          setStatus({
            type: "success",
            text: `Compressed successfully! Reduced from ${formatFileSize(output.originalSize)} to ${formatFileSize(output.compressedSize)} (${output.savedPercent}% smaller).`,
          });
        } else {
          setStatus({
            type: "info",
            text: `This PDF is already well-optimized (${formatFileSize(output.originalSize)}). Re-encoding did not produce a smaller file (${formatFileSize(output.compressedSize)}).`,
          });
        }
      }
    } catch (err) {
      setStatus({
        type: "error",
        text: err?.message || "Something went wrong while processing your file.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadAll = () => {
    if (result?.kind !== "multi") return;
    result.items.forEach((item, idx) => {
      setTimeout(() => triggerDownload(item.bytes, item.filename), idx * 180);
    });
  };

  return (
    <main className="pdf-tool-page">
      <div className="pdf-tool-container">
        <button className="pdf-back" onClick={onBack} type="button">
          ← Back to Tools
        </button>

        <div className="pdf-tool-header">
          <div className="pdf-tool-badge">{meta.icon}</div>
          <div>
            <h1>{toolName}</h1>
            <p>{meta.subtitle}</p>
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
              handleIncomingFiles(e.dataTransfer.files);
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
              accept={meta.accept}
              multiple={meta.multiple}
              hidden
              onChange={(e) => {
                handleIncomingFiles(e.target.files);
                e.target.value = "";
              }}
            />
            <div className="pdf-dropzone-icon">📂</div>
            <strong>{meta.dropHint}</strong>
            <span>
              {isImages
                ? "Supports JPG, JPEG, and PNG • Processed locally in your browser"
                : "Supports PDF files • Processed locally in your browser"}
            </span>
          </div>

          {files.length > 0 && (
            <div className="pdf-selected-section">
              <div className="pdf-selected-header">
                <span>
                  Selected {files.length === 1 ? "File" : `Files (${files.length})`}
                </span>
                <button
                  type="button"
                  className="pdf-clear-btn"
                  onClick={clearAllFiles}
                  disabled={loading}
                >
                  Clear All
                </button>
              </div>

              <ul className="pdf-file-list">
                {files.map((file, idx) => {
                  const key = `${file.name}-${file.size}-${file.lastModified}-${idx}`;
                  const previewKey = `${file.name}-${file.size}-${file.lastModified}`;
                  return (
                    <li className="pdf-file-item" key={key}>
                      <div className="pdf-file-info">
                        {isImages && imagePreviews[previewKey] ? (
                          <img
                            src={imagePreviews[previewKey]}
                            alt={file.name}
                            className="pdf-file-thumb"
                          />
                        ) : (
                          <span className="pdf-file-icon">📄</span>
                        )}
                        <div className="pdf-file-meta">
                          <strong title={file.name}>{file.name}</strong>
                          <span>
                            {formatFileSize(file.size)}
                            {isSplit && pdfPageCount ? ` • ${pdfPageCount} pages` : ""}
                          </span>
                        </div>
                      </div>

                      <div className="pdf-file-actions">
                        {meta.multiple && files.length > 1 && (
                          <>
                            <button
                              type="button"
                              className="pdf-icon-btn"
                              onClick={() => moveFile(idx, -1)}
                              disabled={idx === 0 || loading}
                              title="Move up"
                              aria-label={`Move ${file.name} up`}
                            >
                              ↑
                            </button>
                            <button
                              type="button"
                              className="pdf-icon-btn"
                              onClick={() => moveFile(idx, 1)}
                              disabled={idx === files.length - 1 || loading}
                              title="Move down"
                              aria-label={`Move ${file.name} down`}
                            >
                              ↓
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          className="pdf-remove-btn"
                          onClick={() => removeFile(idx)}
                          disabled={loading}
                          title="Remove file"
                          aria-label={`Remove ${file.name}`}
                        >
                          ✕
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {/* PDF Splitter Options */}
          {isSplit && files.length === 1 && pdfPageCount && (
            <div className="pdf-options-box">
              <div className="pdf-options-header">
                <label htmlFor="split-ranges-input">
                  Page Ranges (1–{pdfPageCount})
                </label>
                <div className="pdf-preset-btns">
                  <button
                    type="button"
                    className="pdf-chip-btn"
                    onClick={() => applySplitPreset("halves")}
                    disabled={loading}
                  >
                    Split in Half
                  </button>
                  <button
                    type="button"
                    className="pdf-chip-btn"
                    onClick={() => applySplitPreset("every")}
                    disabled={loading}
                  >
                    Every Page
                  </button>
                </div>
              </div>
              <input
                id="split-ranges-input"
                type="text"
                className="pdf-text-input"
                placeholder="e.g. 1-3, 4-5, 7"
                value={splitRanges}
                onChange={(e) => setSplitRanges(e.target.value)}
                disabled={loading}
              />
              <small className="pdf-field-hint">
                Separate each output PDF with a comma. Example: <code>1-3, 4, 5-8</code> creates 3 separate PDFs.
              </small>
            </div>
          )}

          {/* Images to PDF Options */}
          {isImages && files.length > 0 && (
            <div className="pdf-options-box">
              <label htmlFor="image-page-size">Page Size</label>
              <div className="pdf-segmented">
                {[
                  { id: "fit", label: "Fit to Image" },
                  { id: "a4", label: "A4" },
                  { id: "letter", label: "US Letter" },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={imagePageSize === opt.id ? "active" : ""}
                    onClick={() => setImagePageSize(opt.id)}
                    disabled={loading}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* PDF Compressor Options */}
          {isCompress && files.length > 0 && (
            <div className="pdf-options-box">
              <label>Compression Mode</label>
              <div className="pdf-segmented">
                {[
                  { id: "lossless", label: "Lossless (Structure)" },
                  { id: "balanced", label: "Balanced" },
                  { id: "strong", label: "Strong" },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={compressionLevel === opt.id ? "active" : ""}
                    onClick={() => setCompressionLevel(opt.id)}
                    disabled={loading}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <small className="pdf-field-hint">
                {compressionLevel === "lossless"
                  ? "Preserves exact image quality; compresses PDF streams and removes redundant metadata."
                  : compressionLevel === "balanced"
                    ? "Optimizes PDF streams and re-compresses large embedded RGB JPEG images at balanced quality."
                    : "Aggressively re-compresses embedded RGB JPEG images and downscales large photos for maximum savings."}
              </small>
            </div>
          )}

          {/* Primary Action Button */}
          <button
            type="button"
            className="pdf-action"
            onClick={handleRun}
            disabled={loading || files.length === 0}
          >
            {loading ? "Processing..." : meta.actionLabel}
          </button>

          {/* Progress Indicator */}
          {loading && (
            <div className="pdf-progress" role="status" aria-live="polite">
              <div className="pdf-progress-bar">
                <div
                  className="pdf-progress-fill"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div className="pdf-progress-meta">
                <span>{progressText}</span>
                <span>{progress}%</span>
              </div>
            </div>
          )}

          {/* Status Message */}
          {status && (
            <div className={`pdf-alert ${status.type}`} role="alert">
              <span>
                {status.type === "success"
                  ? "✓"
                  : status.type === "error"
                    ? "⚠"
                    : "ℹ"}
              </span>
              <p>{status.text}</p>
            </div>
          )}

          {/* Single File Result (Merger / Images to PDF) */}
          {result?.kind === "single" && (
            <div className="pdf-result-box">
              <div>
                <strong>{result.filename}</strong>
                <span>
                  {result.pageCount} page{result.pageCount === 1 ? "" : "s"} •{" "}
                  {formatFileSize(result.size)}
                </span>
              </div>
              <button
                type="button"
                className="pdf-download-btn"
                onClick={() => triggerDownload(result.bytes, result.filename)}
              >
                ⬇ Download PDF
              </button>
            </div>
          )}

          {/* Compressor Result */}
          {result?.kind === "compress" && (
            <div className="pdf-compress-result">
              <div className="pdf-compress-stats">
                <div>
                  <span>Original</span>
                  <strong>{formatFileSize(result.originalSize)}</strong>
                </div>
                <div>
                  <span>Compressed</span>
                  <strong>{formatFileSize(result.compressedSize)}</strong>
                </div>
                <div>
                  <span>Saved</span>
                  <strong className={result.wasReduced ? "saved" : ""}>
                    {result.wasReduced ? `${result.savedPercent}%` : "0%"}
                  </strong>
                </div>
              </div>
              {result.wasReduced && (
                <button
                  type="button"
                  className="pdf-download-btn"
                  onClick={() => triggerDownload(result.bytes, result.filename)}
                >
                  ⬇ Download Compressed PDF
                </button>
              )}
            </div>
          )}

          {/* Multi-file Result (Splitter) */}
          {result?.kind === "multi" && (
            <div className="pdf-split-results">
              <div className="pdf-split-results-header">
                <strong>Generated PDFs ({result.items.length})</strong>
                {result.items.length > 1 && (
                  <button
                    type="button"
                    className="pdf-download-btn"
                    onClick={handleDownloadAll}
                  >
                    ⬇ Download All
                  </button>
                )}
              </div>
              <ul className="pdf-split-list">
                {result.items.map((item) => (
                  <li key={item.id} className="pdf-split-item">
                    <div>
                      <strong>{item.filename}</strong>
                      <span>
                        {item.label} • {item.pageCount} page
                        {item.pageCount === 1 ? "" : "s"} •{" "}
                        {formatFileSize(item.size)}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="pdf-download-btn secondary"
                      onClick={() => triggerDownload(item.bytes, item.filename)}
                    >
                      ⬇ Download
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <p className="pdf-privacy-note">
          🔒 100% private: all files are processed locally in your browser and never uploaded to any server.
        </p>
      </div>
    </main>
  );
}
