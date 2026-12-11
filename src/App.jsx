import { Suspense, lazy, useEffect, useMemo, useState } from "react";
import "./App.css";
import { CATEGORIES, TOOLS_REGISTRY, TOOL_BY_NAME } from "./registry/toolsRegistry";
import { SUPPORTED_PDF_TOOLS } from "./tools/pdfHelpers";
import { CATEGORY_THEMES, Icon } from "./components/Icons";
import HeroShowcase from "./components/HeroShowcase";
import RevealSection from "./components/RevealSection";

const PDFTools = lazy(() => import("./tools/PDFTools"));
const PDFExtraTools = lazy(() => import("./tools/PDFExtraTools"));
const PDFToWordTool = lazy(() => import("./tools/PDFToWordTool"));
const ImageTools = lazy(() => import("./tools/ImageTools"));
const ImageExtraTools = lazy(() => import("./tools/ImageExtraTools"));
const ExcelTools = lazy(() => import("./tools/ExcelTools"));
const ExcelExtraTools = lazy(() => import("./tools/ExcelExtraTools"));
const MediaTools = lazy(() => import("./tools/MediaTools"));
const TextTools = lazy(() => import("./tools/TextTools"));
const TextExtraTools = lazy(() => import("./tools/TextExtraTools"));
const CalculatorTools = lazy(() => import("./tools/CalculatorTools"));
const DeveloperTools = lazy(() => import("./tools/DeveloperTools"));
const DevExtraTools = lazy(() => import("./tools/DevExtraTools"));
const SEOTools = lazy(() => import("./tools/SEOTools"));
const SecurityTools = lazy(() => import("./tools/SecurityTools"));
const BarcodeTool = lazy(() => import("./tools/BarcodeTool"));
const InfoPages = lazy(() => import("./pages/InfoPages"));

const PDF_EXTRA_NAMES = [
  "Rotate PDF",
  "Delete PDF Pages",
  "Extract PDF Pages",
  "Reorder PDF Pages",
  "PDF Watermark",
  "PDF Page Numbers",
  "PDF Metadata Editor",
  "Certificate Generator",
  "Invoice Generator",
];

const IMAGE_EXTRA_NAMES = [
  "Image Rotator & Flipper",
  "Image Cropper",
  "Image Format Converter",
  "Image Watermark",
  "Image Color Picker",
  "Image Info & Metadata",
];

const EXCEL_EXTRA_NAMES = [
  "CSV & Excel Viewer",
  "CSV Duplicate Remover",
  "CSV Blank Row Remover",
  "CSV Column Extractor",
];

const TEXT_EXTRA_NAMES = [
  "Text Compare (Diff)",
  "Remove Duplicate Lines",
  "Remove Extra Spaces",
  "Text Sorter",
  "Lorem Ipsum Generator",
  "Meeting Notes Formatter",
];

const DEV_EXTRA_NAMES = [
  "JSON to CSV",
  "CSV to JSON",
  "URL Encoder / Decoder",
  "UUID Generator",
  "Regex Tester",
  "JWT Decoder",
  "Color Converter",
  "Timestamp Converter",
  "SQL Formatter",
  "Markdown Previewer",
];

const SEO_NAMES = [
  "Meta Tag Generator",
  "Robots.txt Generator",
  "Sitemap.xml Generator",
  "Keyword Density Checker",
];

const SECURITY_NAMES = [
  "Password Generator",
  "Password Strength Checker",
  "Hash Generator (SHA-256/512)",
  "File Hash Calculator",
];

const QUICK_SUGGESTIONS = [
  "PDF Merger",
  "Image Compressor",
  "JSON Formatter",
  "Password Generator",
  "Excel to CSV",
];

function App() {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All Tools");
  const [darkMode, setDarkMode] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeTool, setActiveTool] = useState(null);
  const [infoPage, setInfoPage] = useState(null);

  const liveToolsCount = useMemo(
    () => TOOLS_REGISTRY.filter((t) => t.status === "live").length,
    []
  );

  useEffect(() => {
    if (activeTool) {
      document.title = `${activeTool} — PARTH TOOLS`;
    } else if (infoPage) {
      const titles = {
        security: "Privacy & Security Center — PARTH TOOLS",
        about: "About — PARTH TOOLS",
        contact: "Contact — PARTH TOOLS",
        privacy: "Privacy Policy — PARTH TOOLS",
        terms: "Terms & Conditions — PARTH TOOLS",
      };
      document.title = titles[infoPage] || "PARTH TOOLS";
    } else {
      document.title = "PARTH TOOLS — One Platform. Endless Possibilities.";
    }
  }, [activeTool, infoPage]);

  const filteredTools = useMemo(() => {
    const q = search.trim().toLowerCase();
    return TOOLS_REGISTRY.filter((tool) => {
      const matchesSearch =
        !q ||
        tool.name.toLowerCase().includes(q) ||
        tool.description.toLowerCase().includes(q) ||
        tool.category.toLowerCase().includes(q) ||
        tool.keywords.some((kw) => kw.includes(q));

      const matchesCategory =
        activeCategory === "All Tools" || tool.category === activeCategory;

      return matchesSearch && matchesCategory;
    });
  }, [search, activeCategory]);

  const featuredTools = useMemo(
    () => TOOLS_REGISTRY.filter((t) => t.featured && t.status === "live").slice(0, 5),
    []
  );

  const trendingAndRecent = useMemo(
    () =>
      TOOLS_REGISTRY.filter(
        (t) => (t.trending || t.recent) && t.status === "live"
      ).slice(0, 8),
    []
  );

  const openTool = (toolOrName) => {
    const tool =
      typeof toolOrName === "string" ? TOOL_BY_NAME[toolOrName] : toolOrName;
    if (!tool || tool.status !== "live") return;
    setMobileMenuOpen(false);
    setInfoPage(null);
    setActiveTool(tool.name);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openInfoPage = (page) => {
    setMobileMenuOpen(false);
    setActiveTool(null);
    setInfoPage(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const goHome = () => {
    setMobileMenuOpen(false);
    setActiveTool(null);
    setInfoPage(null);
  };

  const renderActiveTool = () => {
    const onBack = () => setActiveTool(null);

    if (SUPPORTED_PDF_TOOLS.includes(activeTool)) {
      return <PDFTools key={activeTool} toolName={activeTool} onBack={onBack} />;
    }
    if (PDF_EXTRA_NAMES.includes(activeTool)) {
      return <PDFExtraTools key={activeTool} toolName={activeTool} onBack={onBack} />;
    }
    if (activeTool === "PDF to Word") {
      return <PDFToWordTool key={activeTool} onBack={onBack} />;
    }
    if (["Image Compressor", "JPG to PNG", "Image Resizer"].includes(activeTool)) {
      return <ImageTools key={activeTool} toolName={activeTool} onBack={onBack} />;
    }
    if (IMAGE_EXTRA_NAMES.includes(activeTool)) {
      return <ImageExtraTools key={activeTool} toolName={activeTool} onBack={onBack} />;
    }
    if (["Excel to CSV", "CSV to Excel"].includes(activeTool)) {
      return <ExcelTools key={activeTool} toolName={activeTool} onBack={onBack} />;
    }
    if (EXCEL_EXTRA_NAMES.includes(activeTool)) {
      return <ExcelExtraTools key={activeTool} toolName={activeTool} onBack={onBack} />;
    }
    if (["Video Frame Grabber", "Media File Inspector"].includes(activeTool)) {
      return <MediaTools key={activeTool} toolName={activeTool} onBack={onBack} />;
    }
    if (["Word Counter", "Case Converter"].includes(activeTool)) {
      return <TextTools key={activeTool} toolName={activeTool} onBack={onBack} />;
    }
    if (TEXT_EXTRA_NAMES.includes(activeTool)) {
      return <TextExtraTools key={activeTool} toolName={activeTool} onBack={onBack} />;
    }
    if (
      [
        "Age Calculator",
        "Percentage Calculator",
        "EMI Calculator",
        "GST Calculator",
        "BMI Calculator",
        "Date Difference Calculator",
        "Unit Converter",
      ].includes(activeTool)
    ) {
      return <CalculatorTools key={activeTool} toolName={activeTool} onBack={onBack} />;
    }
    if (["JSON Formatter", "Base64 Converter"].includes(activeTool)) {
      return <DeveloperTools key={activeTool} toolName={activeTool} onBack={onBack} />;
    }
    if (DEV_EXTRA_NAMES.includes(activeTool)) {
      return <DevExtraTools key={activeTool} toolName={activeTool} onBack={onBack} />;
    }
    if (SEO_NAMES.includes(activeTool)) {
      return <SEOTools key={activeTool} toolName={activeTool} onBack={onBack} />;
    }
    if (SECURITY_NAMES.includes(activeTool)) {
      return <SecurityTools key={activeTool} toolName={activeTool} onBack={onBack} />;
    }
    if (activeTool === "Barcode Generator (Code 39)") {
      return <BarcodeTool key={activeTool} onBack={onBack} />;
    }
    return null;
  };

  return (
    <div className={darkMode ? "app dark" : "app light"}>
      {/* Layered Futuristic Ambient Background */}
      <div className="ambient-stage" aria-hidden="true">
        <div className="grid-mesh" />
        <span className="orb orb-1" />
        <span className="orb orb-2" />
        <span className="orb orb-3" />
      </div>

      {/* Top Glassmorphic Navbar */}
      <header className="navbar">
        <a className="logo" href="#home" onClick={goHome}>
          <span className="logo-icon">P</span>
          <span className="logo-word">
            PARTH <span>TOOLS</span>
          </span>
        </a>

        <nav className="desktop-nav" aria-label="Main navigation">
          <a href="#home" onClick={goHome}>Home</a>
          <a href="#featured" onClick={goHome}>Featured</a>
          <a href="#tools" onClick={goHome}>All Tools</a>
          <button type="button" className="nav-link-btn" onClick={() => openInfoPage("security")}>
            <Icon name="shield" size={15} />
            Privacy Center
          </button>
          <button type="button" className="nav-link-btn" onClick={() => openInfoPage("about")}>
            About
          </button>
        </nav>

        <div className="nav-actions">
          <button
            className="theme-btn"
            onClick={() => setDarkMode(!darkMode)}
            aria-label="Toggle color theme"
            title={darkMode ? "Switch to Light Theme" : "Switch to Dark Theme"}
          >
            <Icon name={darkMode ? "sun" : "moon"} size={18} />
          </button>

          <button
            type="button"
            className="mobile-menu-btn"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle mobile menu"
            aria-expanded={mobileMenuOpen}
          >
            <Icon name={mobileMenuOpen ? "close" : "menu"} size={20} />
          </button>
        </div>
      </header>

      {mobileMenuOpen && (
        <div className="mobile-drawer">
          <a href="#home" onClick={goHome}>Home</a>
          <a href="#featured" onClick={goHome}>Featured Tools</a>
          <a href="#tools" onClick={goHome}>All Tools ({liveToolsCount}+)</a>
          <button type="button" onClick={() => openInfoPage("security")}>Privacy &amp; Security Center</button>
          <button type="button" onClick={() => openInfoPage("about")}>About PARTH TOOLS</button>
          <button type="button" onClick={() => openInfoPage("contact")}>Contact</button>
        </div>
      )}

      <Suspense
        fallback={
          <main className="pdf-tool-page">
            <div className="pdf-tool-container">
              <div className="skeleton-card" />
            </div>
          </main>
        }
      >
        {activeTool ? (
          renderActiveTool()
        ) : infoPage ? (
          <InfoPages page={infoPage} onBack={goHome} />
        ) : (
          <main>
            {/* NEXT-GEN HERO SECTION */}
            <section className="hero-split" id="home">
              <div className="hero-left">
                <div className="hero-badge">
                  <span className="pulse-dot" />
                  <span>PARTH TOOLS • ZERO-UPLOAD ARCHITECTURE</span>
                </div>

                <h1 className="hero-title">
                  <span className="hero-brand-line">PARTH TOOLS</span>
                  <span className="hero-gradient-line">
                    One Platform. Endless Possibilities.
                  </span>
                </h1>

                <p className="hero-subtitle">
                  A colorful, futuristic suite of {liveToolsCount}+ browser-native utilities
                  for PDFs, Images, Spreadsheets, Code, SEO, and Security — running at
                  instant local speed without uploading a single byte.
                </p>

                <div className="hero-cta-row">
                  <a href="#tools" className="cta-primary">
                    <span>Explore {liveToolsCount}+ Tools</span>
                    <Icon name="arrowRight" size={17} />
                  </a>
                  <button
                    type="button"
                    className="cta-secondary"
                    onClick={() => openInfoPage("security")}
                  >
                    <Icon name="shield" size={17} />
                    <span>Privacy Center</span>
                  </button>
                </div>

                {/* Interactive Glowing Search Bar */}
                <div className="search-wrapper">
                  <div className="search-box">
                    <Icon name="search" size={19} className="search-icon" />
                    <input
                      type="text"
                      placeholder="Search tools locally... PDF, Compress, JSON, Excel, Hash"
                      value={search}
                      onChange={(e) => {
                        setSearch(e.target.value);
                        setActiveCategory("All Tools");
                      }}
                    />
                    {search && (
                      <button
                        type="button"
                        onClick={() => setSearch("")}
                        aria-label="Clear search"
                        className="search-clear"
                      >
                        <Icon name="close" size={16} />
                      </button>
                    )}
                  </div>

                  <div className="search-suggestions">
                    <span>Try:</span>
                    {QUICK_SUGGESTIONS.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => openTool(s)}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="hero-right">
                <HeroShowcase onOpenDemoTool={openTool} />
              </div>
            </section>

            {/* METRICS RIBBON */}
            <RevealSection>
              <section className="stats-bento">
                <div className="stat-pill">
                  <strong className="grad-cyan">{liveToolsCount}+</strong>
                  <span>Working Local Tools</span>
                </div>
                <div className="stat-pill">
                  <strong className="grad-coral">{CATEGORIES.length - 1}</strong>
                  <span>Specialized Categories</span>
                </div>
                <div className="stat-pill">
                  <strong className="grad-violet">0 KB</strong>
                  <span>Uploaded to Servers</span>
                </div>
                <div className="stat-pill">
                  <strong className="grad-emerald">100%</strong>
                  <span>Free &amp; Browser-Native</span>
                </div>
              </section>
            </RevealSection>

            {/* FEATURED & TRENDING BENTO SECTION */}
            {!search && activeCategory === "All Tools" && (
              <RevealSection>
                <section className="bento-section" id="featured">
                  <div className="section-heading">
                    <div>
                      <span className="eyebrow">
                        <Icon name="sparkles" size={13} /> CURATED WORKFLOWS
                      </span>
                      <h2>Featured &amp; Trending Tools</h2>
                      <p>High-speed local engines ready in one click.</p>
                    </div>
                  </div>

                  <div className="bento-grid">
                    {featuredTools.map((tool, index) => {
                      const theme = CATEGORY_THEMES[tool.category] || CATEGORY_THEMES["PDF Tools"];
                      return (
                        <article
                          key={tool.id}
                          className={`bento-card ${index === 0 ? "bento-hero-card" : ""}`}
                          style={{
                            "--card-accent": theme.accent,
                            "--card-accent-2": theme.accent2,
                            "--card-glow": theme.glow,
                          }}
                          onClick={() => openTool(tool)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              openTool(tool);
                            }
                          }}
                        >
                          <div className="bento-card-head">
                            <div className="tool-icon-box">
                              <Icon name={tool.category} size={22} />
                            </div>
                            <span className="bento-tag">
                              {index === 0 ? "★ Most Popular" : "Featured"}
                            </span>
                          </div>
                          <h3>{tool.name}</h3>
                          <p>{tool.description}</p>
                          <div className="bento-foot">
                            <span>{tool.category}</span>
                            <span className="bento-go">
                              Launch <Icon name="arrowRight" size={15} />
                            </span>
                          </div>
                        </article>
                      );
                    })}
                  </div>

                  <div className="trending-strip">
                    <div className="trending-label">
                      <Icon name="zap" size={15} />
                      <span>Trending &amp; New</span>
                    </div>
                    <div className="trending-pills">
                      {trendingAndRecent.map((tool) => {
                        const theme = CATEGORY_THEMES[tool.category] || CATEGORY_THEMES["PDF Tools"];
                        return (
                          <button
                            key={tool.id}
                            type="button"
                            className="trending-pill"
                            style={{ "--card-accent": theme.accent }}
                            onClick={() => openTool(tool)}
                          >
                            <span className="tp-dot" />
                            <span>{tool.name}</span>
                            <Icon name="arrowRight" size={13} />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </section>
              </RevealSection>
            )}

            {/* ALL TOOLS DIRECTORY */}
            <section className="tools-section" id="tools">
              <div className="section-heading">
                <div>
                  <span className="eyebrow">COMPLETE TOOLKIT</span>
                  <h2>Explore All Tools</h2>
                  <p>Filter by category or search locally in real time.</p>
                </div>
                <span className="tool-count">{filteredTools.length} Tools</span>
              </div>

              <div className="categories" id="categories">
                {CATEGORIES.map((category) => {
                  const theme = CATEGORY_THEMES[category];
                  return (
                    <button
                      key={category}
                      className={activeCategory === category ? "category active" : "category"}
                      style={
                        theme
                          ? {
                              "--cat-accent": theme.accent,
                              "--cat-accent-2": theme.accent2,
                            }
                          : undefined
                      }
                      onClick={() => {
                        setActiveCategory(category);
                        setSearch("");
                      }}
                    >
                      {category !== "All Tools" && <Icon name={category} size={14} />}
                      <span>{category}</span>
                    </button>
                  );
                })}
              </div>

              <div className="tools-grid">
                {filteredTools.length > 0 ? (
                  filteredTools.map((tool) => {
                    const isLive = tool.status === "live";
                    const theme = CATEGORY_THEMES[tool.category] || CATEGORY_THEMES["PDF Tools"];
                    return (
                      <article
                        className={`tool-card ${isLive ? "" : "is-soon"}`}
                        key={tool.id}
                        style={{
                          "--card-accent": theme.accent,
                          "--card-accent-2": theme.accent2,
                          "--card-glow": theme.glow,
                        }}
                      >
                        <div className="tool-card-top">
                          <div className="tool-icon-box">
                            <Icon name={tool.category} size={22} />
                          </div>
                          <span className={`tool-status-badge ${isLive ? "live" : "soon"}`}>
                            {isLive ? "● Local" : "Coming Soon"}
                          </span>
                        </div>
                        <span className="tool-category">{tool.category}</span>
                        <h3>{tool.name}</h3>
                        <p>{tool.description}</p>
                        <button
                          className="open-tool"
                          disabled={!isLive}
                          onClick={() => openTool(tool)}
                        >
                          {isLive ? (
                            <>
                              <span>Open Tool</span>
                              <Icon name="arrowRight" size={15} className="open-arrow" />
                            </>
                          ) : (
                            "Coming Soon"
                          )}
                        </button>
                      </article>
                    );
                  })
                ) : (
                  <div className="no-results">
                    <Icon name="search" size={34} />
                    <h3>No tools found</h3>
                    <p>Try searching with a different keyword.</p>
                    <button
                      onClick={() => {
                        setSearch("");
                        setActiveCategory("All Tools");
                      }}
                    >
                      Show All Tools
                    </button>
                  </div>
                )}
              </div>
            </section>

            {/* PRIVACY & ARCHITECTURE SHOWCASE */}
            <RevealSection>
              <section className="about-section" id="about">
                <span className="eyebrow">ZERO-UPLOAD ARCHITECTURE</span>
                <h2>Built for Speed, Design &amp; Privacy.</h2>
                <p>
                  Every file stays on your device. No tracking scripts, no hidden
                  uploads, and no server storage.
                </p>
                <div className="benefits">
                  <div className="benefit-card" style={{ "--card-accent": "#06b6d4" }}>
                    <div className="tool-icon-box">
                      <Icon name="zap" size={22} />
                    </div>
                    <strong>Instant Local Speed</strong>
                    <span>Zero upload waiting time on desktop or mobile</span>
                  </div>
                  <div className="benefit-card" style={{ "--card-accent": "#8b5cf6" }}>
                    <div className="tool-icon-box">
                      <Icon name="lock" size={22} />
                    </div>
                    <strong>Privacy by Design</strong>
                    <span>Processed locally via WebAssembly, Canvas &amp; Web Crypto</span>
                  </div>
                  <div className="benefit-card" style={{ "--card-accent": "#fb7185" }}>
                    <div className="tool-icon-box">
                      <Icon name="shield" size={22} />
                    </div>
                    <strong>Security Hardened</strong>
                    <span>Strict CSP, HTTPS headers, and zero behavioral tracking</span>
                  </div>
                </div>
              </section>
            </RevealSection>
          </main>
        )}
      </Suspense>

      <footer className="footer">
        <a className="logo" href="#home" onClick={goHome}>
          <span className="logo-icon">P</span>
          <span className="logo-word">
            PARTH <span>TOOLS</span>
          </span>
        </a>
        <p>One Platform. Endless Possibilities.</p>
        <div className="footer-links">
          <button type="button" onClick={() => openInfoPage("security")}>Privacy &amp; Security Center</button>
          <button type="button" onClick={() => openInfoPage("privacy")}>Privacy Policy</button>
          <button type="button" onClick={() => openInfoPage("terms")}>Terms &amp; Conditions</button>
          <button type="button" onClick={() => openInfoPage("about")}>About</button>
          <button type="button" onClick={() => openInfoPage("contact")}>Contact</button>
        </div>
        <span>© 2026 PARTH TOOLS • parthtechaws@gmail.com</span>
      </footer>
    </div>
  );
}

export default App;
