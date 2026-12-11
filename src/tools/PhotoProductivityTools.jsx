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

export default function PhotoProductivityTools({ toolName, onBack }) {
  const fileInputRef = useRef(null);

  // Photo tools
  const [file, setFile] = useState(null);
  const [passportBg, setPassportBg] = useState("#ffffff");
  const [passportSheet, setPassportSheet] = useState(true);
  const [sigW, setSigW] = useState(200);
  const [sigH, setSigH] = useState(80);
  const [photoOut, setPhotoOut] = useState(null);
  const [status, setStatus] = useState(null);

  // Notepad
  const [notes, setNotes] = useState(() => {
    try {
      return localStorage.getItem("parth_tools_notepad") || "";
    } catch {
      return "";
    }
  });
  useEffect(() => {
    if (toolName === "Online Notepad") {
      try {
        localStorage.setItem("parth_tools_notepad", notes);
      } catch {
        // ignore
      }
    }
  }, [notes, toolName]);

  // Stopwatch & Timer & Pomodoro
  const [swRunning, setSwRunning] = useState(false);
  const [swMs, setSwMs] = useState(0);
  const [laps, setLaps] = useState([]);

  const [timerMins, setTimerMins] = useState(toolName === "Pomodoro Timer" ? 25 : 5);
  const [timerSecLeft, setTimerSecLeft] = useState(toolName === "Pomodoro Timer" ? 25 * 60 : 5 * 60);
  const [timerRunning, setTimerRunning] = useState(false);

  useEffect(() => {
    if (!swRunning) return;
    const id = setInterval(() => setSwMs((m) => m + 100), 100);
    return () => clearInterval(id);
  }, [swRunning]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => {
      setTimerSecLeft((s) => {
        if (s <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  // Time Calculator
  const [t1, setT1] = useState("09:30");
  const [t2, setT2] = useState("17:45");

  // Calendar Generator
  const [calYear, setCalYear] = useState(2026);
  const [calMonth, setCalMonth] = useState(11); // 0-indexed (11 = Dec)

  // Random Number Generator
  const [rngMin, setRngMin] = useState(1);
  const [rngMax, setRngMax] = useState(100);
  const [rngCount, setRngCount] = useState(5);
  const [rngUnique, setRngUnique] = useState(true);
  const [rngResults, setRngResults] = useState([]);

  const timeDiff = useMemo(() => {
    const [h1, m1] = t1.split(":").map(Number);
    const [h2, m2] = t2.split(":").map(Number);
    if ([h1, m1, h2, m2].some(Number.isNaN)) return "";
    let mins = h2 * 60 + m2 - (h1 * 60 + m1);
    if (mins < 0) mins += 24 * 60;
    return `${Math.floor(mins / 60)} hours ${mins % 60} minutes (${mins} mins)`;
  }, [t1, t2]);

  const calendarGrid = useMemo(() => {
    const firstDay = new Date(calYear, calMonth, 1).getDay();
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const cells = Array(firstDay).fill(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    return cells;
  }, [calYear, calMonth]);

  const outUrl = useMemo(() => (photoOut?.blob ? URL.createObjectURL(photoOut.blob) : ""), [photoOut]);
  useEffect(() => () => outUrl && URL.revokeObjectURL(outUrl), [outUrl]);

  const generatePassportOrSig = async () => {
    if (!file) return;
    setStatus(null);
    try {
      const bitmap = await createImageBitmap(file);
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");

      if (toolName === "Passport Photo Maker") {
        // 35mm x 45mm at ~300dpi = 413 x 531 px
        const pw = 413;
        const ph = 531;
        const srcRatio = bitmap.width / bitmap.height;
        const targetRatio = pw / ph;
        let sx = 0, sy = 0, sw = bitmap.width, sh = bitmap.height;
        if (srcRatio > targetRatio) {
          sw = bitmap.height * targetRatio;
          sx = (bitmap.width - sw) / 2;
        } else {
          sh = bitmap.width / targetRatio;
          sy = (bitmap.height - sh) / 2;
        }

        if (passportSheet) {
          // 6-up printable sheet (1800 x 1200)
          canvas.width = 1400;
          canvas.height = 1140;
          ctx.fillStyle = "#f1f5f9";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          for (let row = 0; row < 2; row++) {
            for (let col = 0; col < 3; col++) {
              const x = 40 + col * (pw + 40);
              const y = 30 + row * (ph + 30);
              ctx.fillStyle = passportBg;
              ctx.fillRect(x, y, pw, ph);
              ctx.drawImage(bitmap, sx, sy, sw, sh, x, y, pw, ph);
              ctx.strokeStyle = "#cbd5e1";
              ctx.strokeRect(x, y, pw, ph);
            }
          }
        } else {
          canvas.width = pw;
          canvas.height = ph;
          ctx.fillStyle = passportBg;
          ctx.fillRect(0, 0, pw, ph);
          ctx.drawImage(bitmap, sx, sy, sw, sh, 0, 0, pw, ph);
        }
      } else {
        // Signature Resizer
        canvas.width = Math.max(40, Number(sigW) || 200);
        canvas.height = Math.max(20, Number(sigH) || 80);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      }

      bitmap.close();
      const blob = await new Promise((r) => canvas.toBlob(r, "image/jpeg", 0.9));
      const fname = toolName === "Passport Photo Maker" ? "passport-photo.jpg" : `signature-${canvas.width}x${canvas.height}.jpg`;
      setPhotoOut({ blob, filename: fname, width: canvas.width, height: canvas.height });
      setStatus({ type: "success", text: `Generated ${canvas.width} × ${canvas.height} px (${formatFileSize(blob.size)})!` });
    } catch {
      setStatus({ type: "error", text: "Could not process this photo." });
    }
  };

  const generateRandomNumbers = () => {
    const min = Math.ceil(Number(rngMin));
    const max = Math.floor(Number(rngMax));
    const count = Math.min(100, Math.max(1, Number(rngCount)));
    if (min > max) return;
    if (rngUnique && max - min + 1 < count) {
      setStatus({ type: "error", text: "Range is smaller than requested unique count." });
      return;
    }
    setStatus(null);
    const out = [];
    const seen = new Set();
    while (out.length < count) {
      const val = Math.floor(Math.random() * (max - min + 1)) + min;
      if (rngUnique) {
        if (!seen.has(val)) {
          seen.add(val);
          out.push(val);
        }
      } else {
        out.push(val);
      }
    }
    setRngResults(out);
  };

  const fmtSw = (ms) => {
    const totalSec = Math.floor(ms / 1000);
    const m = String(Math.floor(totalSec / 60)).padStart(2, "0");
    const s = String(totalSec % 60).padStart(2, "0");
    const tenths = Math.floor((ms % 1000) / 100);
    return `${m}:${s}.${tenths}`;
  };

  const fmtTimer = (sec) =>
    `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;

  return (
    <main className="pdf-tool-page">
      <div className="pdf-tool-container">
        <button className="pdf-back" onClick={onBack} type="button">
          ← Back to Tools
        </button>

        <div className="pdf-tool-header">
          <div className="pdf-tool-badge">⚡</div>
          <div>
            <h1>{toolName}</h1>
            <p>PRIVATE LOCAL PROCESSING — RUNS DIRECTLY IN YOUR BROWSER</p>
          </div>
        </div>

        <section className="pdf-tool-card">
          {(toolName === "Passport Photo Maker" || toolName === "Signature Resizer") && (
            <>
              <div className="pdf-dropzone" onClick={() => fileInputRef.current?.click()} role="button" tabIndex={0}>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(e) => {
                    setFile(e.target.files?.[0] || null);
                    setPhotoOut(null);
                    setStatus(null);
                    e.target.value = "";
                  }}
                />
                <div className="pdf-dropzone-icon">📸</div>
                <strong>{file ? file.name : "Upload photo or signature image"}</strong>
                <span>Processed locally via Canvas</span>
              </div>

              {toolName === "Passport Photo Maker" ? (
                <div className="tool-grid-2">
                  <div>
                    <label className="tool-sub-label">Background Fill</label>
                    <select className="pdf-text-input" value={passportBg} onChange={(e) => setPassportBg(e.target.value)}>
                      <option value="#ffffff">Pure White</option>
                      <option value="#e0f2fe">Light Blue</option>
                    </select>
                  </div>
                  <div style={{ display: "flex", alignItems: "flex-end", paddingBottom: 10 }}>
                    <label className="tool-checkbox">
                      <input type="checkbox" checked={passportSheet} onChange={(e) => setPassportSheet(e.target.checked)} />
                      Generate 6-Photo Printable Sheet
                    </label>
                  </div>
                </div>
              ) : (
                <div className="tool-grid-2">
                  <div><label className="tool-sub-label">Width (px)</label><input type="number" className="pdf-text-input" value={sigW} onChange={(e) => setSigW(e.target.value)} /></div>
                  <div><label className="tool-sub-label">Height (px)</label><input type="number" className="pdf-text-input" value={sigH} onChange={(e) => setSigH(e.target.value)} /></div>
                </div>
              )}

              <button type="button" className="pdf-action" onClick={generatePassportOrSig} disabled={!file}>
                Generate {toolName === "Passport Photo Maker" ? "Passport Photo" : "Resized Signature"}
              </button>

              {status && (
                <div className={`pdf-alert ${status.type}`} role="alert">
                  <span>{status.type === "success" ? "✓" : "⚠"}</span>
                  <p>{status.text}</p>
                </div>
              )}

              {photoOut && (
                <div className="pdf-result-box">
                  <div className="pdf-file-info">
                    {outUrl && <img src={outUrl} alt="Preview" className="pdf-file-thumb" />}
                    <div className="pdf-file-meta">
                      <strong>{photoOut.filename}</strong>
                      <span>{photoOut.width} × {photoOut.height} px • {formatFileSize(photoOut.blob.size)}</span>
                    </div>
                  </div>
                  <button type="button" className="pdf-download-btn" onClick={() => triggerDownload(photoOut.blob, photoOut.filename)}>
                    ⬇ Download JPG
                  </button>
                </div>
              )}
            </>
          )}

          {toolName === "Online Notepad" && (
            <>
              <textarea
                className="tool-textarea"
                rows={11}
                placeholder="Write notes here... Saved automatically in your browser."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
              <div className="tool-action-row">
                <button
                  type="button"
                  className="pdf-download-btn"
                  onClick={() => triggerDownload(new Blob([notes], { type: "text/plain" }), "parth-notes.txt")}
                  disabled={!notes}
                >
                  ⬇ Download .TXT
                </button>
                <button type="button" className="pdf-back tool-secondary-btn" onClick={() => setNotes("")}>
                  Clear Notes
                </button>
              </div>
            </>
          )}

          {toolName === "Stopwatch" && (
            <>
              <div style={{ textAlign: "center", fontSize: 48, fontWeight: 900, fontFamily: "monospace", padding: 16 }}>
                {fmtSw(swMs)}
              </div>
              <div className="tool-btn-wrap" style={{ justifyContent: "center" }}>
                <button type="button" className="pdf-action" style={{ width: "auto" }} onClick={() => setSwRunning((r) => !r)}>
                  {swRunning ? "Pause" : "Start"}
                </button>
                <button type="button" className="pdf-chip-btn" onClick={() => setLaps((l) => [fmtSw(swMs), ...l])}>Lap</button>
                <button type="button" className="pdf-chip-btn" onClick={() => { setSwRunning(false); setSwMs(0); setLaps([]); }}>Reset</button>
              </div>
              {laps.length > 0 && (
                <ul className="pdf-file-list">
                  {laps.map((l, i) => <li className="pdf-file-item" key={i}><span>Lap {laps.length - i}</span><strong>{l}</strong></li>)}
                </ul>
              )}
            </>
          )}

          {(toolName === "Timer" || toolName === "Pomodoro Timer") && (
            <>
              <div style={{ textAlign: "center", fontSize: 52, fontWeight: 900, fontFamily: "monospace", padding: 16 }}>
                {fmtTimer(timerSecLeft)}
              </div>
              {toolName === "Pomodoro Timer" ? (
                <div className="pdf-preset-btns" style={{ justifyContent: "center" }}>
                  <button type="button" className="pdf-chip-btn" onClick={() => { setTimerRunning(false); setTimerSecLeft(25 * 60); }}>Focus (25m)</button>
                  <button type="button" className="pdf-chip-btn" onClick={() => { setTimerRunning(false); setTimerSecLeft(5 * 60); }}>Short Break (5m)</button>
                  <button type="button" className="pdf-chip-btn" onClick={() => { setTimerRunning(false); setTimerSecLeft(15 * 60); }}>Long Break (15m)</button>
                </div>
              ) : (
                <div className="tool-grid-2">
                  <div>
                    <label className="tool-sub-label">Minutes</label>
                    <input type="number" min="1" className="pdf-text-input" value={timerMins} onChange={(e) => { const m = Math.max(1, Number(e.target.value)); setTimerMins(m); setTimerSecLeft(m * 60); }} />
                  </div>
                </div>
              )}
              <div className="tool-btn-wrap" style={{ justifyContent: "center" }}>
                <button type="button" className="pdf-action" style={{ width: "auto" }} onClick={() => setTimerRunning((r) => !r)}>
                  {timerRunning ? "Pause" : "Start Timer"}
                </button>
                <button type="button" className="pdf-chip-btn" onClick={() => { setTimerRunning(false); setTimerSecLeft((toolName === "Pomodoro Timer" ? 25 : timerMins) * 60); }}>
                  Reset
                </button>
              </div>
            </>
          )}

          {toolName === "Time Calculator" && (
            <>
              <div className="tool-grid-2">
                <div><label className="tool-sub-label">Start Time</label><input type="time" className="pdf-text-input" value={t1} onChange={(e) => setT1(e.target.value)} /></div>
                <div><label className="tool-sub-label">End Time</label><input type="time" className="pdf-text-input" value={t2} onChange={(e) => setT2(e.target.value)} /></div>
              </div>
              <div className="pdf-result-box">
                <div><span>Duration</span><strong>{timeDiff}</strong></div>
              </div>
            </>
          )}

          {toolName === "Calendar Generator" && (
            <>
              <div className="tool-grid-2">
                <div>
                  <label className="tool-sub-label">Month</label>
                  <select className="pdf-text-input" value={calMonth} onChange={(e) => setCalMonth(Number(e.target.value))}>
                    {["January","February","March","April","May","June","July","August","September","October","November","December"].map((m, i) => (
                      <option key={m} value={i}>{m}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="tool-sub-label">Year</label>
                  <input type="number" className="pdf-text-input" value={calYear} onChange={(e) => setCalYear(Number(e.target.value))} />
                </div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 6, textAlign: "center" }}>
                {["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map((d) => <strong key={d} style={{ fontSize: 12, color: "var(--primary)" }}>{d}</strong>)}
                {calendarGrid.map((d, i) => (
                  <div key={i} style={{ padding: 10, borderRadius: 8, background: d ? "var(--bg)" : "transparent", border: d ? "1px solid var(--border)" : "none", fontSize: 13, fontWeight: 600 }}>
                    {d || ""}
                  </div>
                ))}
              </div>
            </>
          )}

          {toolName === "Random Number Generator" && (
            <>
              <div className="tool-grid-3">
                <div><label className="tool-sub-label">Min</label><input type="number" className="pdf-text-input" value={rngMin} onChange={(e) => setRngMin(e.target.value)} /></div>
                <div><label className="tool-sub-label">Max</label><input type="number" className="pdf-text-input" value={rngMax} onChange={(e) => setRngMax(e.target.value)} /></div>
                <div><label className="tool-sub-label">Count</label><input type="number" min="1" max="100" className="pdf-text-input" value={rngCount} onChange={(e) => setRngCount(e.target.value)} /></div>
              </div>
              <label className="tool-checkbox"><input type="checkbox" checked={rngUnique} onChange={(e) => setRngUnique(e.target.checked)} /> Unique numbers only</label>
              <button type="button" className="pdf-action" onClick={generateRandomNumbers}>Generate Numbers</button>
              {status && <div className="pdf-alert error"><span>⚠</span><p>{status.text}</p></div>}
              {rngResults.length > 0 && (
                <div className="pdf-result-box">
                  <strong className="tool-mono">{rngResults.join(", ")}</strong>
                  <button type="button" className="pdf-chip-btn" onClick={() => navigator.clipboard.writeText(rngResults.join(", "))}>Copy</button>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </main>
  );
}
