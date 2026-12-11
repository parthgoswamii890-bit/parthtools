export function Icon({ name, size = 20, className = "" }) {
  const props = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.85,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    className,
    "aria-hidden": true,
  };

  switch (name) {
    case "pdf":
    case "PDF Tools":
      return (
        <svg {...props}>
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <path d="M9 15h6" />
          <path d="M9 11h3" />
        </svg>
      );
    case "image":
    case "Image Tools":
      return (
        <svg {...props}>
          <rect x="3" y="3" width="18" height="18" rx="3" />
          <circle cx="8.5" cy="8.5" r="1.5" />
          <polyline points="21 15 16 10 5 21" />
        </svg>
      );
    case "excel":
    case "Excel & CSV Tools":
      return (
        <svg {...props}>
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <path d="M3 9h18" />
          <path d="M3 15h18" />
          <path d="M9 3v18" />
        </svg>
      );
    case "doc":
    case "Word & Documents":
      return (
        <svg {...props}>
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="8" y1="13" x2="16" y2="13" />
          <line x1="8" y1="17" x2="13" y2="17" />
        </svg>
      );
    case "media":
    case "Video & Audio Tools":
      return (
        <svg {...props}>
          <polygon points="23 7 16 12 23 17 23 7" />
          <rect x="1" y="5" width="15" height="14" rx="2" />
        </svg>
      );
    case "dev":
    case "Developer Tools":
      return (
        <svg {...props}>
          <polyline points="16 18 22 12 16 6" />
          <polyline points="8 6 2 12 8 18" />
        </svg>
      );
    case "seo":
    case "SEO & Website Tools":
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="10" />
          <line x1="2" y1="12" x2="22" y2="12" />
          <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
        </svg>
      );
    case "text":
    case "Text & Language Tools":
      return (
        <svg {...props}>
          <polyline points="4 7 4 4 20 4 20 7" />
          <line x1="9" y1="20" x2="15" y2="20" />
          <line x1="12" y1="4" x2="12" y2="20" />
        </svg>
      );
    case "calc":
    case "Calculators & Converters":
      return (
        <svg {...props}>
          <rect x="4" y="2" width="16" height="20" rx="2" />
          <line x1="8" y1="6" x2="16" y2="6" />
          <line x1="8" y1="12" x2="10" y2="12" />
          <line x1="14" y1="12" x2="16" y2="12" />
          <line x1="8" y1="16" x2="10" y2="16" />
          <line x1="14" y1="16" x2="16" y2="16" />
        </svg>
      );
    case "qr":
    case "QR & Barcode Tools":
      return (
        <svg {...props}>
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" />
          <path d="M14 14h3v3h-3z" />
          <path d="M19 19h2v2h-2z" />
          <path d="M19 14v2" />
          <path d="M14 20h2" />
        </svg>
      );
    case "shield":
    case "Security & Privacy Tools":
      return (
        <svg {...props}>
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      );
    case "office":
    case "Office & Productivity Tools":
      return (
        <svg {...props}>
          <rect x="2" y="7" width="20" height="14" rx="2" />
          <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
        </svg>
      );
    case "search":
      return (
        <svg {...props}>
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
      );
    case "sparkles":
      return (
        <svg {...props}>
          <path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z" />
        </svg>
      );
    case "sun":
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
        </svg>
      );
    case "moon":
      return (
        <svg {...props}>
          <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
        </svg>
      );
    case "menu":
      return (
        <svg {...props}>
          <line x1="3" y1="6" x2="21" y2="6" />
          <line x1="3" y1="12" x2="21" y2="12" />
          <line x1="3" y1="18" x2="21" y2="18" />
        </svg>
      );
    case "close":
      return (
        <svg {...props}>
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      );
    case "arrowRight":
      return (
        <svg {...props}>
          <line x1="5" y1="12" x2="19" y2="12" />
          <polyline points="12 5 19 12 12 19" />
        </svg>
      );
    case "zap":
      return (
        <svg {...props}>
          <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
        </svg>
      );
    case "lock":
      return (
        <svg {...props}>
          <rect x="3" y="11" width="18" height="11" rx="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
      );
    default:
      return (
        <svg {...props}>
          <rect x="4" y="4" width="16" height="16" rx="3" />
          <path d="M9 12h6" />
        </svg>
      );
  }
}

export const CATEGORY_THEMES = {
  "PDF Tools": {
    accent: "#fb7185",
    accent2: "#f97316",
    glow: "rgba(251, 113, 133, 0.24)",
  },
  "Image Tools": {
    accent: "#06b6d4",
    accent2: "#3b82f6",
    glow: "rgba(6, 182, 212, 0.24)",
  },
  "Excel & CSV Tools": {
    accent: "#10b981",
    accent2: "#14b8a6",
    glow: "rgba(16, 185, 129, 0.24)",
  },
  "Word & Documents": {
    accent: "#3b82f6",
    accent2: "#6366f1",
    glow: "rgba(59, 130, 246, 0.24)",
  },
  "Video & Audio Tools": {
    accent: "#ec4899",
    accent2: "#8b5cf6",
    glow: "rgba(236, 72, 153, 0.24)",
  },
  "Developer Tools": {
    accent: "#8b5cf6",
    accent2: "#38bdf8",
    glow: "rgba(139, 92, 246, 0.24)",
  },
  "SEO & Website Tools": {
    accent: "#f97316",
    accent2: "#f59e0b",
    glow: "rgba(249, 115, 22, 0.24)",
  },
  "Text & Language Tools": {
    accent: "#2dd4bf",
    accent2: "#06b6d4",
    glow: "rgba(45, 212, 191, 0.24)",
  },
  "Calculators & Converters": {
    accent: "#a855f7",
    accent2: "#ec4899",
    glow: "rgba(168, 85, 247, 0.24)",
  },
  "QR & Barcode Tools": {
    accent: "#22d3ee",
    accent2: "#34d399",
    glow: "rgba(34, 211, 238, 0.24)",
  },
  "Security & Privacy Tools": {
    accent: "#06b6d4",
    accent2: "#7c3aed",
    glow: "rgba(124, 58, 237, 0.24)",
  },
  "Office & Productivity Tools": {
    accent: "#f43f5e",
    accent2: "#8b5cf6",
    glow: "rgba(244, 63, 94, 0.24)",
  },
};
