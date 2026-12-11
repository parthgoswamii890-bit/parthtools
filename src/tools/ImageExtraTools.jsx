import { useEffect, useMemo, useRef, useState } from "react";
import { formatFileSize } from "./pdfHelpers";

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function ImageExtraTools({ toolName, onBack }) {
  const fileInputRef = useRef(null);
  const pickerCanvasRef = useRef(null);

  const [file, setFile] = useState(null);
  const [dims, setDims] = useState({ width: 0, height: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [status, setStatus] = useState(null);
  const [output, setOutput] = useState(null);

  // Rotator & Flipper
  const [rotDeg, setRotDeg] = useState(90);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);

  // Cropper
  const [crop, setCrop] = useState({ x: 0, y: 0, w: 100, h: 100 });

  // Format Converter
  const [targetFormat, setTargetFormat] = useState("image/webp");

  // Watermark
  const [wmText, setWmText] = useState("PARTH TOOLS");
  const [wmOpacity, setWmOpacity] = useState(0.45);
  const [wmSize, setWmSize] = useState(36);

  // Color Picker
  const [pickedColor, setPickedColor] = useState(null);

  const previewUrl = useMemo(() => (file ? URL.createObjectURL(file) : ""), [file]);
  useEffect(() => () => previewUrl && URL.revokeObjectURL(previewUrl), [previewUrl]);

  const handleFileSelect = async (incoming) => {
    const selected = Array.from(incoming || [])[0];
    if (!selected || !selected.type.startsWith("image/")) {
      setStatus({ type: "error", text: "Please select a valid image file." });
      return;
    }
    setFile(selected);
    setOutput(null);
    setStatus(null);
    setPickedColor(null);

    try {
      const bitmap = await createImageBitmap(selected);
      setDims({ width: bitmap.width, height: bitmap.height });
      setCrop({ x: 0, y: 0, w: bitmap.width, h: bitmap.height });

      if (toolName === "Image Color Picker" && pickerCanvasRef.current) {
        const c = pickerCanvasRef.current;
        c.width = bitmap.width;
        c.height = bitmap.height;
        const ctx = c.getContext("2d");
        ctx.drawImage(bitmap, 0, 0);
      }
      bitmap.close();
    } catch {
      setStatus({ type: "error", text: "Could not decode this image." });
    }
  };

  useEffect(() => {
    if (toolName !== "Image Color Picker" || !file || !pickerCanvasRef.current) return;
    let cancelled = false;
    createImageBitmap(file).then((bitmap) => {
      if (cancelled || !pickerCanvasRef.current) {
        bitmap.close();
        return;
      }
      const c = pickerCanvasRef.current;
      c.width = bitmap.width;
      c.height = bitmap.height;
      c.getContext("2d").drawImage(bitmap, 0, 0);
      bitmap.close();
    });
    return () => {
      cancelled = true;
    };
  }, [file, toolName]);

  const handleCanvasClick = (e) => {
    const c = pickerCanvasRef.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const x = Math.min(c.width - 1, Math.max(0, Math.floor(((e.clientX - rect.left) / rect.width) * c.width)));
    const y = Math.min(c.height - 1, Math.max(0, Math.floor(((e.clientY - rect.top) / rect.height) * c.height)));
    const [r, g, b] = c.getContext("2d").getImageData(x, y, 1, 1).data;
    const hex = "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("").toUpperCase();
    setPickedColor({ hex, rgb: `rgb(${r}, ${g}, ${b})`, x, y });
  };

  const applyCropPreset = (ratioW, ratioH) => {
    if (!dims.width || !dims.height) return;
    let w = dims.width;
    let h = Math.round((w * ratioH) / ratioW);
    if (h > dims.height) {
      h = dims.height;
      w = Math.round((h * ratioW) / ratioH);
    }
    setCrop({
      x: Math.floor((dims.width - w) / 2),
      y: Math.floor((dims.height - h) / 2),
      w,
      h,
    });
  };

  const handleRun = async () => {
    if (!file) return;
    setStatus(null);
    setOutput(null);

    try {
      const bitmap = await createImageBitmap(file);
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      const base = file.name.replace(/\.[^.]+$/, "") || "image";
      let mime = "image/png";
      let ext = "png";

      if (toolName === "Image Rotator & Flipper") {
        const swap = rotDeg === 90 || rotDeg === 270;
        canvas.width = swap ? bitmap.height : bitmap.width;
        canvas.height = swap ? bitmap.width : bitmap.height;
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.rotate((rotDeg * Math.PI) / 180);
        ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
        ctx.drawImage(bitmap, -bitmap.width / 2, -bitmap.height / 2);
      } else if (toolName === "Image Cropper") {
        const cw = Math.max(1, Math.min(dims.width - crop.x, Number(crop.w)));
        const ch = Math.max(1, Math.min(dims.height - crop.y, Number(crop.h)));
        canvas.width = cw;
        canvas.height = ch;
        ctx.drawImage(bitmap, crop.x, crop.y, cw, ch, 0, 0, cw, ch);
      } else if (toolName === "Image Format Converter") {
        canvas.width = bitmap.width;
        canvas.height = bitmap.height;
        if (targetFormat === "image/jpeg") {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        ctx.drawImage(bitmap, 0, 0);
        mime = targetFormat;
        ext = targetFormat === "image/jpeg" ? "jpg" : targetFormat === "image/webp" ? "webp" : "png";
      } else if (toolName === "Image Watermark") {
        canvas.width = bitmap.width;
        canvas.height = bitmap.height;
        ctx.drawImage(bitmap, 0, 0);
        ctx.save();
        ctx.globalAlpha = wmOpacity;
        ctx.font = `bold ${wmSize}px Inter, Arial, sans-serif`;
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = "#00000080";
        ctx.lineWidth = 3;
        const textW = ctx.measureText(wmText).width;
        const tx = Math.max(20, canvas.width - textW - 28);
        const ty = Math.max(wmSize + 10, canvas.height - 28);
        ctx.strokeText(wmText, tx, ty);
        ctx.fillText(wmText, tx, ty);
        ctx.restore();
      }

      bitmap.close();
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, mime, 0.92));
      if (!blob) throw new Error("Could not generate output image.");

      const filename = `${base}-processed.${ext}`;
      setOutput({ blob, filename, width: canvas.width, height: canvas.height });
      setStatus({ type: "success", text: `${toolName} completed (${canvas.width} × ${canvas.height} px)!` });
    } catch (err) {
      setStatus({ type: "error", text: err?.message || "Processing failed." });
    }
  };

  const needsActionButton =
    toolName !== "Image Color Picker" && toolName !== "Image Info & Metadata";

  return (
    <main className="pdf-tool-page">
      <div className="pdf-tool-container">
        <button className="pdf-back" onClick={onBack} type="button">
          ← Back to Tools
        </button>

        <div className="pdf-tool-header">
          <div className="pdf-tool-badge">🖼️</div>
          <div>
            <h1>{toolName}</h1>
            <p>PRIVATE LOCAL PROCESSING — YOUR FILE STAYS ON YOUR DEVICE</p>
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
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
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
                {previewUrl && <img src={previewUrl} alt={file.name} className="pdf-file-thumb" />}
                <div className="pdf-file-meta">
                  <strong>{file.name}</strong>
                  <span>{formatFileSize(file.size)} • {dims.width} × {dims.height} px</span>
                </div>
              </div>
              <button type="button" className="pdf-remove-btn" onClick={() => { setFile(null); setOutput(null); setStatus(null); }}>✕</button>
            </div>
          )}

          {toolName === "Image Rotator & Flipper" && file && (
            <div className="pdf-options-box">
              <label>Rotation & Flip</label>
              <div className="pdf-segmented">
                {[0, 90, 180, 270].map((d) => (
                  <button key={d} type="button" className={rotDeg === d ? "active" : ""} onClick={() => setRotDeg(d)}>
                    {d}°
                  </button>
                ))}
              </div>
              <div className="tool-btn-wrap">
                <label className="tool-checkbox">
                  <input type="checkbox" checked={flipH} onChange={(e) => setFlipH(e.target.checked)} /> Flip Horizontal
                </label>
                <label className="tool-checkbox">
                  <input type="checkbox" checked={flipV} onChange={(e) => setFlipV(e.target.checked)} /> Flip Vertical
                </label>
              </div>
            </div>
          )}

          {toolName === "Image Cropper" && file && (
            <div className="pdf-options-box">
              <div className="pdf-options-header">
                <label>Crop Area (px)</label>
                <div className="pdf-preset-btns">
                  <button type="button" className="pdf-chip-btn" onClick={() => applyCropPreset(1, 1)}>1:1 Square</button>
                  <button type="button" className="pdf-chip-btn" onClick={() => applyCropPreset(16, 9)}>16:9</button>
                  <button type="button" className="pdf-chip-btn" onClick={() => applyCropPreset(4, 3)}>4:3</button>
                </div>
              </div>
              <div className="tool-grid-2">
                <div><label className="tool-sub-label">X</label><input type="number" className="pdf-text-input" value={crop.x} onChange={(e) => setCrop({ ...crop, x: Number(e.target.value) })} /></div>
                <div><label className="tool-sub-label">Y</label><input type="number" className="pdf-text-input" value={crop.y} onChange={(e) => setCrop({ ...crop, y: Number(e.target.value) })} /></div>
                <div><label className="tool-sub-label">Width</label><input type="number" className="pdf-text-input" value={crop.w} onChange={(e) => setCrop({ ...crop, w: Number(e.target.value) })} /></div>
                <div><label className="tool-sub-label">Height</label><input type="number" className="pdf-text-input" value={crop.h} onChange={(e) => setCrop({ ...crop, h: Number(e.target.value) })} /></div>
              </div>
            </div>
          )}

          {toolName === "Image Format Converter" && file && (
            <div className="pdf-options-box">
              <label>Output Format</label>
              <div className="pdf-segmented">
                {[
                  { id: "image/png", label: "PNG" },
                  { id: "image/jpeg", label: "JPG" },
                  { id: "image/webp", label: "WebP" },
                ].map((f) => (
                  <button key={f.id} type="button" className={targetFormat === f.id ? "active" : ""} onClick={() => setTargetFormat(f.id)}>
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {toolName === "Image Watermark" && file && (
            <div className="pdf-options-box">
              <label className="tool-sub-label">Watermark Text</label>
              <input className="pdf-text-input" value={wmText} onChange={(e) => setWmText(e.target.value)} />
              <div className="tool-grid-2">
                <div>
                  <label className="tool-sub-label">Font Size ({wmSize}px)</label>
                  <input type="range" min="14" max="96" value={wmSize} onChange={(e) => setWmSize(Number(e.target.value))} className="tool-range" />
                </div>
                <div>
                  <label className="tool-sub-label">Opacity ({Math.round(wmOpacity * 100)}%)</label>
                  <input type="range" min="0.1" max="1" step="0.05" value={wmOpacity} onChange={(e) => setWmOpacity(Number(e.target.value))} className="tool-range" />
                </div>
              </div>
            </div>
          )}

          {toolName === "Image Color Picker" && file && (
            <div className="pdf-options-box">
              <label>Click anywhere on the image to pick a color</label>
              <canvas
                ref={pickerCanvasRef}
                onClick={handleCanvasClick}
                style={{ width: "100%", maxHeight: "360px", objectFit: "contain", cursor: "crosshair", borderRadius: "10px" }}
              />
              {pickedColor && (
                <div className="pdf-result-box">
                  <div style={{ flexDirection: "row", alignItems: "center", gap: "12px" }}>
                    <span style={{ width: 36, height: 36, borderRadius: 8, background: pickedColor.hex, border: "1px solid var(--border)", display: "inline-block" }} />
                    <div>
                      <strong>{pickedColor.hex}</strong>
                      <span>{pickedColor.rgb} • Pixel ({pickedColor.x}, {pickedColor.y})</span>
                    </div>
                  </div>
                  <button type="button" className="pdf-chip-btn" onClick={() => navigator.clipboard.writeText(pickedColor.hex)}>
                    Copy HEX
                  </button>
                </div>
              )}
            </div>
          )}

          {toolName === "Image Info & Metadata" && file && (
            <div className="tool-stats-grid">
              <div><strong>{dims.width} × {dims.height}</strong><span>Resolution (px)</span></div>
              <div><strong>{formatFileSize(file.size)}</strong><span>File Size</span></div>
              <div><strong>{file.type || "Unknown"}</strong><span>MIME Type</span></div>
            </div>
          )}

          {needsActionButton && (
            <button type="button" className="pdf-action" onClick={handleRun} disabled={!file}>
              Run {toolName}
            </button>
          )}

          {status && (
            <div className={`pdf-alert ${status.type}`} role="alert">
              <span>{status.type === "success" ? "✓" : "⚠"}</span>
              <p>{status.text}</p>
            </div>
          )}

          {output && (
            <div className="pdf-result-box">
              <div>
                <strong>{output.filename}</strong>
                <span>{output.width} × {output.height} px • {formatFileSize(output.blob.size)}</span>
              </div>
              <button type="button" className="pdf-download-btn" onClick={() => triggerDownload(output.blob, output.filename)}>
                ⬇ Download Image
              </button>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
