import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from "react";
import "./App.css";
import { CATEGORIES, TOOLS_REGISTRY, TOOL_BY_ID, TOOL_BY_NAME } from "./registry/toolsRegistry";
import { SUPPORTED_PDF_TOOLS } from "./tools/pdfHelpers";
import { CATEGORY_THEMES, Icon } from "./components/Icons";
import HeroShowcase from "./components/HeroShowcase";
import RevealSection from "./components/RevealSection";
import ToolPageMeta from "./components/ToolPageMeta";

const PDFTools = lazy(() => import("./tools/PDFTools"));
const PDFExtraTools = lazy(() => import("./tools/PDFExtraTools"));
const PDFSignatureTool = lazy(() => import("./tools/PDFSignatureTool"));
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
const QRGeneratorTool = lazy(() => import("./tools/QRGeneratorTool"));
const BusinessFinanceTools = lazy(() => import("./tools/BusinessFinanceTools"));
const HRPayrollTools = lazy(() => import("./tools/HRPayrollTools"));
const PhotoProductivityTools = lazy(() => import("./tools/PhotoProductivityTools"));
const WebExcelExtraTools = lazy(() => import("./tools/WebExcelExtraTools"));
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

const BUSINESS_FINANCE_NAMES = [
  "Discount Calculator",
  "SIP Calculator",
  "Compound Interest Calculator",
  "Income Tax Calculator",
  "Profit & Loss Calculator",
  "Expense Tracker",
  "GST Invoice Generator",
  "Quotation Generator",
  "Purchase Order Generator",
  "Receipt Generator",
];

const HR_PAYROLL_NAMES = [
  "Salary Slip Generator",
  "Monthly Salary Calculator",
  "Payroll Calculator",
  "PF Calculator",
  "ESIC Calculator",
  "Attendance Calculator",
  "Leave Calculator",
  "Attendance Sheet Generator",
  "Shift Roster Generator",
  "Offer Letter Generator",
  "Appointment Letter Generator",
  "Experience Letter Generator",
  "Relieving Letter Generator",
  "Professional Email Generator",
];

const PHOTO_PROD_NAMES = [
  "Passport Photo Maker",
  "Signature Resizer",
  "Online Notepad",
  "Pomodoro Timer",
  "Stopwatch",
  "Timer",
  "Time Calculator",
  "Calendar Generator",
  "Random Number Generator",
];

const WEB_EXCEL_EXTRA_NAMES = [
  "HTML Formatter",
  "CSS Formatter",
  "JavaScript Formatter",
  "HTML Previewer",
  "Excel Formula Generator",
  "Excel Formula Explainer",
  "CSV Merger",
];

const QUICK_SUGGESTIONS = [
  "reduce pdf size",
  "calculate monthly loan",
  "make qr",
  "salary slip",
  "passport photo",
];

const FAQ_ITEMS = [
  {
    q: "Are my PDFs, Excel sheets, or photos uploaded to a server?",
    a: "No. Every live tool on PARTH TOOLS processes files locally inside your browser using pdf-lib, Canvas, Web Crypto, and standard Web APIs. Your files stay on your device.",
  },
  {
    q: "Is PARTH TOOLS completely free to use?",
    a: "Yes. All live daily-use PDF, Image, Excel/CSV, HR, Business, Calculator, and Developer tools are 100% free with no account or installation required.",
  },
  {
    q: "Why are a few tools marked as Coming Soon?",
    a: "We never publish fake buttons or broken placeholders. Tools requiring heavy client-side WASM/OCR engines (such as PDF OCR, PDF to JPG, Background Remover, Video Compressor, and QR Scanner) are honestly marked Coming Soon until tested and verified.",
  },
  {
    q: "Does PARTH TOOLS track my searches or recently used tools?",
    a: "Search queries run strictly in memory against the local tool registry. Recently Used Tools are saved only in your own browser's localStorage, and you can clear them anytime in one click.",
  },
];

const INFO_ROUTES = {
  "/privacy-center": "security",
  "/about": "about",
  "/contact": "contact",
  "/privacy-policy": "privacy",
  "/terms": "terms",
};

const INFO_PATHS = Object.fromEntries(
  Object.entries(INFO_ROUTES).map(([path, page]) => [page, path])
);

function resolveInitialRoute() {
  const path = window.location.pathname.replace(/\/+$/, "") || "/";
  if (INFO_ROUTES[path]) {
    return { activeTool: null, infoPage: INFO_ROUTES[path] };
  }
  if (path.startsWith("/tools/")) {
    const id = path.slice("/tools/".length);
    const matched = TOOL_BY_ID[id];
    if (matched && matched.status === "live") {
      return { activeTool: matched.name, infoPage: null };
    }
  }
  return { activeTool: null, infoPage: null };
}

function App() {
  const initial = useMemo(() => resolveInitialRoute(), []);
  const [search, setSearch] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [highlightIdx, setHighlightIdx] = useState(-1);
  const [activeCategory, setActiveCategory] = useState("All Tools");
  const [darkMode, setDarkMode] = useState(false); // Always bright Light Mode default
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeTool, setActiveTool] = useState(initial.activeTool);
  const [infoPage, setInfoPage] = useState(initial.infoPage);
  const [openFaq, setOpenFaq] = useState(0);

  const [recentToolIds, setRecentToolIds] = useState(() => {
    try {
      const saved = localStorage.getItem("parth_tools_recent");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const liveTools = useMemo(
    () => TOOLS_REGISTRY.filter((t) => t.status === "live"),
    []
  );

  useEffect(() => {
    const onPopState = () => {
      const next = resolveInitialRoute();
      setActiveTool(next.activeTool);
      setInfoPage(next.infoPage);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    const metaDesc = document.querySelector('meta[name="description"]');
    const canonical = document.querySelector('link[rel="canonical"]');
    const baseUrl = "https://parthtools.vercel.app";

    if (activeTool && TOOL_BY_NAME[activeTool]) {
      const t = TOOL_BY_NAME[activeTool];
      document.title = `${t.name} — Free Online Tool | PARTH TOOLS`;
      if (metaDesc) metaDesc.setAttribute("content", `${t.description} 100% local zero-upload processing on PARTH TOOLS.`);
      if (canonical) canonical.setAttribute("href", `${baseUrl}/tools/${t.id}`);
    } else if (infoPage) {
      const titles = {
        security: "Privacy & Security Center — PARTH TOOLS",
        about: "About — PARTH TOOLS",
        contact: "Contact — PARTH TOOLS",
        privacy: "Privacy Policy — PARTH TOOLS",
        terms: "Terms & Conditions — PARTH TOOLS",
      };
      document.title = titles[infoPage] || "PARTH TOOLS";
      if (canonical) canonical.setAttribute("href", `${baseUrl}${INFO_PATHS[infoPage] || "/"}`);
    } else {
      document.title = "PARTH TOOLS — Everything You Need. One Free Platform.";
      if (metaDesc) {
        metaDesc.setAttribute(
          "content",
          "Simple, powerful and private tools for everyday life. PDF, Excel, HR, Business, Image, Calculator, and Developer utilities processed locally in your browser."
        );
      }
      if (canonical) canonical.setAttribute("href", `${baseUrl}/`);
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
        tool.keywords.some((kw) => kw.toLowerCase().includes(q));

      const matchesCategory =
        activeCategory === "All Tools" || tool.category === activeCategory;

      return matchesSearch && matchesCategory;
    });
  }, [search, activeCategory]);

  const searchSuggestionsList = useMemo(() => {
    if (!search.trim()) return [];
    return filteredTools.filter((t) => t.status === "live").slice(0, 6);
  }, [search, filteredTools]);

  const mostUsedDaily = useMemo(
    () => TOOLS_REGISTRY.filter((t) => (t.daily || t.popular) && t.status === "live").slice(0, 8),
    []
  );

  const studentTools = useMemo(
    () => TOOLS_REGISTRY.filter((t) => t.student && t.status === "live").slice(0, 8),
    []
  );

  const officeBusinessTools = useMemo(
    () => TOOLS_REGISTRY.filter((t) => t.office && t.status === "live").slice(0, 8),
    []
  );

  const recentTools = useMemo(
    () => recentToolIds.map((id) => TOOL_BY_ID[id]).filter((t) => t && t.status === "live"),
    [recentToolIds]
  );

  const navigateToUrl = useCallback((urlPath) => {
    try {
      if (window.location.pathname !== urlPath) {
        window.history.pushState({}, "", urlPath);
      }
    } catch {
      // ignore if restricted
    }
  }, []);

  const openTool = (toolOrName) => {
    const tool =
      typeof toolOrName === "string" ? TOOL_BY_NAME[toolOrName] : toolOrName;
    if (!tool || tool.status !== "live") return;

    setMobileMenuOpen(false);
    setSearchFocused(false);
    setInfoPage(null);
    setActiveTool(tool.name);
    navigateToUrl(`/tools/${tool.id}`);
    window.scrollTo({ top: 0, behavior: "smooth" });

    setRecentToolIds((prev) => {
      const next = [tool.id, ...prev.filter((id) => id !== tool.id)].slice(0, 6);
      try {
        localStorage.setItem("parth_tools_recent", JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const clearRecentTools = () => {
    setRecentToolIds([]);
    try {
      localStorage.removeItem("parth_tools_recent");
    } catch {
      // ignore
    }
  };

  const openInfoPage = (page) => {
    setMobileMenuOpen(false);
    setActiveTool(null);
    setInfoPage(page);
    navigateToUrl(INFO_PATHS[page] || "/");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const goHome = () => {
    setMobileMenuOpen(false);
    setActiveTool(null);
    setInfoPage(null);
    navigateToUrl("/");
  };

  const handleSearchKeyDown = (e) => {
    if (!searchSuggestionsList.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightIdx((i) => Math.min(searchSuggestionsList.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightIdx((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter" && highlightIdx >= 0) {
      e.preventDefault();
      openTool(searchSuggestionsList[highlightIdx]);
    } else if (e.key === "Escape") {
      setSearchFocused(false);
    }
  };

  const renderActiveTool = () => {
    const onBack = goHome;
    const currentToolObj = TOOL_BY_NAME[activeTool];

    let view = null;
    if (SUPPORTED_PDF_TOOLS.includes(activeTool)) {
      view = <PDFTools key={activeTool} toolName={activeTool} onBack={onBack} />;
    } else if (activeTool === "PDF Signature") {
      view = <PDFSignatureTool key={activeTool} onBack={onBack} />;
    } else if (PDF_EXTRA_NAMES.includes(activeTool)) {
      view = <PDFExtraTools key={activeTool} toolName={activeTool} onBack={onBack} />;
    } else if (activeTool === "PDF to Word") {
      view = <PDFToWordTool key={activeTool} onBack={onBack} />;
    } else if (["Image Compressor", "JPG to PNG", "Image Resizer"].includes(activeTool)) {
      view = <ImageTools key={activeTool} toolName={activeTool} onBack={onBack} />;
    } else if (IMAGE_EXTRA_NAMES.includes(activeTool)) {
      view = <ImageExtraTools key={activeTool} toolName={activeTool} onBack={onBack} />;
    } else if (["Excel to CSV", "CSV to Excel"].includes(activeTool)) {
      view = <ExcelTools key={activeTool} toolName={activeTool} onBack={onBack} />;
    } else if (EXCEL_EXTRA_NAMES.includes(activeTool)) {
      view = <ExcelExtraTools key={activeTool} toolName={activeTool} onBack={onBack} />;
    } else if (["Video Frame Grabber", "Media File Inspector"].includes(activeTool)) {
      view = <MediaTools key={activeTool} toolName={activeTool} onBack={onBack} />;
    } else if (["Word Counter", "Case Converter"].includes(activeTool)) {
      view = <TextTools key={activeTool} toolName={activeTool} onBack={onBack} />;
    } else if (TEXT_EXTRA_NAMES.includes(activeTool)) {
      view = <TextExtraTools key={activeTool} toolName={activeTool} onBack={onBack} />;
    } else if (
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
      view = <CalculatorTools key={activeTool} toolName={activeTool} onBack={onBack} />;
    } else if (["JSON Formatter", "Base64 Converter"].includes(activeTool)) {
      view = <DeveloperTools key={activeTool} toolName={activeTool} onBack={onBack} />;
    } else if (DEV_EXTRA_NAMES.includes(activeTool)) {
      view = <DevExtraTools key={activeTool} toolName={activeTool} onBack={onBack} />;
    } else if (SEO_NAMES.includes(activeTool)) {
      view = <SEOTools key={activeTool} toolName={activeTool} onBack={onBack} />;
    } else if (SECURITY_NAMES.includes(activeTool)) {
      view = <SecurityTools key={activeTool} toolName={activeTool} onBack={onBack} />;
    } else if (activeTool === "Barcode Generator (Code 39)") {
      view = <BarcodeTool key={activeTool} onBack={onBack} />;
    } else if (["QR Code Generator", "Wi-Fi QR Generator"].includes(activeTool)) {
      view = <QRGeneratorTool key={activeTool} toolName={activeTool} onBack={onBack} />;
    } else if (BUSINESS_FINANCE_NAMES.includes(activeTool)) {
      view = <BusinessFinanceTools key={activeTool} toolName={activeTool} onBack={onBack} />;
    } else if (HR_PAYROLL_NAMES.includes(activeTool)) {
      view = <HRPayrollTools key={activeTool} toolName={activeTool} onBack={onBack} />;
    } else if (PHOTO_PROD_NAMES.includes(activeTool)) {
      view = <PhotoProductivityTools key={activeTool} toolName={activeTool} onBack={onBack} />;
    } else if (WEB_EXCEL_EXTRA_NAMES.includes(activeTool)) {
      view = <WebExcelExtraTools key={activeTool} toolName={activeTool} onBack={onBack} />;
    }

    if (!view) return null;
    return (
      <>
        {view}
        <ToolPageMeta tool={currentToolObj} onBack={onBack} />
      </>
    );
  };

  return (
    <div className={darkMode ? "app dark" : "app light"}>
      <div className="ambient-stage" aria-hidden="true">
        <div className="grid-mesh" />
        <span className="orb orb-1" />
        <span className="orb orb-2" />
        <span className="orb orb-3" />
      </div>

      {/* 1. PREMIUM NAVBAR */}
      <header className="navbar">
        <a className="logo" href="#home" onClick={(e) => { e.preventDefault(); goHome(); }}>
          <span className="logo-icon">P</span>
          <span className="logo-word">
            PARTH <span>TOOLS</span>
          </span>
        </a>

        <nav className="desktop-nav" aria-label="Main navigation">
          <a href="#daily" onClick={goHome}>Daily Tools</a>
          <a href="#categories" onClick={goHome}>Categories</a>
          <a href="#office-hr" onClick={goHome}>Office &amp; HR</a>
          <a href="#tools" onClick={goHome}>All Tools</a>
          <button type="button" className="nav-link-btn" onClick={() => openInfoPage("security")}>
            <Icon name="shield" size={15} />
            Privacy Center
          </button>
        </nav>

        <div className="nav-actions">
          <button
            className="theme-btn"
            onClick={() => setDarkMode(!darkMode)}
            aria-label="Toggle color theme"
            title={darkMode ? "Switch to Bright Light Mode" : "Switch to Optional Dark Mode"}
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
          <a href="#daily" onClick={goHome}>Most Used Daily Tools</a>
          <a href="#categories" onClick={goHome}>Explore Categories</a>
          <a href="#office-hr" onClick={goHome}>Office &amp; HR Tools</a>
          <a href="#tools" onClick={goHome}>All Tools ({liveTools.length})</a>
          <button type="button" onClick={() => openInfoPage("security")}>Privacy &amp; Security Center</button>
          <button type="button" onClick={() => openInfoPage("about")}>About PARTH TOOLS</button>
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
            {/* 2 & 3. HERO HEADING & SUBTITLE + 4. GLOBAL ANIMATED SEARCH */}
            <section className="hero-split" id="home">
              <div className="hero-left">
                <div className="hero-badge">
                  <span className="pulse-dot" />
                  <span>PARTH TOOLS • ONE PLATFORM. ENDLESS POSSIBILITIES.</span>
                </div>

                <h1 className="hero-title">
                  <span className="hero-brand-line">Everything You Need.</span>
                  <span className="hero-gradient-line">One Free Platform.</span>
                </h1>

                <p className="hero-subtitle">
                  Simple, powerful and private tools for everyday life — built for
                  students, office administration, HR payroll, accounting, PDFs,
                  images, and everyday calculations.
                </p>

                <div className="hero-cta-row">
                  <a href="#tools" className="cta-primary">
                    <span>Explore {liveTools.length} Working Tools</span>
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

                {/* Global Local Search with Live Suggestions & Keyboard Navigation */}
                <div className="search-wrapper" style={{ position: "relative" }}>
                  <div className="search-box">
                    <Icon name="search" size={19} className="search-icon" />
                    <input
                      type="text"
                      placeholder='Search by task or name... e.g. "reduce pdf size", "salary slip", "make qr"'
                      value={search}
                      onFocus={() => setSearchFocused(true)}
                      onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                      onKeyDown={handleSearchKeyDown}
                      onChange={(e) => {
                        setSearch(e.target.value);
                        setHighlightIdx(-1);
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

                  {searchFocused && searchSuggestionsList.length > 0 && (
                    <div className="search-dropdown" role="listbox">
                      {searchSuggestionsList.map((item, idx) => (
                        <button
                          key={item.id}
                          type="button"
                          className={idx === highlightIdx ? "active" : ""}
                          onMouseDown={() => openTool(item)}
                        >
                          <strong>{item.name}</strong>
                          <span>{item.category}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="search-suggestions">
                    <span>Try:</span>
                    {QUICK_SUGGESTIONS.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => {
                          setSearch(s);
                          setActiveCategory("All Tools");
                        }}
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

            {/* STATS BENTO */}
            <RevealSection>
              <section className="stats-bento">
                <div className="stat-pill">
                  <strong className="grad-cyan">{liveTools.length}</strong>
                  <span>Verified Working Tools</span>
                </div>
                <div className="stat-pill">
                  <strong className="grad-coral">{CATEGORIES.length - 1}</strong>
                  <span>Practical Categories</span>
                </div>
                <div className="stat-pill">
                  <strong className="grad-violet">0 KB</strong>
                  <span>Uploaded to Servers</span>
                </div>
                <div className="stat-pill">
                  <strong className="grad-emerald">100%</strong>
                  <span>Free Everyday Access</span>
                </div>
              </section>
            </RevealSection>

            {/* RECENTLY USED TOOLS (LOCAL BROWSER STORAGE WITH USER CONTROL) */}
            {recentTools.length > 0 && !search && (
              <RevealSection>
                <section className="bento-section" style={{ paddingBottom: 0 }}>
                  <div className="trending-strip">
                    <div className="trending-label">
                      <Icon name="zap" size={15} />
                      <span>Recently Used</span>
                    </div>
                    <div className="trending-pills">
                      {recentTools.map((tool) => {
                        const theme = CATEGORY_THEMES[tool.category] || CATEGORY_THEMES["PDF & Documents"];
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
                    <button type="button" className="pdf-clear-btn" onClick={clearRecentTools}>
                      Clear History
                    </button>
                  </div>
                </section>
              </RevealSection>
            )}

            {/* 5. MOST USED DAILY TOOLS */}
            {!search && activeCategory === "All Tools" && (
              <RevealSection>
                <section className="bento-section" id="daily">
                  <div className="section-heading">
                    <div>
                      <span className="eyebrow">
                        <Icon name="sparkles" size={13} /> MOST USED DAILY TOOLS
                      </span>
                      <h2>Popular Everyday Tools</h2>
                      <p>Fast solutions people rely on every day.</p>
                    </div>
                  </div>

                  <div className="bento-grid">
                    {mostUsedDaily.slice(0, 5).map((tool, index) => {
                      const theme = CATEGORY_THEMES[tool.category] || CATEGORY_THEMES["PDF & Documents"];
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
                              {index === 0 ? "★ Most Popular" : "Daily Essential"}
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
                </section>
              </RevealSection>
            )}

            {/* 6. EXPLORE CATEGORIES BENTO */}
            {!search && activeCategory === "All Tools" && (
              <RevealSection>
                <section className="bento-section" id="categories">
                  <div className="section-heading">
                    <div>
                      <span className="eyebrow">EXPLORE CATEGORIES</span>
                      <h2>Browse by Workflow</h2>
                      <p>Jump straight to your area of work.</p>
                    </div>
                  </div>
                  <div className="cat-bento-grid">
                    {CATEGORIES.slice(1).map((cat) => {
                      const theme = CATEGORY_THEMES[cat] || CATEGORY_THEMES["PDF & Documents"];
                      const count = TOOLS_REGISTRY.filter((t) => t.category === cat && t.status === "live").length;
                      return (
                        <a
                          key={cat}
                          href="#tools"
                          className="cat-bento-tile"
                          style={{
                            "--card-accent": theme.accent,
                            "--card-accent-2": theme.accent2,
                            "--card-glow": theme.glow,
                          }}
                          onClick={() => {
                            setActiveCategory(cat);
                            setSearch("");
                          }}
                        >
                          <div className="tool-icon-box" style={{ width: 40, height: 40 }}>
                            <Icon name={cat} size={19} />
                          </div>
                          <div>
                            <strong>{cat}</strong>
                            <span>{count} live tools</span>
                          </div>
                        </a>
                      );
                    })}
                  </div>
                </section>
              </RevealSection>
            )}

            {/* 7 & 8. CURATED SECTIONS FOR STUDENTS AND OFFICE/HR/BUSINESS */}
            {!search && activeCategory === "All Tools" && (
              <RevealSection>
                <section className="bento-section" id="office-hr">
                  <div className="audience-grid">
                    <div className="audience-box">
                      <span className="eyebrow">🎓 FOR STUDENTS &amp; STUDY</span>
                      <h3>Student Essentials</h3>
                      <div className="trending-pills">
                        {studentTools.map((t) => (
                          <button key={t.id} type="button" className="trending-pill" style={{ "--card-accent": "#06b6d4" }} onClick={() => openTool(t)}>
                            <span className="tp-dot" /><span>{t.name}</span><Icon name="arrowRight" size={13} />
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="audience-box">
                      <span className="eyebrow">💼 OFFICE, HR &amp; BUSINESS</span>
                      <h3>Office &amp; Payroll Suite</h3>
                      <div className="trending-pills">
                        {officeBusinessTools.map((t) => (
                          <button key={t.id} type="button" className="trending-pill" style={{ "--card-accent": "#8b5cf6" }} onClick={() => openTool(t)}>
                            <span className="tp-dot" /><span>{t.name}</span><Icon name="arrowRight" size={13} />
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </section>
              </RevealSection>
            )}

            {/* 9 & 10. ALL TOOLS DIRECTORY */}
            <section className="tools-section" id="tools">
              <div className="section-heading">
                <div>
                  <span className="eyebrow">COMPLETE TOOLKIT</span>
                  <h2>All Tools</h2>
                  <p>Every live tool runs privately on your device.</p>
                </div>
                <span className="tool-count">{filteredTools.length} Tools</span>
              </div>

              <div className="categories">
                {CATEGORIES.map((category) => {
                  const theme = CATEGORY_THEMES[category];
                  return (
                    <button
                      key={category}
                      className={activeCategory === category ? "category active" : "category"}
                      style={
                        theme
                          ? { "--cat-accent": theme.accent, "--cat-accent-2": theme.accent2 }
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
                    const theme = CATEGORY_THEMES[tool.category] || CATEGORY_THEMES["PDF & Documents"];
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
                    <h3>No tools found for "{search}"</h3>
                    <p>Try popular tasks like "PDF Compressor", "Salary Slip Generator", or "QR Code Generator".</p>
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

            {/* 11. PRIVACY-FIRST EXPLANATION */}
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
                    <div className="tool-icon-box"><Icon name="zap" size={22} /></div>
                    <strong>Instant Local Speed</strong>
                    <span>Zero upload waiting time on desktop or mobile</span>
                  </div>
                  <div className="benefit-card" style={{ "--card-accent": "#8b5cf6" }}>
                    <div className="tool-icon-box"><Icon name="lock" size={22} /></div>
                    <strong>Privacy by Design</strong>
                    <span>Processed locally via WebAssembly, Canvas &amp; Web Crypto</span>
                  </div>
                  <div className="benefit-card" style={{ "--card-accent": "#fb7185" }}>
                    <div className="tool-icon-box"><Icon name="shield" size={22} /></div>
                    <strong>Security Hardened</strong>
                    <span>Strict CSP, HTTPS headers, and zero behavioral tracking</span>
                  </div>
                </div>
              </section>
            </RevealSection>

            {/* 12. FAQ SECTION */}
            <RevealSection>
              <section className="bento-section" style={{ paddingBottom: 56 }}>
                <div className="section-heading">
                  <div>
                    <span className="eyebrow">HELP &amp; TRANSPARENCY</span>
                    <h2>Frequently Asked Questions</h2>
                  </div>
                </div>
                <div className="faq-list">
                  {FAQ_ITEMS.map((item, idx) => (
                    <div key={item.q} className="faq-item">
                      <button
                        type="button"
                        className="faq-trigger"
                        aria-expanded={openFaq === idx}
                        onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
                      >
                        <strong>{item.q}</strong>
                        <span>{openFaq === idx ? "−" : "+"}</span>
                      </button>
                      {openFaq === idx && <p className="faq-answer">{item.a}</p>}
                    </div>
                  ))}
                </div>
              </section>
            </RevealSection>
          </main>
        )}
      </Suspense>

      {/* 13. PREMIUM FOOTER */}
      <footer className="footer">
        <a className="logo" href="#home" onClick={(e) => { e.preventDefault(); goHome(); }}>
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
