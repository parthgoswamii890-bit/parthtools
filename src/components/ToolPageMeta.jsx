export default function ToolPageMeta({ tool, onBack }) {
  if (!tool) return null;

  return (
    <div className="tool-meta-shell">
      <nav className="tool-breadcrumbs" aria-label="Breadcrumb">
        <button type="button" onClick={onBack}>Home</button>
        <span>/</span>
        <span>{tool.category}</span>
        <span>/</span>
        <strong>{tool.name}</strong>
      </nav>

      <div className="tool-meta-grid">
        <div className="tool-meta-box">
          <h3>How to Use {tool.name}</h3>
          <p>
            1. Upload your file or enter your values directly in the tool workspace above.<br />
            2. Adjust optional settings and click the action button.<br />
            3. Preview your output instantly and download or copy it with one click.
          </p>
        </div>

        <div className="tool-meta-box">
          <h3>Privacy &amp; Limitations</h3>
          <p>
            <strong>Local Browser Processing:</strong> Runs completely inside your browser with zero file uploads to external servers. Very large files depend on your device memory.
          </p>
        </div>
      </div>
    </div>
  );
}
