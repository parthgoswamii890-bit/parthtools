import { useMemo, useRef, useState } from "react";

function formatHtmlBasic(html) {
  const tokens = html.replace(/>\s+</g, ">\n<").split("\n");
  let indent = 0;
  return tokens
    .map((line) => {
      const t = line.trim();
      if (!t) return "";
      if (/^<\/.+>/.test(t)) indent = Math.max(0, indent - 1);
      const out = "  ".repeat(indent) + t;
      if (/^<[^/!][^>]*[^/]>$/.test(t) && !/<\/.+>$/.test(t)) indent++;
      return out;
    })
    .filter(Boolean)
    .join("\n");
}

function formatCssBasic(css) {
  return css
    .replace(/\s+/g, " ")
    .replace(/\s*{\s*/g, " {\n  ")
    .replace(/;\s*/g, ";\n  ")
    .replace(/\s*}\s*/g, "\n}\n\n")
    .replace(/\n\s*\n}/g, "\n}")
    .trim();
}

function formatJsBasic(js) {
  return js
    .replace(/\s*{\s*/g, " {\n  ")
    .replace(/;\s*/g, ";\n  ")
    .replace(/\s*}\s*/g, "\n}\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const EXCEL_FORMULAS = {
  VLOOKUP: {
    syntax: '=VLOOKUP(lookup_value, table_array, col_index_num, FALSE)',
    example: '=VLOOKUP(A2, Sheet2!A2:D100, 3, FALSE)',
    explain: "Searches the first column of a range for a key (e.g. A2) and returns the value from the specified column (e.g. column 3). FALSE enforces an exact match.",
  },
  XLOOKUP: {
    syntax: '=XLOOKUP(lookup_value, lookup_array, return_array, "Not Found")',
    example: '=XLOOKUP(A2, B2:B100, D2:D100, "Missing")',
    explain: "Modern replacement for VLOOKUP: searches lookup_array in any direction and returns the matching item from return_array, with a fallback value if missing.",
  },
  SUMIF: {
    syntax: '=SUMIF(range, criteria, sum_range)',
    example: '=SUMIF(B2:B100, "Paid", C2:C100)',
    explain: "Adds numbers in sum_range (C2:C100) only for rows where range (B2:B100) matches your criteria (\"Paid\").",
  },
  COUNTIF: {
    syntax: '=COUNTIF(range, criteria)',
    example: '=COUNTIF(D2:D100, "Present")',
    explain: "Counts how many cells in the selected range match a specific text, number, or condition.",
  },
  IF: {
    syntax: '=IF(logical_test, value_if_true, value_if_false)',
    example: '=IF(C2>=35, "Pass", "Fail")',
    explain: "Checks a condition (e.g. C2>=35) and returns one value if true, or another value if false.",
  },
  DATEDIF: {
    syntax: '=DATEDIF(start_date, end_date, "D")',
    example: '=DATEDIF(A2, B2, "Y")',
    explain: "Calculates the difference between two dates in Years (\"Y\"), Months (\"M\"), or Days (\"D\").",
  },
};

export default function WebExcelExtraTools({ toolName, onBack }) {
  const fileRef = useRef(null);
  const [code, setCode] = useState(
    toolName === "HTML Formatter" || toolName === "HTML Previewer"
      ? '<div class="card"><h2>PARTH TOOLS</h2><p>Fast local preview.</p></div>'
      : toolName === "CSS Formatter"
        ? ".card{background:#fff;padding:16px;border-radius:12px;color:#0f172a;}"
        : "function greet(name){const msg='Hello '+name;return msg;}"
  );
  const [formatted, setFormatted] = useState("");
  const [formulaKey, setFormulaKey] = useState("VLOOKUP");
  const [customFormula, setCustomFormula] = useState('=SUMIF(B2:B50, "Approved", C2:C50)');
  const [csvFiles, setCsvFiles] = useState([]);
  const [mergedCsv, setMergedCsv] = useState("");
  const [status, setStatus] = useState(null);

  const formulaExplanation = useMemo(() => {
    const upper = customFormula.toUpperCase();
    const matched = Object.keys(EXCEL_FORMULAS).find((fn) => upper.includes(fn));
    if (matched) return `${matched}: ${EXCEL_FORMULAS[matched].explain}`;
    return "Tip: Start your formula with = followed by a function like SUM, AVERAGE, IF, VLOOKUP, XLOOKUP, SUMIF, or COUNTIF.";
  }, [customFormula]);

  const handleFormat = () => {
    if (toolName === "HTML Formatter") setFormatted(formatHtmlBasic(code));
    else if (toolName === "CSS Formatter") setFormatted(formatCssBasic(code));
    else if (toolName === "JavaScript Formatter") setFormatted(formatJsBasic(code));
    setStatus({ type: "success", text: `${toolName} applied cleanly!` });
  };

  const mergeCsvFiles = async () => {
    if (csvFiles.length < 2) {
      setStatus({ type: "error", text: "Please select at least 2 CSV files." });
      return;
    }
    const allLines = [];
    for (let i = 0; i < csvFiles.length; i++) {
      const text = await csvFiles[i].text();
      const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
      if (i === 0) allLines.push(...lines);
      else allLines.push(...lines.slice(1)); // skip duplicate header
    }
    setMergedCsv(allLines.join("\r\n"));
    setStatus({ type: "success", text: `Merged ${csvFiles.length} CSV files (${allLines.length} total rows)!` });
  };

  const downloadMerged = () => {
    const blob = new Blob([mergedCsv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "merged-data.csv";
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
          <div className="pdf-tool-badge">⚙️</div>
          <div>
            <h1>{toolName}</h1>
            <p>PRIVATE LOCAL PROCESSING — YOUR DATA STAYS ON YOUR DEVICE</p>
          </div>
        </div>

        <section className="pdf-tool-card">
          {["HTML Formatter", "CSS Formatter", "JavaScript Formatter"].includes(toolName) && (
            <>
              <textarea className="tool-textarea tool-mono" rows={7} value={code} onChange={(e) => setCode(e.target.value)} />
              <button type="button" className="pdf-action" onClick={handleFormat}>Format Code</button>
              {status && <div className="pdf-alert success"><span>✓</span><p>{status.text}</p></div>}
              {formatted && (
                <div className="pdf-options-box">
                  <div className="pdf-options-header">
                    <label>Formatted Output</label>
                    <button type="button" className="pdf-chip-btn" onClick={() => navigator.clipboard.writeText(formatted)}>Copy</button>
                  </div>
                  <textarea className="tool-textarea tool-mono" rows={8} readOnly value={formatted} />
                </div>
              )}
            </>
          )}

          {toolName === "HTML Previewer" && (
            <>
              <textarea className="tool-textarea tool-mono" rows={7} value={code} onChange={(e) => setCode(e.target.value)} />
              <div className="pdf-options-box">
                <label>Sandboxed Safe Preview (Scripts Disabled)</label>
                <iframe
                  title="HTML Preview"
                  sandbox=""
                  srcDoc={code}
                  style={{ width: "100%", height: 220, border: "1px solid var(--border)", borderRadius: 10, background: "#ffffff" }}
                />
              </div>
            </>
          )}

          {toolName === "Excel Formula Generator" && (
            <>
              <div className="pdf-preset-btns">
                {Object.keys(EXCEL_FORMULAS).map((k) => (
                  <button key={k} type="button" className={`pdf-chip-btn ${formulaKey === k ? "active-chip" : ""}`} onClick={() => setFormulaKey(k)}>
                    {k}
                  </button>
                ))}
              </div>
              <div className="pdf-options-box">
                <label>Syntax</label>
                <input className="pdf-text-input tool-mono" readOnly value={EXCEL_FORMULAS[formulaKey].syntax} />
                <label>Working Example</label>
                <input className="pdf-text-input tool-mono" readOnly value={EXCEL_FORMULAS[formulaKey].example} />
                <p className="pdf-field-hint">{EXCEL_FORMULAS[formulaKey].explain}</p>
              </div>
              <button type="button" className="pdf-action" onClick={() => navigator.clipboard.writeText(EXCEL_FORMULAS[formulaKey].example)}>
                Copy Example Formula
              </button>
            </>
          )}

          {toolName === "Excel Formula Explainer" && (
            <>
              <div className="pdf-options-box">
                <label>Paste an Excel Formula</label>
                <input className="pdf-text-input tool-mono" value={customFormula} onChange={(e) => setCustomFormula(e.target.value)} />
              </div>
              <div className="pdf-alert info">
                <span>ℹ</span>
                <p>{formulaExplanation}</p>
              </div>
            </>
          )}

          {toolName === "CSV Merger" && (
            <>
              <div className="pdf-dropzone" onClick={() => fileRef.current?.click()} role="button" tabIndex={0}>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".csv,text/csv"
                  multiple
                  hidden
                  onChange={(e) => {
                    setCsvFiles(Array.from(e.target.files || []));
                    setMergedCsv("");
                    setStatus(null);
                    e.target.value = "";
                  }}
                />
                <div className="pdf-dropzone-icon">📊</div>
                <strong>{csvFiles.length ? `${csvFiles.length} CSV file(s) selected` : "Select 2 or more CSV files to merge"}</strong>
                <span>Headers are automatically preserved from the first file</span>
              </div>
              <button type="button" className="pdf-action" onClick={mergeCsvFiles} disabled={csvFiles.length < 2}>
                Merge CSV Files
              </button>
              {status && <div className={`pdf-alert ${status.type}`}><span>{status.type === "success" ? "✓" : "⚠"}</span><p>{status.text}</p></div>}
              {mergedCsv && (
                <button type="button" className="pdf-download-btn" onClick={downloadMerged}>⬇ Download Merged CSV</button>
              )}
            </>
          )}
        </section>
      </div>
    </main>
  );
}
