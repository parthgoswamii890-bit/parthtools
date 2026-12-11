import { useMemo, useRef, useState } from "react";
import { formatFileSize } from "./pdfHelpers";

function bufToHex(buffer) {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export default function SecurityTools({ toolName, onBack }) {
  const fileInputRef = useRef(null);

  // Password Generator
  const [length, setLength] = useState(16);
  const [useUpper, setUseUpper] = useState(true);
  const [useLower, setUseLower] = useState(true);
  const [useNums, setUseNums] = useState(true);
  const [useSyms, setUseSyms] = useState(true);
  const [password, setPassword] = useState("");

  // Strength Checker
  const [checkPwd, setCheckPwd] = useState("");

  // Hash
  const [hashInput, setHashInput] = useState("");
  const [algo, setAlgo] = useState("SHA-256");
  const [hashOutput, setHashOutput] = useState("");
  const [fileInfo, setFileInfo] = useState(null);

  const generatePassword = () => {
    let chars = "";
    if (useUpper) chars += "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    if (useLower) chars += "abcdefghijklmnopqrstuvwxyz";
    if (useNums) chars += "0123456789";
    if (useSyms) chars += "!@#$%^&*()-_=+[]{};:,.<>?";
    if (!chars) return;

    const arr = new Uint32Array(length);
    crypto.getRandomValues(arr);
    let out = "";
    for (let i = 0; i < length; i++) {
      out += chars[arr[i] % chars.length];
    }
    setPassword(out);
  };

  const strength = useMemo(() => {
    if (!checkPwd) return null;
    let pool = 0;
    if (/[a-z]/.test(checkPwd)) pool += 26;
    if (/[A-Z]/.test(checkPwd)) pool += 26;
    if (/[0-9]/.test(checkPwd)) pool += 10;
    if (/[^A-Za-z0-9]/.test(checkPwd)) pool += 32;
    const entropy = Math.round(checkPwd.length * Math.log2(Math.max(1, pool)));
    const label =
      entropy < 35 ? "Weak" : entropy < 60 ? "Moderate" : entropy < 80 ? "Strong" : "Very Strong";
    return { entropy, label };
  }, [checkPwd]);

  const computeTextHash = async (text, selectedAlgo) => {
    setHashInput(text);
    if (!text) {
      setHashOutput("");
      return;
    }
    const buf = await crypto.subtle.digest(selectedAlgo, new TextEncoder().encode(text));
    setHashOutput(bufToHex(buf));
  };

  const computeFileHash = async (incoming) => {
    const f = Array.from(incoming || [])[0];
    if (!f) return;
    setFileInfo({ name: f.name, size: f.size });
    const buf = await crypto.subtle.digest(algo, await f.arrayBuffer());
    setHashOutput(bufToHex(buf));
  };

  return (
    <main className="pdf-tool-page">
      <div className="pdf-tool-container">
        <button className="pdf-back" onClick={onBack} type="button">
          ← Back to Tools
        </button>

        <div className="pdf-tool-header">
          <div className="pdf-tool-badge">🔐</div>
          <div>
            <h1>{toolName}</h1>
            <p>PRIVATE LOCAL PROCESSING — POWERED BY WEB CRYPTO API</p>
          </div>
        </div>

        <section className="pdf-tool-card">
          {toolName === "Password Generator" && (
            <>
              <div className="pdf-options-box">
                <label>Length: {length}</label>
                <input type="range" min="8" max="64" value={length} onChange={(e) => setLength(Number(e.target.value))} className="tool-range" />
                <div className="tool-btn-wrap">
                  <label className="tool-checkbox"><input type="checkbox" checked={useUpper} onChange={(e) => setUseUpper(e.target.checked)} /> Uppercase</label>
                  <label className="tool-checkbox"><input type="checkbox" checked={useLower} onChange={(e) => setUseLower(e.target.checked)} /> Lowercase</label>
                  <label className="tool-checkbox"><input type="checkbox" checked={useNums} onChange={(e) => setUseNums(e.target.checked)} /> Numbers</label>
                  <label className="tool-checkbox"><input type="checkbox" checked={useSyms} onChange={(e) => setUseSyms(e.target.checked)} /> Symbols</label>
                </div>
              </div>
              <button type="button" className="pdf-action" onClick={generatePassword}>
                Generate Secure Password
              </button>
              {password && (
                <div className="pdf-result-box">
                  <strong className="tool-mono">{password}</strong>
                  <button type="button" className="pdf-download-btn" onClick={() => navigator.clipboard.writeText(password)}>
                    Copy
                  </button>
                </div>
              )}
            </>
          )}

          {toolName === "Password Strength Checker" && (
            <>
              <input
                type="password"
                className="pdf-text-input"
                placeholder="Type a password to test locally..."
                value={checkPwd}
                onChange={(e) => setCheckPwd(e.target.value)}
              />
              {strength && (
                <div className="tool-stats-grid">
                  <div><strong>{strength.label}</strong><span>Strength</span></div>
                  <div><strong>{strength.entropy} bits</strong><span>Estimated Entropy</span></div>
                  <div><strong>{checkPwd.length}</strong><span>Length</span></div>
                </div>
              )}
            </>
          )}

          {(toolName === "Hash Generator (SHA-256/512)" || toolName === "File Hash Calculator") && (
            <>
              <div className="pdf-segmented">
                {["SHA-1", "SHA-256", "SHA-384", "SHA-512"].map((a) => (
                  <button
                    key={a}
                    type="button"
                    className={algo === a ? "active" : ""}
                    onClick={() => {
                      setAlgo(a);
                      if (toolName === "Hash Generator (SHA-256/512)" && hashInput) {
                        computeTextHash(hashInput, a);
                      }
                    }}
                  >
                    {a}
                  </button>
                ))}
              </div>

              {toolName === "Hash Generator (SHA-256/512)" ? (
                <textarea
                  className="tool-textarea"
                  rows={5}
                  placeholder="Enter text to hash locally..."
                  value={hashInput}
                  onChange={(e) => computeTextHash(e.target.value, algo)}
                />
              ) : (
                <div className="pdf-dropzone" onClick={() => fileInputRef.current?.click()} role="button" tabIndex={0}>
                  <input
                    ref={fileInputRef}
                    type="file"
                    hidden
                    onChange={(e) => {
                      computeFileHash(e.target.files);
                      e.target.value = "";
                    }}
                  />
                  <div className="pdf-dropzone-icon">🧬</div>
                  <strong>Select any local file to compute its {algo} checksum</strong>
                  <span>Never uploaded to any server</span>
                </div>
              )}

              {fileInfo && (
                <p className="pdf-field-hint">
                  File: <strong>{fileInfo.name}</strong> ({formatFileSize(fileInfo.size)})
                </p>
              )}

              {hashOutput && (
                <div className="pdf-options-box">
                  <div className="pdf-options-header">
                    <label>{algo} Digest</label>
                    <button type="button" className="pdf-chip-btn" onClick={() => navigator.clipboard.writeText(hashOutput)}>
                      Copy Hash
                    </button>
                  </div>
                  <input className="pdf-text-input tool-mono" readOnly value={hashOutput} />
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </main>
  );
}
