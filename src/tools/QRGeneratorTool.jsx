import { useMemo, useState } from "react";
import { generateQRMatrix } from "../utils/qrEncoder";

export default function QRGeneratorTool({ toolName, onBack }) {
  const isWifi = toolName === "Wi-Fi QR Generator";

  const [text, setText] = useState("https://parthtools.vercel.app/");
  const [ssid, setSsid] = useState("MyOfficeWiFi");
  const [wifiPass, setWifiPass] = useState("SecurePass123");
  const [encryption, setEncryption] = useState("WPA");
  const [fgColor, setFgColor] = useState("#0f172a");
  const [bgColor, setBgColor] = useState("#ffffff");
  const [scale, setScale] = useState(8);

  const payload = isWifi
    ? `WIFI:T:${encryption};S:${ssid};P:${wifiPass};;`
    : text;

  const qrResult = useMemo(() => {
    try {
      return { data: generateQRMatrix(payload), error: null };
    } catch (err) {
      return { data: null, error: err?.message || "Could not generate QR code." };
    }
  }, [payload]);

  const quiet = 4;
  const totalModules = qrResult.data ? qrResult.data.size + quiet * 2 : 0;
  const svgSize = totalModules * scale;

  const downloadSvg = () => {
    if (!qrResult.data) return;
    const { matrix } = qrResult.data;
    const rects = [];
    matrix.forEach((row, r) => {
      row.forEach((dark, c) => {
        if (dark) {
          rects.push(
            `<rect x="${(c + quiet) * scale}" y="${(r + quiet) * scale}" width="${scale}" height="${scale}" fill="${fgColor}"/>`
          );
        }
      });
    });
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${svgSize}" height="${svgSize}" viewBox="0 0 ${svgSize} ${svgSize}"><rect width="100%" height="100%" fill="${bgColor}"/>${rects.join("")}</svg>`;
    const blob = new Blob([svg], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = isWifi ? "wifi-qr-code.svg" : "qr-code.svg";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const downloadPng = () => {
    if (!qrResult.data) return;
    const { matrix } = qrResult.data;
    const canvas = document.createElement("canvas");
    canvas.width = svgSize;
    canvas.height = svgSize;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, svgSize, svgSize);
    ctx.fillStyle = fgColor;
    matrix.forEach((row, r) => {
      row.forEach((dark, c) => {
        if (dark) {
          ctx.fillRect((c + quiet) * scale, (r + quiet) * scale, scale, scale);
        }
      });
    });
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = isWifi ? "wifi-qr-code.png" : "qr-code.png";
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, "image/png");
  };

  return (
    <main className="pdf-tool-page">
      <div className="pdf-tool-container">
        <button className="pdf-back" onClick={onBack} type="button">
          ← Back to Tools
        </button>

        <div className="pdf-tool-header">
          <div className="pdf-tool-badge">📱</div>
          <div>
            <h1>{toolName}</h1>
            <p>PRIVATE LOCAL PROCESSING — YOUR DATA STAYS ON YOUR DEVICE</p>
          </div>
        </div>

        <section className="pdf-tool-card">
          {isWifi ? (
            <div className="pdf-options-box">
              <div className="tool-grid-3">
                <div>
                  <label className="tool-sub-label">Wi-Fi Name (SSID)</label>
                  <input className="pdf-text-input" value={ssid} onChange={(e) => setSsid(e.target.value)} />
                </div>
                <div>
                  <label className="tool-sub-label">Password</label>
                  <input className="pdf-text-input" value={wifiPass} onChange={(e) => setWifiPass(e.target.value)} disabled={encryption === "nopass"} />
                </div>
                <div>
                  <label className="tool-sub-label">Security</label>
                  <select className="pdf-text-input" value={encryption} onChange={(e) => setEncryption(e.target.value)}>
                    <option value="WPA">WPA/WPA2</option>
                    <option value="WEP">WEP</option>
                    <option value="nopass">No Password</option>
                  </select>
                </div>
              </div>
            </div>
          ) : (
            <div className="pdf-options-box">
              <label className="tool-sub-label" htmlFor="qr-input">URL or Text (up to 122 bytes)</label>
              <input
                id="qr-input"
                className="pdf-text-input"
                placeholder="https://example.com"
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
            </div>
          )}

          <div className="tool-grid-3">
            <div>
              <label className="tool-sub-label">Foreground Color</label>
              <input type="color" value={fgColor} onChange={(e) => setFgColor(e.target.value)} style={{ width: "100%", height: 40, borderRadius: 10, border: "1px solid var(--border)" }} />
            </div>
            <div>
              <label className="tool-sub-label">Background Color</label>
              <input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} style={{ width: "100%", height: 40, borderRadius: 10, border: "1px solid var(--border)" }} />
            </div>
            <div>
              <label className="tool-sub-label">Size ({svgSize || 240}px)</label>
              <input type="range" min="4" max="12" value={scale} onChange={(e) => setScale(Number(e.target.value))} className="tool-range" />
            </div>
          </div>

          {qrResult.error && (
            <div className="pdf-alert error" role="alert">
              <span>⚠</span>
              <p>{qrResult.error}</p>
            </div>
          )}

          {qrResult.data && (
            <>
              <div style={{ background: "#fff", padding: 20, borderRadius: 16, textAlign: "center", border: "1px solid var(--border)" }}>
                <svg
                  width={Math.min(260, svgSize)}
                  height={Math.min(260, svgSize)}
                  viewBox={`0 0 ${svgSize} ${svgSize}`}
                  role="img"
                  aria-label="Generated QR Code"
                >
                  <rect width="100%" height="100%" fill={bgColor} />
                  {qrResult.data.matrix.map((row, r) =>
                    row.map((dark, c) =>
                      dark ? (
                        <rect
                          key={`${r}-${c}`}
                          x={(c + quiet) * scale}
                          y={(r + quiet) * scale}
                          width={scale}
                          height={scale}
                          fill={fgColor}
                        />
                      ) : null
                    )
                  )}
                </svg>
                <p className="pdf-field-hint" style={{ marginTop: 8 }}>
                  QR Version {qrResult.data.version} ({qrResult.data.size}×{qrResult.data.size} modules) • ECC Level M
                </p>
              </div>

              <div className="tool-btn-wrap">
                <button type="button" className="pdf-download-btn" onClick={downloadPng}>
                  ⬇ Download PNG
                </button>
                <button type="button" className="pdf-download-btn secondary" onClick={downloadSvg}>
                  ⬇ Download SVG
                </button>
              </div>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
