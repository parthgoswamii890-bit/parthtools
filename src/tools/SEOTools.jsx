import { useMemo, useState } from "react";

function downloadTextFile(text, filename, mime = "text/plain") {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function SEOTools({ toolName, onBack }) {
  const [title, setTitle] = useState("PARTH TOOLS — Free Online Tools");
  const [desc, setDesc] = useState("Fast, private, browser-based PDF, Image, Excel, and Developer tools.");
  const [keywords, setKeywords] = useState("pdf tools, image compressor, online tools");
  const [siteUrl, setSiteUrl] = useState("https://parth-tools.vercel.app");
  const [disallow, setDisallow] = useState("/admin/\n/private/");
  const [urlsText, setUrlsText] = useState("https://parth-tools.vercel.app/\nhttps://parth-tools.vercel.app/tools");
  const [seoText, setSeoText] = useState("");

  const metaTagsOutput = useMemo(() => {
    return `<title>${title}</title>
<meta name="description" content="${desc}" />
<meta name="keywords" content="${keywords}" />
<link rel="canonical" href="${siteUrl}" />
<meta property="og:title" content="${title}" />
<meta property="og:description" content="${desc}" />
<meta property="og:url" content="${siteUrl}" />
<meta property="og:type" content="website" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${title}" />
<meta name="twitter:description" content="${desc}" />`;
  }, [title, desc, keywords, siteUrl]);

  const robotsOutput = useMemo(() => {
    const lines = disallow
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l) => `Disallow: ${l}`);
    return `User-agent: *\nAllow: /\n${lines.join("\n")}\n\nSitemap: ${siteUrl.replace(/\/$/, "")}/sitemap.xml`;
  }, [disallow, siteUrl]);

  const sitemapOutput = useMemo(() => {
    const urls = urlsText
      .split(/\r?\n/)
      .map((u) => u.trim())
      .filter(Boolean);
    const items = urls
      .map(
        (u) => `  <url>\n    <loc>${u}</loc>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>`
      )
      .join("\n");
    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items}\n</urlset>`;
  }, [urlsText]);

  const keywordStats = useMemo(() => {
    const words = seoText.toLowerCase().match(/\b[a-z0-9]{2,}\b/g) || [];
    const total = words.length;
    if (total === 0) return [];
    const counts = {};
    words.forEach((w) => {
      counts[w] = (counts[w] || 0) + 1;
    });
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12)
      .map(([word, count]) => ({
        word,
        count,
        density: ((count / total) * 100).toFixed(2),
      }));
  }, [seoText]);

  return (
    <main className="pdf-tool-page">
      <div className="pdf-tool-container">
        <button className="pdf-back" onClick={onBack} type="button">
          ← Back to Tools
        </button>

        <div className="pdf-tool-header">
          <div className="pdf-tool-badge">🏷️</div>
          <div>
            <h1>{toolName}</h1>
            <p>100% local SEO generator & analyzer</p>
          </div>
        </div>

        <section className="pdf-tool-card">
          {toolName === "Meta Tag Generator" && (
            <>
              <div className="pdf-options-box">
                <label className="tool-sub-label">Page Title ({title.length}/60)</label>
                <input className="pdf-text-input" value={title} onChange={(e) => setTitle(e.target.value)} />
                <label className="tool-sub-label">Meta Description ({desc.length}/160)</label>
                <textarea className="tool-textarea" rows={3} value={desc} onChange={(e) => setDesc(e.target.value)} />
                <label className="tool-sub-label">Keywords</label>
                <input className="pdf-text-input" value={keywords} onChange={(e) => setKeywords(e.target.value)} />
                <label className="tool-sub-label">Canonical URL</label>
                <input className="pdf-text-input" value={siteUrl} onChange={(e) => setSiteUrl(e.target.value)} />
              </div>
              <textarea className="tool-textarea tool-mono" rows={10} readOnly value={metaTagsOutput} />
              <button type="button" className="pdf-action" onClick={() => navigator.clipboard.writeText(metaTagsOutput)}>
                Copy Meta Tags HTML
              </button>
            </>
          )}

          {toolName === "Robots.txt Generator" && (
            <>
              <div className="pdf-options-box">
                <label className="tool-sub-label">Site Base URL</label>
                <input className="pdf-text-input" value={siteUrl} onChange={(e) => setSiteUrl(e.target.value)} />
                <label className="tool-sub-label">Disallow Paths (one per line)</label>
                <textarea className="tool-textarea tool-mono" rows={4} value={disallow} onChange={(e) => setDisallow(e.target.value)} />
              </div>
              <textarea className="tool-textarea tool-mono" rows={7} readOnly value={robotsOutput} />
              <button type="button" className="pdf-download-btn" onClick={() => downloadTextFile(robotsOutput, "robots.txt")}>
                ⬇ Download robots.txt
              </button>
            </>
          )}

          {toolName === "Sitemap.xml Generator" && (
            <>
              <div className="pdf-options-box">
                <label className="tool-sub-label">Page URLs (one per line)</label>
                <textarea className="tool-textarea tool-mono" rows={5} value={urlsText} onChange={(e) => setUrlsText(e.target.value)} />
              </div>
              <textarea className="tool-textarea tool-mono" rows={9} readOnly value={sitemapOutput} />
              <button type="button" className="pdf-download-btn" onClick={() => downloadTextFile(sitemapOutput, "sitemap.xml", "application/xml")}>
                ⬇ Download sitemap.xml
              </button>
            </>
          )}

          {toolName === "Keyword Density Checker" && (
            <>
              <textarea className="tool-textarea" rows={7} placeholder="Paste your article or page copy here..." value={seoText} onChange={(e) => setSeoText(e.target.value)} />
              {keywordStats.length > 0 && (
                <div className="tool-table-wrap">
                  <table className="tool-table">
                    <thead>
                      <tr><th>Keyword</th><th>Count</th><th>Density %</th></tr>
                    </thead>
                    <tbody>
                      {keywordStats.map((k) => (
                        <tr key={k.word}><td>{k.word}</td><td>{k.count}</td><td>{k.density}%</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </main>
  );
}
