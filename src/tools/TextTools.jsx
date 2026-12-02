import { useMemo, useState } from "react";

function toTitleCase(str) {
  return str.replace(/\w\S*/g, (txt) => txt[0].toUpperCase() + txt.slice(1).toLowerCase());
}

function toSentenceCase(str) {
  return str
    .toLowerCase()
    .replace(/(^\s*\w|[.!?]\s+\w)/g, (m) => m.toUpperCase());
}

function toCamelCase(str) {
  const words = str.trim().split(/[\s_-]+/).filter(Boolean);
  return words
    .map((w, i) =>
      i === 0 ? w.toLowerCase() : w[0].toUpperCase() + w.slice(1).toLowerCase()
    )
    .join("");
}

function toSnakeCase(str) {
  return str
    .trim()
    .replace(/([a-z])([A-Z])/g, "$1_$2")
    .replace(/[\s-]+/g, "_")
    .toLowerCase();
}

function toKebabCase(str) {
  return str
    .trim()
    .replace(/([a-z])([A-Z])/g, "$1-$2")
    .replace(/[\s_]+/g, "-")
    .toLowerCase();
}

export default function TextTools({ toolName, onBack }) {
  const isWordCounter = toolName === "Word Counter";
  const [text, setText] = useState("");
  const [copied, setCopied] = useState(false);

  const stats = useMemo(() => {
    const trimmed = text.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const chars = text.length;
    const charsNoSpace = text.replace(/\s/g, "").length;
    const sentences = trimmed
      ? trimmed.split(/[.!?]+/).filter((s) => s.trim().length > 0).length
      : 0;
    const paragraphs = trimmed
      ? text.split(/\n+/).filter((p) => p.trim().length > 0).length
      : 0;
    const readingMins = words > 0 ? Math.max(1, Math.ceil(words / 200)) : 0;
    return { words, chars, charsNoSpace, sentences, paragraphs, readingMins };
  }, [text]);

  const handleCopy = async () => {
    if (!text) return;
    await navigator.clipboard.writeText(text);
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
          <div className="pdf-tool-badge">{isWordCounter ? "🔤" : "🔠"}</div>
          <div>
            <h1>{toolName}</h1>
            <p>
              {isWordCounter
                ? "Count words, characters, sentences, paragraphs, and reading time instantly."
                : "Convert text between uppercase, lowercase, title case, camelCase, and more."}
            </p>
          </div>
        </div>

        <section className="pdf-tool-card">
          {isWordCounter && (
            <div className="tool-stats-grid">
              <div><strong>{stats.words}</strong><span>Words</span></div>
              <div><strong>{stats.chars}</strong><span>Characters</span></div>
              <div><strong>{stats.charsNoSpace}</strong><span>No Spaces</span></div>
              <div><strong>{stats.sentences}</strong><span>Sentences</span></div>
              <div><strong>{stats.paragraphs}</strong><span>Paragraphs</span></div>
              <div><strong>{stats.readingMins} min</strong><span>Read Time</span></div>
            </div>
          )}

          <textarea
            className="tool-textarea"
            rows={8}
            placeholder="Type or paste your text here..."
            value={text}
            onChange={(e) => setText(e.target.value)}
          />

          {!isWordCounter && (
            <div className="tool-btn-wrap">
              <button type="button" className="pdf-chip-btn" onClick={() => setText(text.toUpperCase())}>
                UPPERCASE
              </button>
              <button type="button" className="pdf-chip-btn" onClick={() => setText(text.toLowerCase())}>
                lowercase
              </button>
              <button type="button" className="pdf-chip-btn" onClick={() => setText(toTitleCase(text))}>
                Title Case
              </button>
              <button type="button" className="pdf-chip-btn" onClick={() => setText(toSentenceCase(text))}>
                Sentence case
              </button>
              <button type="button" className="pdf-chip-btn" onClick={() => setText(toCamelCase(text))}>
                camelCase
              </button>
              <button type="button" className="pdf-chip-btn" onClick={() => setText(toSnakeCase(text))}>
                snake_case
              </button>
              <button type="button" className="pdf-chip-btn" onClick={() => setText(toKebabCase(text))}>
                kebab-case
              </button>
            </div>
          )}

          <div className="tool-action-row">
            <button
              type="button"
              className="pdf-action"
              onClick={handleCopy}
              disabled={!text}
            >
              {copied ? "✓ Copied!" : "Copy Text"}
            </button>
            <button
              type="button"
              className="pdf-back tool-secondary-btn"
              onClick={() => setText("")}
              disabled={!text}
            >
              Clear
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}
