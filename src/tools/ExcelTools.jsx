import { useRef, useState } from "react";
import { formatFileSize } from "./pdfHelpers";

// --- Pure-JS CSV parser & formatter ---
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

// --- Pure-JS XLSX (ZIP) reader using DecompressionStream('deflate-raw') ---
async function inflateRaw(compressedBytes) {
  if (typeof DecompressionStream === "undefined") {
    throw new Error("Your browser does not support DecompressionStream.");
  }
  const stream = new Blob([compressedBytes])
    .stream()
    .pipeThrough(new DecompressionStream("deflate-raw"));
  const buf = await new Response(stream).arrayBuffer();
  return new TextDecoder("utf-8").decode(buf);
}

async function unzipXlsxEntries(arrayBuffer) {
  const bytes = new Uint8Array(arrayBuffer);
  const view = new DataView(arrayBuffer);
  const entries = {};
  let offset = 0;

  while (offset + 30 <= bytes.length) {
    const sig = view.getUint32(offset, true);
    if (sig !== 0x04034b50) break;

    const method = view.getUint16(offset + 8, true);
    const compSize = view.getUint32(offset + 18, true);
    const nameLen = view.getUint16(offset + 26, true);
    const extraLen = view.getUint16(offset + 28, true);

    const nameBytes = bytes.slice(offset + 30, offset + 30 + nameLen);
    const name = new TextDecoder("utf-8").decode(nameBytes);
    const dataStart = offset + 30 + nameLen + extraLen;
    const dataEnd = dataStart + compSize;
    const payload = bytes.slice(dataStart, dataEnd);

    if (method === 0) {
      entries[name] = new TextDecoder("utf-8").decode(payload);
    } else if (method === 8) {
      entries[name] = await inflateRaw(payload);
    }

    offset = dataEnd;
  }

  return entries;
}

function colRefToIndex(ref) {
  const letters = (ref || "").replace(/\d+/g, "");
  let idx = 0;
  for (let i = 0; i < letters.length; i++) {
    idx = idx * 26 + (letters.charCodeAt(i) - 64);
  }
  return Math.max(0, idx - 1);
}

async function parseXlsxFile(file) {
  const buf = await file.arrayBuffer();
  const entries = await unzipXlsxEntries(buf);

  const sheetKey = Object.keys(entries)
    .filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(k))
    .sort()[0];

  if (!sheetKey) {
    throw new Error("Could not find a worksheet in this .xlsx file.");
  }

  const parser = new DOMParser();
  const sharedStrings = [];

  if (entries["xl/sharedStrings.xml"]) {
    const ssDoc = parser.parseFromString(entries["xl/sharedStrings.xml"], "application/xml");
    const siNodes = ssDoc.getElementsByTagName("si");
    for (let i = 0; i < siNodes.length; i++) {
      sharedStrings.push(siNodes[i].textContent || "");
    }
  }

  const sheetDoc = parser.parseFromString(entries[sheetKey], "application/xml");
  const rowNodes = sheetDoc.getElementsByTagName("row");
  const rows = [];

  for (let r = 0; r < rowNodes.length; r++) {
    const rowArr = [];
    const cells = rowNodes[r].getElementsByTagName("c");
    for (let c = 0; c < cells.length; c++) {
      const cell = cells[c];
      const ref = cell.getAttribute("r");
      const colIdx = ref ? colRefToIndex(ref) : c;
      const type = cell.getAttribute("t");
      const vNode = cell.getElementsByTagName("v")[0];
      const isNode = cell.getElementsByTagName("is")[0];

      let val = "";
      if (type === "s" && vNode) {
        val = sharedStrings[Number(vNode.textContent)] ?? "";
      } else if (type === "inlineStr" && isNode) {
        val = isNode.textContent || "";
      } else if (vNode) {
        val = vNode.textContent || "";
      }
      rowArr[colIdx] = val;
    }
    for (let k = 0; k < rowArr.length; k++) {
      if (rowArr[k] === undefined) rowArr[k] = "";
    }
    rows.push(rowArr);
  }

  return rows;
}

// --- Pure-JS XLSX (STORE ZIP) builder ---
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes) {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function escapeXml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function indexToColLetters(idx) {
  let s = "";
  let n = idx + 1;
  while (n > 0) {
    const rem = (n - 1) % 26;
    s = String.fromCharCode(65 + rem) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

function buildXlsxBlob(rows) {
  const sheetRowsXml = rows
    .map((row, rIdx) => {
      const cellsXml = row
        .map((val, cIdx) => {
          const ref = `${indexToColLetters(cIdx)}${rIdx + 1}`;
          const num = Number(val);
          if (val !== "" && !Number.isNaN(num) && /^-?\d+(\.\d+)?$/.test(String(val).trim())) {
            return `<c r="${ref}"><v>${num}</v></c>`;
          }
          return `<c r="${ref}" t="inlineStr"><is><t>${escapeXml(val)}</t></is></c>`;
        })
        .join("");
      return `<row r="${rIdx + 1}">${cellsXml}</row>`;
    })
    .join("");

  const files = [
    {
      name: "[Content_Types].xml",
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
</Types>`,
    },
    {
      name: "_rels/.rels",
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`,
    },
    {
      name: "xl/workbook.xml",
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets><sheet name="Sheet1" sheetId="1" r:id="rId1"/></sheets>
</workbook>`,
    },
    {
      name: "xl/_rels/workbook.xml.rels",
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
</Relationships>`,
    },
    {
      name: "xl/worksheets/sheet1.xml",
      content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetData>${sheetRowsXml}</sheetData>
</worksheet>`,
    },
  ];

  const enc = new TextEncoder();
  const localChunks = [];
  const centralChunks = [];
  let offset = 0;

  for (const f of files) {
    const nameBytes = enc.encode(f.name);
    const dataBytes = enc.encode(f.content);
    const crc = crc32(dataBytes);

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(8, 0, true); // STORE
    lv.setUint32(14, crc, true);
    lv.setUint32(18, dataBytes.length, true);
    lv.setUint32(22, dataBytes.length, true);
    lv.setUint16(26, nameBytes.length, true);
    localHeader.set(nameBytes, 30);

    localChunks.push(localHeader, dataBytes);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(10, 0, true); // STORE
    cv.setUint32(16, crc, true);
    cv.setUint32(20, dataBytes.length, true);
    cv.setUint32(24, dataBytes.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    centralChunks.push(centralHeader);
    offset += localHeader.length + dataBytes.length;
  }

  const centralSize = centralChunks.reduce((acc, c) => acc + c.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);

  return new Blob([...localChunks, ...centralChunks, eocd], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
}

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

export default function ExcelTools({ toolName, onBack }) {
  const isExcelToCsv = toolName === "Excel to CSV";
  const fileInputRef = useRef(null);

  const [file, setFile] = useState(null);
  const [rows, setRows] = useState([]);
  const [csvText, setCsvText] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(null);
  const [output, setOutput] = useState(null);

  const handleFileSelect = async (incoming) => {
    const selected = Array.from(incoming || [])[0];
    if (!selected) return;

    setOutput(null);
    setStatus(null);
    setFile(selected);
    setLoading(true);

    try {
      if (isExcelToCsv) {
        if (!/\.xlsx$/i.test(selected.name)) {
          throw new Error("Please select a valid .xlsx Excel file.");
        }
        const parsedRows = await parseXlsxFile(selected);
        if (parsedRows.length === 0) {
          throw new Error("This Excel sheet appears to be empty.");
        }
        setRows(parsedRows);
        const csv = rowsToCSV(parsedRows);
        const baseName = selected.name.replace(/\.xlsx$/i, "") || "spreadsheet";
        const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
        setOutput({ blob, filename: `${baseName}.csv`, rowCount: parsedRows.length });
        setStatus({
          type: "success",
          text: `Converted ${parsedRows.length} rows to CSV!`,
        });
      } else {
        const text = await selected.text();
        setCsvText(text);
        const parsedRows = parseCSV(text);
        if (parsedRows.length === 0) {
          throw new Error("This CSV file appears to be empty.");
        }
        setRows(parsedRows);
        const baseName = selected.name.replace(/\.csv$/i, "") || "spreadsheet";
        const blob = buildXlsxBlob(parsedRows);
        setOutput({ blob, filename: `${baseName}.xlsx`, rowCount: parsedRows.length });
        setStatus({
          type: "success",
          text: `Converted ${parsedRows.length} CSV rows to Excel (.xlsx)!`,
        });
      }
    } catch (err) {
      setRows([]);
      setStatus({ type: "error", text: err?.message || "Failed to convert file." });
    } finally {
      setLoading(false);
    }
  };

  const handleManualCsvConvert = () => {
    if (!csvText.trim()) {
      setStatus({ type: "error", text: "Please upload a CSV file or paste CSV data." });
      return;
    }
    const parsedRows = parseCSV(csvText);
    setRows(parsedRows);
    const blob = buildXlsxBlob(parsedRows);
    setOutput({ blob, filename: "converted-sheet.xlsx", rowCount: parsedRows.length });
    setStatus({
      type: "success",
      text: `Converted ${parsedRows.length} CSV rows to Excel (.xlsx)!`,
    });
  };

  return (
    <main className="pdf-tool-page">
      <div className="pdf-tool-container">
        <button className="pdf-back" onClick={onBack} type="button">
          ← Back to Tools
        </button>

        <div className="pdf-tool-header">
          <div className="pdf-tool-badge">{isExcelToCsv ? "📊" : "📈"}</div>
          <div>
            <h1>{toolName}</h1>
            <p>
              {isExcelToCsv
                ? "Convert .xlsx Excel spreadsheets into clean CSV files locally."
                : "Convert CSV files or pasted CSV data into .xlsx Excel spreadsheets."}
            </p>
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
              accept={isExcelToCsv ? ".xlsx" : ".csv,text/csv"}
              hidden
              onChange={(e) => {
                handleFileSelect(e.target.files);
                e.target.value = "";
              }}
            />
            <div className="pdf-dropzone-icon">{isExcelToCsv ? "📊" : "📈"}</div>
            <strong>
              {isExcelToCsv
                ? "Drop an .xlsx file here, or click to browse"
                : "Drop a .csv file here, or click to browse"}
            </strong>
            <span>Processed locally in your browser</span>
          </div>

          {!isExcelToCsv && (
            <div className="pdf-options-box">
              <label htmlFor="csv-paste-area">Or paste CSV text directly</label>
              <textarea
                id="csv-paste-area"
                className="tool-textarea"
                rows={5}
                placeholder={"Name,Role,City\nParth,Developer,Ahmedabad"}
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
              />
              <button
                type="button"
                className="pdf-action"
                onClick={handleManualCsvConvert}
                disabled={loading || !csvText.trim()}
              >
                Convert CSV to Excel (.xlsx)
              </button>
            </div>
          )}

          {file && (
            <div className="pdf-file-item">
              <div className="pdf-file-info">
                <span className="pdf-file-icon">📄</span>
                <div className="pdf-file-meta">
                  <strong>{file.name}</strong>
                  <span>{formatFileSize(file.size)}</span>
                </div>
              </div>
              <button
                type="button"
                className="pdf-remove-btn"
                onClick={() => {
                  setFile(null);
                  setRows([]);
                  setOutput(null);
                  setStatus(null);
                }}
                aria-label="Remove file"
              >
                ✕
              </button>
            </div>
          )}

          {status && (
            <div className={`pdf-alert ${status.type}`} role="alert">
              <span>{status.type === "success" ? "✓" : "⚠"}</span>
              <p>{status.text}</p>
            </div>
          )}

          {rows.length > 0 && (
            <div className="tool-table-wrap">
              <table className="tool-table">
                <tbody>
                  {rows.slice(0, 6).map((row, rIdx) => (
                    <tr key={rIdx}>
                      {row.slice(0, 8).map((cell, cIdx) =>
                        rIdx === 0 ? (
                          <th key={cIdx}>{cell}</th>
                        ) : (
                          <td key={cIdx}>{cell}</td>
                        )
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
              {rows.length > 6 && (
                <small className="pdf-field-hint">
                  Showing first 6 of {rows.length} rows.
                </small>
              )}
            </div>
          )}

          {output && (
            <div className="pdf-result-box">
              <div>
                <strong>{output.filename}</strong>
                <span>
                  {output.rowCount} rows • {formatFileSize(output.blob.size)}
                </span>
              </div>
              <button
                type="button"
                className="pdf-download-btn"
                onClick={() => triggerDownload(output.blob, output.filename)}
              >
                ⬇ Download {isExcelToCsv ? "CSV" : "Excel (.xlsx)"}
              </button>
            </div>
          )}
        </section>

        <p className="pdf-privacy-note">
          🔒 100% private: spreadsheets are converted locally in your browser.
        </p>
      </div>
    </main>
  );
}
