import { useEffect, useMemo, useRef, useState } from "react";
import { formatFileSize } from "./pdfHelpers";

export default function MediaTools({ toolName, onBack }) {
  const fileInputRef = useRef(null);
  const videoRef = useRef(null);
  const [file, setFile] = useState(null);
  const [mediaMeta, setMediaMeta] = useState(null);
  const [frameUrl, setFrameUrl] = useState("");
  const [status, setStatus] = useState(null);

  const mediaUrl = useMemo(() => (file ? URL.createObjectURL(file) : ""), [file]);
  useEffect(() => () => mediaUrl && URL.revokeObjectURL(mediaUrl), [mediaUrl]);
  useEffect(() => () => frameUrl && URL.revokeObjectURL(frameUrl), [frameUrl]);

  const isVideo = file?.type.startsWith("video/") || toolName === "Video Frame Grabber";

  const handleFile = (incoming) => {
    const selected = Array.from(incoming || [])[0];
    if (!selected) return;
    if (!selected.type.startsWith("video/") && !selected.type.startsWith("audio/")) {
      setStatus({ type: "error", text: "Please select a valid video or audio file." });
      return;
    }
    setFile(selected);
    setMediaMeta(null);
    setFrameUrl("");
    setStatus(null);
  };

  const captureFrame = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d").drawImage(video, 0, 0);
    canvas.toBlob((blob) => {
      if (!blob) return;
      if (frameUrl) URL.revokeObjectURL(frameUrl);
      setFrameUrl(URL.createObjectURL(blob));
      setStatus({ type: "success", text: `Captured ${canvas.width} × ${canvas.height} px PNG frame!` });
    }, "image/png");
  };

  return (
    <main className="pdf-tool-page">
      <div className="pdf-tool-container">
        <button className="pdf-back" onClick={onBack} type="button">
          ← Back to Tools
        </button>

        <div className="pdf-tool-header">
          <div className="pdf-tool-badge">{toolName === "Video Frame Grabber" ? "🎞️" : "🎧"}</div>
          <div>
            <h1>{toolName}</h1>
            <p>PRIVATE LOCAL PROCESSING — YOUR FILE STAYS ON YOUR DEVICE</p>
          </div>
        </div>

        <section className="pdf-tool-card">
          <div className="pdf-dropzone" onClick={() => fileInputRef.current?.click()} role="button" tabIndex={0}>
            <input
              ref={fileInputRef}
              type="file"
              accept={toolName === "Video Frame Grabber" ? "video/*" : "video/*,audio/*"}
              hidden
              onChange={(e) => {
                handleFile(e.target.files);
                e.target.value = "";
              }}
            />
            <div className="pdf-dropzone-icon">🎬</div>
            <strong>Drop a {toolName === "Video Frame Grabber" ? "video" : "video or audio"} file here</strong>
            <span>Processed locally in your browser</span>
          </div>

          {file && mediaUrl && (
            <>
              {isVideo ? (
                <video
                  ref={videoRef}
                  src={mediaUrl}
                  controls
                  style={{ width: "100%", maxHeight: "340px", borderRadius: "12px", background: "#000" }}
                  onLoadedMetadata={(e) => {
                    const v = e.currentTarget;
                    setMediaMeta({
                      duration: `${v.duration.toFixed(2)}s`,
                      resolution: `${v.videoWidth} × ${v.videoHeight}`,
                      size: formatFileSize(file.size),
                    });
                  }}
                />
              ) : (
                <audio
                  src={mediaUrl}
                  controls
                  style={{ width: "100%" }}
                  onLoadedMetadata={(e) => {
                    const a = e.currentTarget;
                    setMediaMeta({
                      duration: `${a.duration.toFixed(2)}s`,
                      resolution: "Audio Only",
                      size: formatFileSize(file.size),
                    });
                  }}
                />
              )}
            </>
          )}

          {mediaMeta && (
            <div className="tool-stats-grid">
              <div><strong>{mediaMeta.duration}</strong><span>Duration</span></div>
              <div><strong>{mediaMeta.resolution}</strong><span>Resolution</span></div>
              <div><strong>{mediaMeta.size}</strong><span>File Size</span></div>
            </div>
          )}

          {toolName === "Video Frame Grabber" && file && (
            <button type="button" className="pdf-action" onClick={captureFrame}>
              Capture Current Frame as PNG
            </button>
          )}

          {status && (
            <div className={`pdf-alert ${status.type}`} role="alert">
              <span>{status.type === "success" ? "✓" : "⚠"}</span>
              <p>{status.text}</p>
            </div>
          )}

          {frameUrl && (
            <div className="pdf-result-box">
              <div className="pdf-file-info">
                <img src={frameUrl} alt="Captured frame" className="pdf-file-thumb" />
                <div className="pdf-file-meta">
                  <strong>video-frame.png</strong>
                  <span>High-resolution PNG capture</span>
                </div>
              </div>
              <a href={frameUrl} download="video-frame.png" className="pdf-download-btn" style={{ textDecoration: "none" }}>
                ⬇ Download PNG
              </a>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
