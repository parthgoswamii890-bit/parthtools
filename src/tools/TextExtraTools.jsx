import { useMemo, useState } from "react";

const LOREM_PARAGRAPHS = [
  "PARTH TOOLS empowers users to process PDFs, images, spreadsheets, and developer data directly inside their browser without uploading private files to external servers.",
  "Modern web APIs such as Canvas, Web Crypto, and WebAssembly streams make zero-upload document processing fast, responsive, and reliable across desktop, tablet, and mobile devices.",
  "By keeping every calculation and file transformation strictly local on your device, your sensitive documents remain private and under your full control at all times.",
];

export default function TextExtraTools({ toolName, onBack }) {
  const [textA, setTextA] = useState("");
  const [textB, setTextB] = useState("");
  const [paraCount, setParaCount] = useState(2);
  const [meetingTitle, setMeetingTitle] = useState("Weekly Product Sync");
  const [meetingAttendees, setMeetingAttendees] = useState("Parth, Asha, Dev");
  const [meetingNotes, setMeetingNotes] = useState("Finalize tool registry\nAudit security headers\nDeploy to Vercel");

  const diffLines = useMemo(() => {
    if (toolName !== "Text Compare (Diff)") return [];
    const linesA = textA.split(/\r?\n/);
    const linesB = textB.split(/\r?\n/);
    const maxLen = Math.max(linesA.length, linesB.length);
    const out = [];
    for (let i = 0; i < maxLen; i++) {
      const a = linesA[i] ?? "";
      const b = linesB[i] ?? "";
      out.push({ line: i + 1, a, b, same: a === b });
    }
    return out;
  }, [toolName, textA, textB]);

  const runTransform = (fn) => setTextA((prev) => fn(prev));

  const meetingFormatted = useMemo(() => {
    const bullets = meetingNotes
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l) => `- [ ] ${l}`)
      .join("\n");
    return `# ${meetingTitle}\n\n**Attendees:** ${meetingAttendees}\n\n## Action Items\n${bullets}`;
  }, [meetingTitle, meetingAttendees, meetingNotes]);

  return (
    <main className="pdf-tool-page">
      <div className="pdf-tool-container">
        <button className="pdf-back" onClick={onBack} type="button">
          ← Back to Tools
        </button>

        <div className="pdf-tool-header">
          <div className="pdf-tool-badge">✍️</div>
          <div>
            <h1>{toolName}</h1>
            <p>100% local text processing</p>
          </div>
        </div>

        <section className="pdf-tool-card">
          {toolName === "Text Compare (Diff)" && (
            <>
              <div className="tool-grid-2">
                <div>
                  <label className="tool-sub-label">Original Text</label>
                  <textarea className="tool-textarea tool-mono" rows={7} value={textA} onChange={(e) => setTextA(e.target.value)} />
                </div>
                <div>
                  <label className="tool-sub-label">Modified Text</label>
                  <textarea className="tool-textarea tool-mono" rows={7} value={textB} onChange={(e) => setTextB(e.target.value)} />
                </div>
              </div>
              {(textA || textB) && (
                <div className="tool-table-wrap">
                  <table className="tool-table">
                    <thead><tr><th>Line</th><th>Original</th><th>Modified</th><th>Status</th></tr></thead>
                    <tbody>
                      {diffLines.map((d) => (
                        <tr key={d.line}>
                          <td>{d.line}</td>
                          <td>{d.a}</td>
                          <td>{d.b}</td>
                          <td style={{ color: d.same ? "#10b981" : "#f59e0b", fontWeight: 700 }}>
                            {d.same ? "Match" : "Changed"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}

          {toolName === "Remove Duplicate Lines" && (
            <>
              <textarea className="tool-textarea" rows={7} placeholder="Paste lines here..." value={textA} onChange={(e) => setTextA(e.target.value)} />
              <button
                type="button"
                className="pdf-action"
                onClick={() =>
                  runTransform((t) => Array.from(new Set(t.split(/\r?\n/))).join("\n"))
                }
              >
                Remove Duplicate Lines
              </button>
            </>
          )}

          {toolName === "Remove Extra Spaces" && (
            <>
              <textarea className="tool-textarea" rows={7} placeholder="Paste text with extra spaces..." value={textA} onChange={(e) => setTextA(e.target.value)} />
              <button
                type="button"
                className="pdf-action"
                onClick={() =>
                  runTransform((t) =>
                    t
                      .split(/\r?\n/)
                      .map((l) => l.replace(/\s+/g, " ").trim())
                      .filter(Boolean)
                      .join("\n")
                  )
                }
              >
                Clean Extra Spaces
              </button>
            </>
          )}

          {toolName === "Text Sorter" && (
            <>
              <textarea className="tool-textarea" rows={7} placeholder="Paste lines to sort..." value={textA} onChange={(e) => setTextA(e.target.value)} />
              <div className="tool-btn-wrap">
                <button type="button" className="pdf-chip-btn" onClick={() => runTransform((t) => t.split(/\r?\n/).sort().join("\n"))}>A → Z</button>
                <button type="button" className="pdf-chip-btn" onClick={() => runTransform((t) => t.split(/\r?\n/).sort().reverse().join("\n"))}>Z → A</button>
                <button type="button" className="pdf-chip-btn" onClick={() => runTransform((t) => t.split(/\r?\n/).sort((a, b) => a.length - b.length).join("\n"))}>Shortest First</button>
                <button type="button" className="pdf-chip-btn" onClick={() => runTransform((t) => t.split(/\r?\n/).reverse().join("\n"))}>Reverse</button>
              </div>
            </>
          )}

          {toolName === "Lorem Ipsum Generator" && (
            <>
              <label className="tool-sub-label">Paragraphs: {paraCount}</label>
              <input type="range" min="1" max="6" value={paraCount} onChange={(e) => setParaCount(Number(e.target.value))} className="tool-range" />
              <textarea
                className="tool-textarea"
                rows={7}
                readOnly
                value={Array.from({ length: paraCount }, (_, i) => LOREM_PARAGRAPHS[i % LOREM_PARAGRAPHS.length]).join("\n\n")}
              />
            </>
          )}

          {toolName === "Meeting Notes Formatter" && (
            <>
              <div className="tool-grid-2">
                <div><label className="tool-sub-label">Meeting Title</label><input className="pdf-text-input" value={meetingTitle} onChange={(e) => setMeetingTitle(e.target.value)} /></div>
                <div><label className="tool-sub-label">Attendees</label><input className="pdf-text-input" value={meetingAttendees} onChange={(e) => setMeetingAttendees(e.target.value)} /></div>
              </div>
              <label className="tool-sub-label">Action Items (one per line)</label>
              <textarea className="tool-textarea" rows={4} value={meetingNotes} onChange={(e) => setMeetingNotes(e.target.value)} />
              <textarea className="tool-textarea tool-mono" rows={7} readOnly value={meetingFormatted} />
              <button type="button" className="pdf-action" onClick={() => navigator.clipboard.writeText(meetingFormatted)}>
                Copy Formatted Notes
              </button>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
