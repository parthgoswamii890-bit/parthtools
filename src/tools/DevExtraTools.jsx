import { useMemo, useState } from "react";

function parseSimpleCsv(text) {
  return text
    .trim()
    .split(/\r?\n/)
    .map((line) => line.split(",").map((c) => c.trim().replace(/^"|"$/g, "")));
}

function hexToRgb(hex) {
  const clean = hex.replace("#", "").trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return { r, g, b };
}

function rgbToHsl(r, g, b) {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      default:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }
  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

function formatSqlQuery(sql) {
  const keywords = [
    "SELECT",
    "FROM",
    "WHERE",
    "INNER JOIN",
    "LEFT JOIN",
    "RIGHT JOIN",
    "JOIN",
    "ON",
    "GROUP BY",
    "ORDER BY",
    "HAVING",
    "LIMIT",
    "INSERT INTO",
    "VALUES",
    "UPDATE",
    "SET",
    "DELETE FROM",
    "AND",
    "OR",
  ];
  let out = sql.replace(/\s+/g, " ").trim();
  for (const kw of keywords) {
    const re = new RegExp(`\\b${kw}\\b`, "gi");
    out = out.replace(re, `\n${kw}`);
  }
  return out.trim();
}

function escapeHtml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function renderSimpleMarkdown(md) {
  return escapeHtml(md)
    .replace(/^### (.+)$/gm, "<h3>$1</h3>")
    .replace(/^## (.+)$/gm, "<h2>$1</h2>")
    .replace(/^# (.+)$/gm, "<h1>$1</h1>")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/^\- (.+)$/gm, "<li>$1</li>")
    .replace(/\n\n/g, "<br/><br/>");
}

export default function DevExtraTools({ toolName, onBack }) {
  const [input, setInput] = useState(
    toolName === "JSON to CSV"
      ? '[{"name":"Parth","role":"Developer"},{"name":"Asha","role":"Designer"}]'
      : toolName === "CSV to JSON"
        ? "name,role\nParth,Developer\nAsha,Designer"
        : toolName === "SQL Formatter"
          ? "select id, name, email from users where active = 1 order by created_at desc limit 20;"
          : toolName === "Markdown Previewer"
            ? "# PARTH TOOLS\n\n**Privacy-first** browser utilities.\n\n- Zero uploads\n- Fast local processing"
            : ""
  );
  const [output, setOutput] = useState("");
  const [status, setStatus] = useState(null);

  // UUID
  const [uuidCount, setUuidCount] = useState(5);

  // Regex
  const [regexPattern, setRegexPattern] = useState("\\b[A-Za-z]+\\b");
  const [regexFlags, setRegexFlags] = useState("g");
  const [regexText, setRegexText] = useState("PARTH TOOLS runs 100% locally in 2026.");

  // Color Converter
  const [hexColor, setHexColor] = useState("#5146E5");

  // Timestamp
  const [unixInput, setUnixInput] = useState(() => String(Math.floor(Date.now() / 1000)));

  const regexMatches = useMemo(() => {
    if (toolName !== "Regex Tester" || !regexPattern) return [];
    try {
      const re = new RegExp(regexPattern, regexFlags.includes("g") ? regexFlags : regexFlags + "g");
      return Array.from(regexText.matchAll(re)).map((m) => m[0]);
    } catch {
      return null;
    }
  }, [toolName, regexPattern, regexFlags, regexText]);

  const colorData = useMemo(() => {
    const rgb = hexToRgb(hexColor);
    if (!rgb) return null;
    const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
    return {
      rgb: `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`,
      hsl: `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`,
    };
  }, [hexColor]);

  const timestampData = useMemo(() => {
    const n = Number(unixInput.trim());
    if (!Number.isFinite(n) || unixInput.trim() === "") return null;
    const ms = Math.abs(n) < 1e12 ? n * 1000 : n;
    const d = new Date(ms);
    if (Number.isNaN(d.getTime())) return null;
    return {
      iso: d.toISOString(),
      local: d.toLocaleString(),
      utc: d.toUTCString(),
    };
  }, [unixInput]);

  const runTool = (mode) => {
    setStatus(null);
    try {
      if (toolName === "JSON to CSV") {
        const arr = JSON.parse(input);
        if (!Array.isArray(arr) || arr.length === 0) throw new Error("Provide a non-empty JSON array of objects.");
        const keys = Array.from(new Set(arr.flatMap((o) => Object.keys(o || {}))));
        const lines = [
          keys.join(","),
          ...arr.map((o) => keys.map((k) => `"${String(o?.[k] ?? "").replace(/"/g, '""')}"`).join(",")),
        ];
        setOutput(lines.join("\n"));
        setStatus({ type: "success", text: `Converted ${arr.length} JSON record(s) to CSV!` });
      } else if (toolName === "CSV to JSON") {
        const rows = parseSimpleCsv(input);
        if (rows.length < 2) throw new Error("Provide a CSV header row and at least one data row.");
        const headers = rows[0];
        const json = rows.slice(1).map((r) => {
          const obj = {};
          headers.forEach((h, i) => {
            obj[h || `col_${i + 1}`] = r[i] ?? "";
          });
          return obj;
        });
        setOutput(JSON.stringify(json, null, 2));
        setStatus({ type: "success", text: `Converted ${json.length} row(s) to JSON!` });
      } else if (toolName === "URL Encoder / Decoder") {
        setOutput(mode === "encode" ? encodeURIComponent(input) : decodeURIComponent(input));
        setStatus({ type: "success", text: mode === "encode" ? "URL encoded!" : "URL decoded!" });
      } else if (toolName === "UUID Generator") {
        const list = Array.from({ length: Math.min(50, Math.max(1, Number(uuidCount))) }, () =>
          crypto.randomUUID()
        );
        setOutput(list.join("\n"));
        setStatus({ type: "success", text: `Generated ${list.length} cryptographically random v4 UUID(s).` });
      } else if (toolName === "JWT Decoder") {
        const parts = input.trim().split(".");
        if (parts.length < 2) throw new Error("Invalid JWT format. Expected header.payload.signature");
        const decodePart = (p) => {
          const b64 = p.replace(/-/g, "+").replace(/_/g, "/");
          return JSON.parse(atob(b64));
        };
        const header = decodePart(parts[0]);
        const payload = decodePart(parts[1]);
        setOutput(JSON.stringify({ header, payload }, null, 2));
        setStatus({ type: "success", text: "JWT decoded locally (signature not verified)." });
      } else if (toolName === "SQL Formatter") {
        setOutput(formatSqlQuery(input));
        setStatus({ type: "success", text: "SQL query formatted!" });
      }
    } catch (err) {
      setStatus({ type: "error", text: err?.message || "Conversion failed." });
    }
  };

  return (
    <main className="pdf-tool-page">
      <div className="pdf-tool-container">
        <button className="pdf-back" onClick={onBack} type="button">
          ← Back to Tools
        </button>

        <div className="pdf-tool-header">
          <div className="pdf-tool-badge">💻</div>
          <div>
            <h1>{toolName}</h1>
            <p>100% local developer utility — zero external requests</p>
          </div>
        </div>

        <section className="pdf-tool-card">
          {toolName === "UUID Generator" && (
            <div className="pdf-options-box">
              <label htmlFor="uuid-count">Number of UUIDs (1–50)</label>
              <input id="uuid-count" type="number" min="1" max="50" className="pdf-text-input" value={uuidCount} onChange={(e) => setUuidCount(e.target.value)} />
              <button type="button" className="pdf-action" onClick={() => runTool()}>Generate UUIDs</button>
            </div>
          )}

          {toolName === "Regex Tester" && (
            <div className="pdf-options-box">
              <div className="tool-grid-2">
                <div>
                  <label className="tool-sub-label">Pattern</label>
                  <input className="pdf-text-input tool-mono" value={regexPattern} onChange={(e) => setRegexPattern(e.target.value)} />
                </div>
                <div>
                  <label className="tool-sub-label">Flags</label>
                  <input className="pdf-text-input tool-mono" value={regexFlags} onChange={(e) => setRegexFlags(e.target.value)} />
                </div>
              </div>
              <label className="tool-sub-label">Test String</label>
              <textarea className="tool-textarea tool-mono" rows={4} value={regexText} onChange={(e) => setRegexText(e.target.value)} />
              {regexMatches === null ? (
                <div className="pdf-alert error"><span>⚠</span><p>Invalid regular expression.</p></div>
              ) : (
                <div className="pdf-alert success">
                  <span>✓</span>
                  <p>Found {regexMatches.length} match(es): {regexMatches.join(", ") || "none"}</p>
                </div>
              )}
            </div>
          )}

          {toolName === "Color Converter" && (
            <div className="pdf-options-box">
              <div className="tool-grid-2">
                <div>
                  <label className="tool-sub-label">HEX Color</label>
                  <input className="pdf-text-input tool-mono" value={hexColor} onChange={(e) => setHexColor(e.target.value)} />
                </div>
                <div>
                  <label className="tool-sub-label">Color Picker</label>
                  <input type="color" value={hexToRgb(hexColor) ? hexColor : "#5146E5"} onChange={(e) => setHexColor(e.target.value.toUpperCase())} style={{ width: "100%", height: 42, borderRadius: 10, border: "1px solid var(--border)", cursor: "pointer" }} />
                </div>
              </div>
              {colorData && (
                <div className="tool-stats-grid">
                  <div><strong>{hexColor.toUpperCase()}</strong><span>HEX</span></div>
                  <div><strong>{colorData.rgb}</strong><span>RGB</span></div>
                  <div><strong>{colorData.hsl}</strong><span>HSL</span></div>
                </div>
              )}
            </div>
          )}

          {toolName === "Timestamp Converter" && (
            <div className="pdf-options-box">
              <label className="tool-sub-label">Unix Timestamp (seconds or ms)</label>
              <input className="pdf-text-input tool-mono" value={unixInput} onChange={(e) => setUnixInput(e.target.value)} />
              {timestampData && (
                <div className="tool-stats-grid">
                  <div><strong style={{ fontSize: 13 }}>{timestampData.iso}</strong><span>ISO 8601</span></div>
                  <div><strong style={{ fontSize: 13 }}>{timestampData.local}</strong><span>Local Time</span></div>
                  <div><strong style={{ fontSize: 13 }}>{timestampData.utc}</strong><span>UTC</span></div>
                </div>
              )}
            </div>
          )}

          {toolName === "Markdown Previewer" && (
            <div className="tool-grid-2">
              <textarea className="tool-textarea tool-mono" rows={10} value={input} onChange={(e) => setInput(e.target.value)} />
              <div
                className="pdf-options-box"
                style={{ minHeight: 220, overflowY: "auto" }}
                dangerouslySetInnerHTML={{ __html: renderSimpleMarkdown(input) }}
              />
            </div>
          )}

          {["JSON to CSV", "CSV to JSON", "URL Encoder / Decoder", "JWT Decoder", "SQL Formatter"].includes(toolName) && (
            <>
              <textarea className="tool-textarea tool-mono" rows={6} value={input} onChange={(e) => setInput(e.target.value)} placeholder="Paste input here..." />
              <div className="tool-btn-wrap">
                {toolName === "URL Encoder / Decoder" ? (
                  <>
                    <button type="button" className="pdf-action" onClick={() => runTool("encode")}>Encode URL</button>
                    <button type="button" className="pdf-action" onClick={() => runTool("decode")}>Decode URL</button>
                  </>
                ) : (
                  <button type="button" className="pdf-action" onClick={() => runTool()}>Run {toolName}</button>
                )}
              </div>
            </>
          )}

          {status && (
            <div className={`pdf-alert ${status.type}`} role="alert">
              <span>{status.type === "success" ? "✓" : "⚠"}</span>
              <p>{status.text}</p>
            </div>
          )}

          {output && (
            <div className="pdf-options-box">
              <div className="pdf-options-header">
                <label>Output</label>
                <button type="button" className="pdf-chip-btn" onClick={() => navigator.clipboard.writeText(output)}>Copy Output</button>
              </div>
              <textarea className="tool-textarea tool-mono" rows={7} readOnly value={output} />
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
