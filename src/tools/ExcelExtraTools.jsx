import { useRef, useState } from "react";
import { formatFileSize } from "./pdfHelpers";

function parseCSV(text) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\r" && next === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
      i++;
    } else if (ch === "\n" || ch === "\r") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

function rowsToCSV(rows) {
  return rows
    .map((r) =>
      r
        .map((cell) => {
          const str = String(cell ?? "");
          return /[",\r\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
        })
        .join(",")
    )
    .join("\r\n");
}

function downloadCsv(rows, filename) {
  const blob = new Blob([rowsToCSV(rows)], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function ExcelExtraTools({ toolName, onBack }) {
  const fileInputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [rows, setRows] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCols, setSelectedCols] = useState([]);
  const [status, setStatus] = useState(null);
  const [resultRows, setResultRows] = useState(null);

  const handleFile = async (incoming) => {
    const selected = Array.from(incoming || [])[0];
    if (!selected) return;
    setFile(selected);
    setResultRows(null);
    setStatus(null);

    try {
      const text = await selected.text();
      const parsed = parseCSV(text);
      if (parsed.length === 0) throw new Error("Empty CSV file.");
      setRows(parsed);
      setSelectedCols(parsed[0].map((_, idx) => idx));
      setStatus({ type: "success", text: `Loaded ${parsed.length} rows (${parsed[0]?.length || 0} columns).` });
    } catch (err) {
      setRows([]);
      setStatus({ type: "error", text: err?.message || "Could not parse CSV file." });
    }
  };

  const runTool = () => {
    if (rows.length === 0) return;
    if (toolName === "CSV Duplicate Remover") {
      const seen = new Set();
      const unique = rows.filter((r) => {
        const key = JSON.stringify(r);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
      setResultRows(unique);
      setStatus({
        type: "success",
        text: `Removed ${rows.length - unique.length} duplicate row(s). Remaining: ${unique.length} rows.`,
      });
    } else if (toolName === "CSV Blank Row Remover") {
      const cleaned = rows.filter((r) => r.some((cell) => String(cell).trim() !== ""));
      setResultRows(cleaned);
      setStatus({
        type: "success",
        text: `Removed ${rows.length - cleaned.length} blank row(s). Remaining: ${cleaned.length} rows.`,
      });
    } else if (toolName === "CSV Column Extractor") {
      if (selectedCols.length === 0) {
        setStatus({ type: "error", text: "Please select at least one column." });
        return;
      }
      const extracted = rows.map((r) => selectedCols.map((idx) => r[idx] ?? ""));
      setResultRows(extracted);
      setStatus({
        type: "success",
        text: `Extracted ${selectedCols.length} column(s) across ${extracted.length} rows.`,
      });
    }
  };

  const displayRows = (resultRows || rows).filter((r, idx) => {
    if (idx === 0 || !searchQuery.trim()) return true;
    return r.some((cell) => String(cell).toLowerCase().includes(searchQuery.toLowerCase()));
  });

  const baseName = file?.name.replace(/\.csv$/i, "") || "data";

  return (
    <main className="pdf-tool-page">
      <div className="pdf-tool-container">
        <button className="pdf-back" onClick={onBack} type="button">
          ← Back to Tools
        </button>

        <div className="pdf-tool-header">
          <div className="pdf-tool-badge">📊</div>
          <div>
            <h1>{toolName}</h1>
            <p>PRIVATE LOCAL PROCESSING — YOUR FILE STAYS ON YOUR DEVICE</p>
          </div>
        </div>

        <section className="pdf-tool-card">
          <div
            className="pdf-dropzone"
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              hidden
              onChange={(e) => {
                handleFile(e.target.files);
                e.target.value = "";
              }}
            />
            <div className="pdf-dropzone-icon">📋</div>
            <strong>Drop a CSV file here, or click to browse</strong>
            <span>Processed locally in your browser</span>
          </div>

          {file && (
            <div className="pdf-file-item">
              <div className="pdf-file-info">
                <span className="pdf-file-icon">📄</span>
                <div className="pdf-file-meta">
                  <strong>{file.name}</strong>
                  <span>{formatFileSize(file.size)} • {rows.length} rows</span>
                </div>
              </div>
              <button type="button" className="pdf-remove-btn" onClick={() => { setFile(null); setRows([]); setResultRows(null); setStatus(null); }}>✕</button>
            </div>
          )}

          {toolName === "CSV & Excel Viewer" && rows.length > 0 && (
            <input
              className="pdf-text-input"
              placeholder="Search rows..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          )}

          {toolName === "CSV Column Extractor" && rows.length > 0 && (
            <div className="pdf-options-box">
              <label>Select Columns to Keep</label>
              <div className="tool-btn-wrap">
                {rows[0].map((header, idx) => {
                  const checked = selectedCols.includes(idx);
                  return (
                    <button
                      key={idx}
                      type="button"
                      className={`pdf-chip-btn ${checked ? "active-chip" : ""}`}
                      onClick={() =>
                        setSelectedCols((prev) =>
                          prev.includes(idx) ? prev.filter((c) => c !== idx) : [...prev, idx].sort((a, b) => a - b)
                        )
                      }
                    >
                      {header || `Column ${idx + 1}`}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {toolName !== "CSV & Excel Viewer" && rows.length > 0 && (
            <button type="button" className="pdf-action" onClick={runTool}>
              Run {toolName}
            </button>
          )}

          {status && (
            <div className={`pdf-alert ${status.type}`} role="alert">
              <span>{status.type === "success" ? "✓" : "⚠"}</span>
              <p>{status.text}</p>
            </div>
          )}

          {displayRows.length > 0 && (
            <div className="tool-table-wrap">
              <table className="tool-table">
                <tbody>
                  {displayRows.slice(0, 12).map((r, rIdx) => (
                    <tr key={rIdx}>
                      {r.slice(0, 10).map((cell, cIdx) =>
                        rIdx === 0 ? <th key={cIdx}>{cell}</th> : <td key={cIdx}>{cell}</td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {resultRows && (
            <div className="pdf-result-box">
              <div>
                <strong>{baseName}-cleaned.csv</strong>
                <span>{resultRows.length} rows</span>
              </div>
              <button
                type="button"
                className="pdf-download-btn"
                onClick={() => downloadCsv(resultRows, `${baseName}-cleaned.csv`)}
              >
                ⬇ Download CSV
              </button>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
