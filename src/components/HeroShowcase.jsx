import { useEffect, useState } from "react";
import { Icon } from "./Icons";

const DEMO_SLIDES = [
  {
    id: "pdf",
    badge: "PDF Merger",
    color: "#fb7185",
    color2: "#f97316",
    title: "Merging 3 PDF Documents Locally",
    files: ["Q4-Financials.pdf", "Executive-Summary.pdf", "Appendix.pdf"],
    resultLabel: "merged-report.pdf",
    metric: "14 Pages • 0 KB Uploaded",
    progress: 100,
  },
  {
    id: "image",
    badge: "Image Compressor",
    color: "#06b6d4",
    color2: "#3b82f6",
    title: "Optimizing High-Res Assets",
    files: ["hero-banner.png (4.2 MB)", "→ hero-banner.webp (680 KB)"],
    resultLabel: "83.8% Smaller • Instant",
    metric: "Canvas Local Engine",
    progress: 84,
  },
  {
    id: "security",
    badge: "SHA-256 & Password",
    color: "#8b5cf6",
    color2: "#ec4899",
    title: "Web Crypto Local Verification",
    files: ["9f86d081884c7d659a2feaa0c55ad015..."],
    resultLabel: "Verified Offline",
    metric: "Zero Network Requests",
    progress: 100,
  },
];

export default function HeroShowcase({ onOpenDemoTool }) {
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % DEMO_SLIDES.length);
    }, 3600);
    return () => clearInterval(timer);
  }, []);

  const current = DEMO_SLIDES[activeIdx];

  return (
    <div className="hero-showcase" aria-label="Live interactive tool preview">
      {/* Colorful 3D Isometric Tech Illustration */}
      <svg
        className="hero-3d-art"
        viewBox="0 0 120 120"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="cubeTop" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#818cf8" />
          </linearGradient>
          <linearGradient id="cubeLeft" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8b5cf6" />
            <stop offset="100%" stopColor="#ec4899" />
          </linearGradient>
          <linearGradient id="cubeRight" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fb7185" />
            <stop offset="100%" stopColor="#f97316" />
          </linearGradient>
        </defs>
        <polygon points="60,12 104,36 60,60 16,36" fill="url(#cubeTop)" />
        <polygon points="16,36 60,60 60,106 16,82" fill="url(#cubeLeft)" />
        <polygon points="104,36 60,60 60,106 104,82" fill="url(#cubeRight)" />
      </svg>

      {/* Floating 3D-style Glass Badges */}
      <div className="float-badge fb-1">
        <span className="fb-icon" style={{ background: "linear-gradient(135deg,#fb7185,#f97316)" }}>
          <Icon name="PDF & Documents" size={16} />
        </span>
        <span>PDF Engine</span>
      </div>

      <div className="float-badge fb-2">
        <span className="fb-icon" style={{ background: "linear-gradient(135deg,#06b6d4,#3b82f6)" }}>
          <Icon name="Image & Photo" size={16} />
        </span>
        <span>Canvas 4K</span>
      </div>

      <div className="float-badge fb-3">
        <span className="fb-icon" style={{ background: "linear-gradient(135deg,#8b5cf6,#ec4899)" }}>
          <Icon name="shield" size={16} />
        </span>
        <span>Zero-Upload</span>
      </div>

      {/* Main Live Preview Window */}
      <div
        className="showcase-card"
        style={{
          "--sc-accent": current.color,
          "--sc-accent-2": current.color2,
        }}
      >
        <div className="showcase-topbar">
          <div className="showcase-dots">
            <span />
            <span />
            <span />
          </div>
          <span className="showcase-pill">
            <span className="pulse-dot" /> LIVE BROWSER ENGINE
          </span>
        </div>

        <div className="showcase-tabs">
          {DEMO_SLIDES.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              className={idx === activeIdx ? "active" : ""}
              onClick={() => setActiveIdx(idx)}
            >
              {s.badge}
            </button>
          ))}
        </div>

        <div className="showcase-body" key={current.id}>
          <div className="showcase-title-row">
            <strong>{current.title}</strong>
            <span className="showcase-tag">100% Local</span>
          </div>

          <div className="showcase-files">
            {current.files.map((f) => (
              <div key={f} className="showcase-file-chip">
                <Icon name="zap" size={14} />
                <span>{f}</span>
              </div>
            ))}
          </div>

          <div className="showcase-progress-track">
            <div
              className="showcase-progress-fill"
              style={{ width: `${current.progress}%` }}
            />
          </div>

          <div className="showcase-footer">
            <div>
              <strong>{current.resultLabel}</strong>
              <span>{current.metric}</span>
            </div>
            <button
              type="button"
              className="showcase-try-btn"
              onClick={() =>
                onOpenDemoTool(
                  current.id === "pdf"
                    ? "PDF Merger"
                    : current.id === "image"
                      ? "Image Compressor"
                      : "Password Generator"
                )
              }
            >
              Try Live →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
