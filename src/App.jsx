
import { useState } from "react";
import "./App.css";
import PDFTools from "./tools/PDFTools";
import PDFToWordTool from "./tools/PDFToWordTool";
import ImageTools from "./tools/ImageTools";
import ExcelTools from "./tools/ExcelTools";
import TextTools from "./tools/TextTools";
import CalculatorTools from "./tools/CalculatorTools";
import DeveloperTools from "./tools/DeveloperTools";
import { SUPPORTED_PDF_TOOLS } from "./tools/pdfHelpers";

const tools = [
  { name: "PDF Merger", category: "PDF Tools", icon: "📄", description: "Combine multiple PDF files into one." },
  { name: "PDF Splitter", category: "PDF Tools", icon: "✂️", description: "Extract page ranges into separate PDFs." },
  { name: "Images to PDF", category: "PDF Tools", icon: "🖼️", description: "Convert JPG and PNG images into one PDF." },
  { name: "PDF Compressor", category: "PDF Tools", icon: "🗜️", description: "Reduce PDF file size easily." },
  { name: "PDF to Word", category: "PDF Tools", icon: "📝", description: "Convert PDF documents into Word." },
  { name: "Image Compressor", category: "Image Tools", icon: "🖼️", description: "Compress images without losing quality." },
  { name: "JPG to PNG", category: "Image Tools", icon: "🌄", description: "Convert JPG images into PNG format." },
  { name: "Image Resizer", category: "Image Tools", icon: "📐", description: "Resize images to your desired size." },
  { name: "Excel to CSV", category: "Excel Tools", icon: "📊", description: "Convert Excel spreadsheets into CSV." },
  { name: "CSV to Excel", category: "Excel Tools", icon: "📈", description: "Convert CSV files into Excel format." },
  { name: "Word Counter", category: "Text Tools", icon: "🔤", description: "Count words and characters instantly." },
  { name: "Case Converter", category: "Text Tools", icon: "🔠", description: "Change text to uppercase or lowercase." },
  { name: "Age Calculator", category: "Calculators", icon: "🎂", description: "Calculate your exact age." },
  { name: "Percentage Calculator", category: "Calculators", icon: "％", description: "Calculate percentages quickly." },
  { name: "EMI Calculator", category: "Calculators", icon: "💰", description: "Calculate your monthly loan EMI." },
  { name: "GST Calculator", category: "Calculators", icon: "🧾", description: "Calculate GST amounts easily." },
  { name: "JSON Formatter", category: "Developer Tools", icon: "💻", description: "Format and organize JSON data." },
  { name: "Base64 Converter", category: "Developer Tools", icon: "⚙️", description: "Encode and decode Base64 text." }
];

const categories = [
  "All Tools",
  "PDF Tools",
  "Image Tools",
  "Excel Tools",
  "Text Tools",
  "Calculators",
  "Developer Tools"
];

function App() {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All Tools");
  const [darkMode, setDarkMode] = useState(false);
  const [activeTool, setActiveTool] = useState(null);

  const openTool = (toolName) => {
    setActiveTool(toolName);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const renderActiveTool = () => {
    if (SUPPORTED_PDF_TOOLS.includes(activeTool)) {
      return (
        <PDFTools
          key={activeTool}
          toolName={activeTool}
          onBack={() => setActiveTool(null)}
        />
      );
    }
    if (activeTool === "PDF to Word") {
      return <PDFToWordTool key={activeTool} onBack={() => setActiveTool(null)} />;
    }
    if (["Image Compressor", "JPG to PNG", "Image Resizer"].includes(activeTool)) {
      return (
        <ImageTools
          key={activeTool}
          toolName={activeTool}
          onBack={() => setActiveTool(null)}
        />
      );
    }
    if (["Excel to CSV", "CSV to Excel"].includes(activeTool)) {
      return (
        <ExcelTools
          key={activeTool}
          toolName={activeTool}
          onBack={() => setActiveTool(null)}
        />
      );
    }
    if (["Word Counter", "Case Converter"].includes(activeTool)) {
      return (
        <TextTools
          key={activeTool}
          toolName={activeTool}
          onBack={() => setActiveTool(null)}
        />
      );
    }
    if (
      [
        "Age Calculator",
        "Percentage Calculator",
        "EMI Calculator",
        "GST Calculator",
      ].includes(activeTool)
    ) {
      return (
        <CalculatorTools
          key={activeTool}
          toolName={activeTool}
          onBack={() => setActiveTool(null)}
        />
      );
    }
    if (["JSON Formatter", "Base64 Converter"].includes(activeTool)) {
      return (
        <DeveloperTools
          key={activeTool}
          toolName={activeTool}
          onBack={() => setActiveTool(null)}
        />
      );
    }
    return null;
  };
  const filteredTools = tools.filter((tool) => {
    const matchesSearch =
      tool.name.toLowerCase().includes(search.toLowerCase()) ||
      tool.description.toLowerCase().includes(search.toLowerCase());

    const matchesCategory =
      activeCategory === "All Tools" ||
      tool.category === activeCategory;

    return matchesSearch && matchesCategory;
  });

  return (
    <div className={darkMode ? "app dark" : "app"}>
      <header className="navbar">
        <a className="logo" href="#" onClick={() => setActiveTool(null)}>
          <span className="logo-icon">P</span>
          PARTH <span>TOOLS</span>
        </a>

        <nav>
          <a href="#home" onClick={() => setActiveTool(null)}>Home</a>
          <a href="#tools" onClick={() => setActiveTool(null)}>All Tools</a>
          <a href="#categories" onClick={() => setActiveTool(null)}>Categories</a>
          <a href="#about" onClick={() => setActiveTool(null)}>About</a>
        </nav>

        <button
          className="theme-btn"
          onClick={() => setDarkMode(!darkMode)}
          aria-label="Toggle dark mode"
        >
          {darkMode ? "☀️" : "🌙"}
        </button>
      </header>

      {activeTool ? (
        renderActiveTool()
      ) : (
      <main>
        <section className="hero" id="home">
          <div className="hero-badge">✦ FREE ONLINE TOOLS FOR EVERYONE</div>

          <h1>
            All Your Tools.
            <br />
            <span>One Simple Place.</span>
          </h1>

          <p>
            Powerful, easy-to-use online tools to make your everyday work
            faster, smarter and simpler.
          </p>

          <div className="search-box">
            <span>🔍</span>
            <input
              type="text"
              placeholder="Search for a tool... PDF, Excel, Image, Calculator"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setActiveCategory("All Tools");
              }}
            />
            {search && (
              <button onClick={() => setSearch("")}>✕</button>
            )}
          </div>

          <div className="hero-note">
            ✓ 100% Free to Start <span>•</span> ✓ Easy to Use <span>•</span> ✓ No Installation
          </div>
        </section>

        <section className="stats">
          <div><strong>16+</strong><span>Online Tools</span></div>
          <div><strong>7</strong><span>Categories</span></div>
          <div><strong>100%</strong><span>Easy to Use</span></div>
        </section>

        <section className="tools-section" id="tools">
          <div className="section-heading">
            <div>
              <span className="eyebrow">EXPLORE OUR COLLECTION</span>
              <h2>Discover Our Tools</h2>
              <p>Everything you need, just one click away.</p>
            </div>
            <span className="tool-count">{filteredTools.length} Tools</span>
          </div>

          <div className="categories" id="categories">
            {categories.map((category) => (
              <button
                key={category}
                className={activeCategory === category ? "category active" : "category"}
                onClick={() => {
                  setActiveCategory(category);
                  setSearch("");
                }}
              >
                {category}
              </button>
            ))}
          </div>

          <div className="tools-grid">
            {filteredTools.length > 0 ? (
              filteredTools.map((tool) => (
                <article className="tool-card" key={tool.name}>
                  <div className="tool-icon">{tool.icon}</div>
                  <span className="tool-category">{tool.category}</span>
                  <h3>{tool.name}</h3>
                  <p>{tool.description}</p>
                  <button
                    className="open-tool"
                    onClick={() => openTool(tool.name)}
                  >
                    Open Tool <span>→</span>
                  </button>
                </article>
              ))
            ) : (
              <div className="no-results">
                <span>🔎</span>
                <h3>No tools found</h3>
                <p>Try searching with a different keyword.</p>
                <button onClick={() => {
                  setSearch("");
                  setActiveCategory("All Tools");
                }}>
                  Show All Tools
                </button>
              </div>
            )}
          </div>
        </section>

        <section className="about-section" id="about">
          <span className="eyebrow">WHY PARTH TOOLS?</span>
          <h2>Simple Tools. Smarter Work.</h2>
          <p>
            Our mission is to make useful digital tools accessible to everyone.
            No complicated software, just simple online solutions.
          </p>
          <div className="benefits">
            <div>⚡ <strong>Fast & Simple</strong><span>Easy online experience</span></div>
            <div>🔒 <strong>Privacy Focused</strong><span>Your files stay yours</span></div>
            <div>📱 <strong>Works Everywhere</strong><span>Desktop, tablet and mobile</span></div>
          </div>
        </section>
      </main>
      )}

      <footer className="footer">
        <a className="logo" href="#home">
          <span className="logo-icon">P</span>
          PARTH <span>TOOLS</span>
        </a>
        <p>Free online tools for your everyday needs.</p>
        <span>© {new Date().getFullYear()} PARTH TOOLS. All rights reserved.</span>
      </footer>
    </div>
  );
}

export default App;
