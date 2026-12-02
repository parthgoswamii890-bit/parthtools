import { useState } from "react";

function encodeBase64Utf8(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  bytes.forEach((b) => {
    bin += String.fromCharCode(b);
  });
  return btoa(bin);
}

function decodeBase64Utf8(b64) {
  const bin = atob(b64.trim());
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export default function DeveloperTools({ toolName, onBack }) {
  const isJson = toolName === "JSON Formatter";

  const [input, setInput] = useState(
    isJson ? '{"name":"PARTH TOOLS","free":true,"tools":18}' : ""
  );
  const [output, setOutput] = useState("");
  const [status, setStatus] = useState(null);
  const [copied, setCopied] = useState(false);

  const formatJson = (spaces) => {
    setStatus(null);
    if (!input.trim()) {
      setStatus({ type: "error", text: "Please enter JSON to format." });
      return;
    }
    try {
      const parsed = JSON.parse(input);
      const formatted = JSON.stringify(parsed, null, spaces);
      setOutput(formatted);
      setStatus({
        type: "success",
        text: spaces > 0 ? "Valid JSON formatted!" : "Valid JSON minified!",
      });
    } catch (err) {
      setOutput("");
      setStatus({ type: "error", text: `Invalid JSON: ${err.message}` });
    }
  };

  const runBase64 = (mode) => {
    setStatus(null);
    if (!input) {
      setStatus({ type: "error", text: "Please enter text to convert." });
      return;
    }
    try {
      const res =
        mode === "encode" ? encodeBase64Utf8(input) : decodeBase64Utf8(input);
      setOutput(res);
      setStatus({
        type: "success",
        text: mode === "encode" ? "Encoded to Base64!" : "Decoded from Base64!",
      });
    } catch {
      setOutput("");
      setStatus({
        type: "error",
        text: "Invalid Base64 string. Please check your input.",
      });
    }
  };

  const handleCopy = async () => {
    const textToCopy = output || input;
    if (!textToCopy) return;
    await navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <main className="pdf-tool-page">
      <div className="pdf-tool-container">
        <button className="pdf-back" onClick={onBack} type="button">
          ← Back to Tools
        </button>

        <div className="pdf-tool-header">
          <div className="pdf-tool-badge">{isJson ? "💻" : "⚙️"}</div>
          <div>
            <h1>{toolName}</h1>
            <p>
              {isJson
                ? "Format, validate, and minify JSON data locally in your browser."
                : "Encode text to Base64 or decode Base64 strings with UTF-8 support."}
            </p>
          </div>
        </div>

        <section className="pdf-tool-card">
          <div className="pdf-options-box">
            <label htmlFor="dev-input">{isJson ? "Input JSON" : "Input Text / Base64"}</label>
            <textarea
              id="dev-input"
              className="tool-textarea tool-mono"
              rows={6}
              placeholder={isJson ? '{"hello": "world"}' : "Enter plain text or Base64..."}
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
          </div>

          <div className="tool-btn-wrap">
            {isJson ? (
              <>
                <button type="button" className="pdf-action" onClick={() => formatJson(2)}>
                  Format (2 Spaces)
                </button>
                <button type="button" className="pdf-chip-btn" onClick={() => formatJson(4)}>
                  Format (4 Spaces)
                </button>
                <button type="button" className="pdf-chip-btn" onClick={() => formatJson(0)}>
                  Minify JSON
                </button>
              </>
            ) : (
              <>
                <button type="button" className="pdf-action" onClick={() => runBase64("encode")}>
                  Encode to Base64
                </button>
                <button type="button" className="pdf-action" onClick={() => runBase64("decode")}>
                  Decode Base64
                </button>
              </>
            )}
          </div>

          {status && (
            <div className={`pdf-alert ${status.type}`} role="alert">
              <span>{status.type === "success" ? "✓" : "⚠"}</span>
              <p>{status.text}</p>
            </div>
          )}

          {output && (
            <div className="pdf-options-box">
              <div className="pdf-options-header">
                <label htmlFor="dev-output">Output</label>
                <button type="button" className="pdf-chip-btn" onClick={handleCopy}>
                  {copied ? "✓ Copied!" : "Copy Output"}
                </button>
              </div>
              <textarea
                id="dev-output"
                className="tool-textarea tool-mono"
                rows={7}
                readOnly
                value={output}
              />
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
