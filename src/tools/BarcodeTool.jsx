import { useMemo, useState } from "react";

// Standard Code 39 character table (9 bars/spaces: 1=wide, 0=narrow)
const CODE39 = {
  "0": "000110100", "1": "100100001", "2": "001100001", "3": "101100000",
  "4": "000110001", "5": "100110000", "6": "001110000", "7": "000100101",
  "8": "100100100", "9": "001100100", A: "100001001", B: "001001001",
  C: "101001000", D: "000011001", E: "100011000", F: "001011000",
  G: "000001101", H: "100001100", I: "001001100", J: "000011100",
  K: "100000011", L: "001000011", M: "101000010", N: "000010011",
  O: "100010010", P: "001010010", Q: "000000111", R: "100000110",
  S: "001000110", T: "000010110", U: "110000001", V: "011000001",
  W: "111000000", X: "010010001", Y: "110010000", Z: "011010000",
  "-": "010000101", ".": "110000100", " ": "011000100", $: "010101000",
  "/": "010100010", "+": "010001010", "%": "000101010", "*": "010010100",
};

export default function BarcodeTool({ onBack }) {
  const [text, setText] = useState("PARTH-2026");

  const sanitized = text.toUpperCase().replace(/[^0-9A-Z\-. $/+%]/g, "");

  const bars = useMemo(() => {
    const full = `*${sanitized}*`;
    const rects = [];
    let x = 16;
    const narrow = 2;
    const wide = 5;

    for (const ch of full) {
      const pattern = CODE39[ch];
      if (!pattern) continue;
      for (let i = 0; i < pattern.length; i++) {
        const w = pattern[i] === "1" ? wide : narrow;
        if (i % 2 === 0) {
          rects.push({ x, w });
        }
        x += w;
      }
      x += narrow; // inter-character gap
    }
    return { rects, totalWidth: x + 16 };
  }, [sanitized]);

  const downloadSvg = () => {
    const rectSvg = bars.rects
      .map((r) => `<rect x="${r.x}" y="14" width="${r.w}" height="74" fill="#111827"/>`)
      .join("");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${bars.totalWidth}" height="112" viewBox="0 0 ${bars.totalWidth} 112"><rect width="100%" height="100%" fill="#ffffff"/>${rectSvg}<text x="${bars.totalWidth / 2}" y="104" text-anchor="middle" font-family="monospace" font-size="14" fill="#111827">${sanitized}</text></svg>`;
    const blob = new Blob([svg], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `barcode-${sanitized || "code39"}.svg`;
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
          <div className="pdf-tool-badge">📶</div>
          <div>
            <h1>Barcode Generator (Code 39)</h1>
            <p>Generate scannable Code 39 barcodes locally and export as SVG.</p>
          </div>
        </div>

        <section className="pdf-tool-card">
          <div className="pdf-options-box">
            <label className="tool-sub-label" htmlFor="barcode-val">
              Barcode Value (A-Z, 0-9, -, ., space)
            </label>
            <input
              id="barcode-val"
              className="pdf-text-input tool-mono"
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </div>

          <div style={{ background: "#fff", padding: 18, borderRadius: 14, textAlign: "center", overflowX: "auto" }}>
            <svg width={bars.totalWidth} height={112} viewBox={`0 0 ${bars.totalWidth} 112`}>
              <rect width="100%" height="100%" fill="#ffffff" />
              {bars.rects.map((r, i) => (
                <rect key={i} x={r.x} y={14} width={r.w} height={74} fill="#111827" />
              ))}
              <text x={bars.totalWidth / 2} y={104} textAnchor="middle" fontFamily="monospace" fontSize="14" fill="#111827">
                {sanitized}
              </text>
            </svg>
          </div>

          <button type="button" className="pdf-download-btn" onClick={downloadSvg} disabled={!sanitized}>
            ⬇ Download Barcode SVG
          </button>
        </section>
      </div>
    </main>
  );
}
