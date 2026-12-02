import { useEffect, useMemo, useRef, useState } from "react";
import { formatFileSize } from "./pdfHelpers";

const IMAGE_TOOL_META = {
  "Image Compressor": {
    icon: "🖼️",
    subtitle: "Compress JPG, PNG, and WebP images locally in your browser.",
    accept: "image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp",
    actionLabel: "Compress Image",
  },
  "JPG to PNG": {
    icon: "🌄",
    subtitle: "Convert JPG/JPEG images into lossless PNG format.",
    accept: "image/jpeg,.jpg,.jpeg",
    actionLabel: "Convert to PNG",
  },
  "Image Resizer": {
    icon: "📐",
    subtitle: "Resize images to exact pixel dimensions with optional aspect ratio lock.",
    accept: "image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp",
    actionLabel: "Resize Image",
  },
};

function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function ImageTools({ toolName, onBack }) {
  const meta = IMAGE_TOOL_META[toolName] || IMAGE_TOOL_META["Image Compressor"];
  const fileInputRef = useRef(null);

  const [file, setFile] = useState(null);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(null);
  const [output, setOutput] = useState(null);

  // Compressor options
  const [quality, setQuality] = useState(75);
  const [compressFormat, setCompressFormat] = useState("image/jpeg");

  // Resizer options
  const [targetW, setTargetW] = useState("");
  const [targetH, setTargetH] = useState("");
  const [lockAspect, setLockAspect] = useState(true);

  const isCompress = toolName === "Image Compressor";
  const isJpgToPng = toolName === "JPG to PNG";
  const isResizer = toolName === "Image Resizer";

  const previewUrl = useMemo(() => {
    if (!file) return "";
    return URL.createObjectURL(file);
  }, [file]);

  const outputPreviewUrl = useMemo(() => {
    if (!output?.blob) return "";
    return URL.createObjectURL(output.blob);
  }, [output]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  useEffect(() => {
    return () => {
      if (outputPreviewUrl) URL.revokeObjectURL(outputPreviewUrl);
    };
  }, [outputPreviewUrl]);

  const handleFileSelect = async (incoming) => {
    const selected = Array.from(incoming || [])[0];
    if (!selected) return;

    if (!selected.type.startsWith("image/")) {
      setStatus({ type: "error", text: "Please select a valid image file." });
      return;
    }

    if (
      isJpgToPng &&
      selected.type !== "image/jpeg" &&
      !/\.jpe?g$/i.test(selected.name)
    ) {
      setStatus({ type: "error", text: "Please select a JPG or JPEG image." });
      return;
    }

    setOutput(null);
    setStatus(null);
    setFile(selected);

    try {
      const bitmap = await createImageBitmap(selected);
      setDimensions({ width: bitmap.width, height: bitmap.height });
      setTargetW(String(bitmap.width));
      setTargetH(String(bitmap.height));
      bitmap.close();
    } catch {
      setStatus({ type: "error", text: "Could not read this image file." });
    }
  };

  const handleWidthChange = (val) => {
    setTargetW(val);
    const num = Number(val);
    if (lockAspect && dimensions.width > 0 && num > 0) {
      setTargetH(String(Math.max(1, Math.round((num / dimensions.width) * dimensions.height))));
    }
  };

  const handleHeightChange = (val) => {
    setTargetH(val);
    const num = Number(val);
    if (lockAspect && dimensions.height > 0 && num > 0) {
      setTargetW(String(Math.max(1, Math.round((num / dimensions.height) * dimensions.width))));
    }
  };

  const applyScalePreset = (factor) => {
    if (!dimensions.width || !dimensions.height) return;
    setTargetW(String(Math.max(1, Math.round(dimensions.width * factor))));
    setTargetH(String(Math.max(1, Math.round(dimensions.height * factor))));
  };

  const handleRun = async () => {
    if (!file) return;
    setLoading(true);
    setStatus(null);
    setOutput(null);

    try {
      const bitmap = await createImageBitmap(file);
      const outW = isResizer ? Math.max(1, Number(targetW) || bitmap.width) : bitmap.width;
      const outH = isResizer ? Math.max(1, Number(targetH) || bitmap.height) : bitmap.height;

      const canvas = document.createElement("canvas");
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas is not supported in this browser.");

      if (isCompress && compressFormat === "image/jpeg") {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, outW, outH);
      }

      ctx.drawImage(bitmap, 0, 0, outW, outH);
      bitmap.close();

      let mimeType = file.type || "image/png";
      let q = 0.92;
      let ext = "png";
      const baseName = file.name.replace(/\.[^.]+$/, "") || "image";

      if (isCompress) {
        mimeType = compressFormat;
        q = quality / 100;
        ext = compressFormat === "image/webp" ? "webp" : "jpg";
      } else if (isJpgToPng) {
        mimeType = "image/png";
        q = undefined;
        ext = "png";
      } else if (isResizer) {
        mimeType = file.type === "image/jpeg" ? "image/jpeg" : file.type === "image/webp" ? "image/webp" : "image/png";
        ext = mimeType === "image/jpeg" ? "jpg" : mimeType === "image/webp" ? "webp" : "png";
      }

      const blob = await new Promise((resolve) => canvas.toBlob(resolve, mimeType, q));
      if (!blob) throw new Error("Failed to process image.");

      const suffix = isCompress ? "compressed" : isJpgToPng ? "converted" : `${outW}x${outH}`;
      const filename = `${baseName}-${suffix}.${ext}`;

      const savedBytes = file.size - blob.size;
      const savedPct = file.size > 0 ? Math.round((savedBytes / file.size) * 1000) / 10 : 0;

      setOutput({
        blob,
        filename,
        size: blob.size,
        width: outW,
        height: outH,
        savedPct,
      });

      if (isCompress) {
        setStatus({
          type: blob.size < file.size ? "success" : "info",
          text:
            blob.size < file.size
              ? `Compressed from ${formatFileSize(file.size)} to ${formatFileSize(blob.size)} (${savedPct}% smaller).`
              : `Output size (${formatFileSize(blob.size)}) is not smaller than original (${formatFileSize(file.size)}). Try lowering quality.`,
        });
      } else {
        setStatus({
          type: "success",
          text: `${toolName} completed (${outW} × ${outH} px, ${formatFileSize(blob.size)}).`,
        });
      }
    } catch (err) {
      setStatus({ type: "error", text: err?.message || "Image processing failed." });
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
              handleFileSelect(e.dataTransfer.files);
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
              hidden
              onChange={(e) => {
                handleFileSelect(e.target.files);
                e.target.value = "";
              }}
            />
            <div className="pdf-dropzone-icon">🖼️</div>
            <strong>Drop an image here, or click to browse</strong>
            <span>Processed locally in your browser</span>
          </div>

          {file && (
            <div className="pdf-file-item">
              <div className="pdf-file-info">
                {previewUrl && (
                  <img src={previewUrl} alt={file.name} className="pdf-file-thumb" />
                )}
                <div className="pdf-file-meta">
                  <strong title={file.name}>{file.name}</strong>
                  <span>
                    {formatFileSize(file.size)}
                    {dimensions.width ? ` • ${dimensions.width} × ${dimensions.height} px` : ""}
                  </span>
                </div>
              </div>
              <button
                type="button"
                className="pdf-remove-btn"
                onClick={() => {
                  setFile(null);
                  setOutput(null);
                  setStatus(null);
                }}
                aria-label="Remove image"
              >
                ✕
              </button>
            </div>
          )}

          {isCompress && file && (
            <div className="pdf-options-box">
              <div className="pdf-options-header">
                <label htmlFor="img-quality">Quality: {quality}%</label>
                <div className="pdf-preset-btns">
                  {[
                    { id: "image/jpeg", label: "JPG" },
                    { id: "image/webp", label: "WebP" },
                  ].map((fmt) => (
                    <button
                      key={fmt.id}
                      type="button"
                      className={`pdf-chip-btn ${compressFormat === fmt.id ? "active-chip" : ""}`}
                      onClick={() => setCompressFormat(fmt.id)}
                    >
                      {fmt.label}
                    </button>
                  ))}
                </div>
              </div>
              <input
                id="img-quality"
                type="range"
                min="10"
                max="100"
                value={quality}
                onChange={(e) => setQuality(Number(e.target.value))}
                className="tool-range"
              />
            </div>
          )}

          {isResizer && file && (
            <div className="pdf-options-box">
              <div className="pdf-options-header">
                <label>New Dimensions (px)</label>
                <div className="pdf-preset-btns">
                  {[0.25, 0.5, 0.75, 1].map((factor) => (
                    <button
                      key={factor}
                      type="button"
                      className="pdf-chip-btn"
                      onClick={() => applyScalePreset(factor)}
                    >
                      {Math.round(factor * 100)}%
                    </button>
                  ))}
                </div>
              </div>
              <div className="tool-grid-2">
                <div>
                  <label className="tool-sub-label" htmlFor="resize-w">Width (px)</label>
                  <input
                    id="resize-w"
                    type="number"
                    min="1"
                    className="pdf-text-input"
                    value={targetW}
                    onChange={(e) => handleWidthChange(e.target.value)}
                  />
                </div>
                <div>
                  <label className="tool-sub-label" htmlFor="resize-h">Height (px)</label>
                  <input
                    id="resize-h"
                    type="number"
                    min="1"
                    className="pdf-text-input"
                    value={targetH}
                    onChange={(e) => handleHeightChange(e.target.value)}
                  />
                </div>
              </div>
              <label className="tool-checkbox">
                <input
                  type="checkbox"
                  checked={lockAspect}
                  onChange={(e) => setLockAspect(e.target.checked)}
                />
                Lock aspect ratio
              </label>
            </div>
          )}

          <button
            type="button"
            className="pdf-action"
            onClick={handleRun}
            disabled={loading || !file}
          >
            {loading ? "Processing..." : meta.actionLabel}
          </button>

          {status && (
            <div className={`pdf-alert ${status.type}`} role="alert">
              <span>{status.type === "success" ? "✓" : status.type === "error" ? "⚠" : "ℹ"}</span>
              <p>{status.text}</p>
            </div>
          )}

          {output && (
            <div className="pdf-result-box">
              <div className="pdf-file-info">
                {outputPreviewUrl && (
                  <img src={outputPreviewUrl} alt={output.filename} className="pdf-file-thumb" />
                )}
                <div className="pdf-file-meta">
                  <strong>{output.filename}</strong>
                  <span>
                    {output.width} × {output.height} px • {formatFileSize(output.size)}
                  </span>
                </div>
              </div>
              <button
                type="button"
                className="pdf-download-btn"
                onClick={() => triggerBlobDownload(output.blob, output.filename)}
              >
                ⬇ Download Image
              </button>
            </div>
          )}
        </section>

        <p className="pdf-privacy-note">
          🔒 100% private: images are processed locally in your browser and never uploaded.
        </p>
      </div>
    </main>
  );
}
