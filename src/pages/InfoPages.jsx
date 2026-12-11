import { useState } from "react";

export default function InfoPages({ page, onBack }) {
  const [cleared, setCleared] = useState(false);

  const handleClearLocalData = () => {
    try {
      localStorage.clear();
      sessionStorage.clear();
      setCleared(true);
      setTimeout(() => setCleared(false), 2500);
    } catch {
      setCleared(false);
    }
  };

  return (
    <main className="pdf-tool-page">
      <div className="pdf-tool-container">
        <button className="pdf-back" onClick={onBack} type="button">
          ← Back to Tools
        </button>

        {page === "security" && (
          <section className="pdf-tool-card">
            <div className="pdf-tool-header" style={{ marginBottom: 4 }}>
              <div className="pdf-tool-badge">🛡️</div>
              <div>
                <h1>Privacy &amp; Security Center</h1>
                <p>Zero-Upload Architecture &amp; Local Browser Processing</p>
              </div>
            </div>

            <div className="pdf-alert success">
              <span>✓</span>
              <p>
                <strong>PRIVATE LOCAL PROCESSING:</strong> All active file-processing tools in PARTH TOOLS execute 100% locally inside your browser using WebAssembly, Canvas, Web Crypto, and `pdf-lib`. Your files are never uploaded to any server.
              </p>
            </div>

            <div className="pdf-options-box">
              <label>How Your Data Is Handled</label>
              <p className="pdf-field-hint">
                • <strong>Local Browser Processing:</strong> PDF, Image, Excel/CSV, Media, Text, Calculator, SEO, and Security tools run directly on your device.<br />
                • <strong>Private Local Search:</strong> Tool search filters the local registry in memory — no search queries are sent to external servers.<br />
                • <strong>Zero Tracking:</strong> No third-party advertising trackers, behavioral analytics, or session replay scripts.<br />
                • <strong>Memory Cleanup:</strong> Temporary Blob/Object URLs are revoked automatically after downloads or tool resets.
              </p>
            </div>

            <div className="pdf-options-box">
              <label>Security Controls &amp; Headers</label>
              <p className="pdf-field-hint">
                Deployed with `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and strict `Permissions-Policy`. Security reports: <a href="mailto:parthtechaws@gmail.com" style={{ color: "var(--primary)" }}>parthtechaws@gmail.com</a>.
              </p>
            </div>

            <div className="pdf-result-box">
              <div>
                <strong>Local Browser Storage</strong>
                <span>Clear any temporary local preferences stored in your browser.</span>
              </div>
              <button type="button" className="pdf-download-btn" onClick={handleClearLocalData}>
                {cleared ? "✓ Cleared!" : "Clear Temporary Data"}
              </button>
            </div>
          </section>
        )}

        {page === "about" && (
          <section className="pdf-tool-card">
            <h1>About PARTH TOOLS</h1>
            <p className="pdf-field-hint" style={{ fontSize: 15 }}>
              <strong>PARTH TOOLS</strong> — <em>One Platform. Endless Possibilities.</em>
            </p>
            <p className="pdf-field-hint" style={{ fontSize: 14 }}>
              PARTH TOOLS is a privacy-first, zero-upload online utilities platform built with React and Vite. Our mission is to make everyday PDF, image, spreadsheet, developer, SEO, and productivity tasks fast, accessible, and completely private.
            </p>
          </section>
        )}

        {page === "contact" && (
          <section className="pdf-tool-card">
            <h1>Contact Us</h1>
            <p className="pdf-field-hint" style={{ fontSize: 14 }}>
              Have feedback, feature requests, or a security report? Reach out directly:
            </p>
            <div className="pdf-options-box">
              <p className="pdf-field-hint" style={{ fontSize: 14 }}>
                📧 Email: <a href="mailto:parthtechaws@gmail.com" style={{ color: "var(--primary)" }}>parthtechaws@gmail.com</a><br />
                🌐 Website: <a href="https://parth-tools.vercel.app" target="_blank" rel="noreferrer" style={{ color: "var(--primary)" }}>https://parth-tools.vercel.app</a><br />
                💻 GitHub: <a href="https://github.com/parthgoswamii890-bit/PARTH-TOOLS" target="_blank" rel="noreferrer" style={{ color: "var(--primary)" }}>parthgoswamii890-bit/PARTH-TOOLS</a>
              </p>
            </div>
          </section>
        )}

        {page === "privacy" && (
          <section className="pdf-tool-card">
            <h1>Privacy Policy</h1>
            <p className="pdf-field-hint" style={{ fontSize: 14 }}>
              PARTH TOOLS is designed around a Zero-Upload Architecture. Files you open in our browser-based tools remain on your device and are never transmitted to PARTH TOOLS servers or third parties. We do not sell user data, run behavioral ad trackers, or log private document contents.
            </p>
          </section>
        )}

        {page === "terms" && (
          <section className="pdf-tool-card">
            <h1>Terms &amp; Conditions</h1>
            <p className="pdf-field-hint" style={{ fontSize: 14 }}>
              PARTH TOOLS provides free browser-based utilities on an "as-is" basis without warranties. You are solely responsible for the files you process and must ensure you have legal authorization for any documents you edit, merge, split, or watermark.
            </p>
          </section>
        )}
      </div>
    </main>
  );
}
