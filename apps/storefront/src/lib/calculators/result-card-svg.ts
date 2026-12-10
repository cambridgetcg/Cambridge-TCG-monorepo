/**
 * Pure deterministic 16:9 SVG generator for Tier 1 calculator result cards.
 *
 * Matches the Obsidian Dark (#080c12) & Precision Swiss Light (#f4f7fb)
 * visual design language of /infographics. Self-contained XML with zero
 * external images/fonts so client-side SVG-to-Canvas PNG export works cleanly
 * without CORS tainting or transmitting user inputs to a server.
 */

export type ResultCardTheme = "dark" | "light";

export interface ResultCardKpi {
  label: string;
  value: string;
  sublabel?: string;
  accent?: boolean;
}

export interface ResultCardRow {
  label: string;
  value: string;
  /** Optional 0–100 fill bar width to visualize shares or probabilities. */
  barPct?: number;
}

export interface ResultCardSpec {
  filenameStem: string;
  kicker: string;
  title: string;
  subtitle: string;
  accentHex: string;
  kpis: readonly ResultCardKpi[];
  rows: readonly ResultCardRow[];
  basisLine: string;
  routePath: string;
}

interface Palette {
  bg: string;
  panel: string;
  panelBorder: string;
  grid: string;
  ink: string;
  inkMuted: string;
  inkFaint: string;
  barTrack: string;
  accent: string;
}

function paletteFor(theme: ResultCardTheme, accentHex: string): Palette {
  if (theme === "light") {
    return {
      bg: "#f4f7fb",
      panel: "#ffffff",
      panelBorder: "#d5e0ec",
      grid: "#cbd5e1",
      ink: "#0b1320",
      inkMuted: "#475569",
      inkFaint: "#64748b",
      barTrack: "#e2e8f0",
      accent: accentHex === "#5cd1ff" ? "#0369a1" : accentHex === "#34d399" ? "#047857" : accentHex === "#f5b942" ? "#b45309" : "#6d28d9",
    };
  }
  return {
    bg: "#080c12",
    panel: "#0f1622",
    panelBorder: "#243449",
    grid: "#243449",
    ink: "#eef4fb",
    inkMuted: "#a4b5c9",
    inkFaint: "#6e829c",
    barTrack: "#182334",
    accent: accentHex,
  };
}

export function escapeXml(raw: string): string {
  return raw
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function truncate(text: string, max: number): string {
  return text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`;
}

export function renderResultCardSvg(
  spec: ResultCardSpec,
  theme: ResultCardTheme = "dark",
): string {
  const W = 1200;
  const H = 675;
  const p = paletteFor(theme, spec.accentHex);

  const kpis = spec.kpis.slice(0, 4);
  const rows = spec.rows.slice(0, 6);

  const kpiCount = Math.max(1, kpis.length);
  const kpiGap = 16;
  const contentW = W - 96;
  const kpiW = (contentW - kpiGap * (kpiCount - 1)) / kpiCount;

  const kpiMarkup = kpis
    .map((kpi, idx) => {
      const x = 48 + idx * (kpiW + kpiGap);
      const y = 176;
      const border = kpi.accent ? p.accent : p.panelBorder;
      const valColor = kpi.accent ? p.accent : p.ink;
      return `
  <g transform="translate(${x.toFixed(1)}, ${y})">
    <rect width="${kpiW.toFixed(1)}" height="114" rx="10" fill="${p.panel}" stroke="${border}" stroke-width="${kpi.accent ? "1.6" : "1"}" />
    <text x="18" y="29" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11" font-weight="700" letter-spacing="1.4" fill="${p.inkFaint}">${escapeXml(truncate(kpi.label.toUpperCase(), 30))}</text>
    <text x="18" y="72" font-family="ui-sans-serif, system-ui, -apple-system, sans-serif" font-size="30" font-weight="700" fill="${valColor}">${escapeXml(truncate(kpi.value, 22))}</text>
    ${
      kpi.sublabel
        ? `<text x="18" y="96" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="12" fill="${p.inkMuted}">${escapeXml(truncate(kpi.sublabel, 34))}</text>`
        : ""
    }
  </g>`;
    })
    .join("");

  const rowStartY = 326;
  const rowStep = rows.length > 5 ? 43 : 48;
  const rowMarkup = rows
    .map((row, idx) => {
      const y = rowStartY + idx * rowStep;
      const hasBar = typeof row.barPct === "number" && Number.isFinite(row.barPct);
      const clamped = hasBar ? Math.max(0, Math.min(100, row.barPct!)) : 0;
      const barW = 360;
      return `
  <g transform="translate(68, ${y})">
    <text x="0" y="18" font-family="ui-sans-serif, system-ui, -apple-system, sans-serif" font-size="15" font-weight="600" fill="${p.ink}">${escapeXml(truncate(row.label, 42))}</text>
    ${
      hasBar
        ? `<rect x="420" y="7" width="${barW}" height="12" rx="6" fill="${p.barTrack}" />
    <rect x="420" y="7" width="${Math.max(4, (barW * clamped) / 100).toFixed(1)}" height="12" rx="6" fill="${p.accent}" opacity="0.88" />`
        : `<line x1="420" y1="14" x2="780" y2="14" stroke="${p.panelBorder}" stroke-dasharray="3 4" stroke-width="1" />`
    }
    <text x="1064" y="19" text-anchor="end" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="15" font-weight="700" fill="${p.ink}">${escapeXml(truncate(row.value, 32))}</text>
  </g>`;
    })
    .join("");

  const tableHeight = Math.max(120, rows.length * rowStep + 26);

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-labelledby="rc-title rc-desc">
  <title id="rc-title">${escapeXml(spec.title)} — Cambridge TCG</title>
  <desc id="rc-desc">${escapeXml(spec.subtitle)} ${escapeXml(spec.basisLine)}</desc>
  <defs>
    <pattern id="rc-grid" width="28" height="28" patternUnits="userSpaceOnUse">
      <path d="M 28 0 L 0 0 0 28" fill="none" stroke="${p.grid}" stroke-width="0.7" opacity="${theme === "dark" ? "0.22" : "0.45"}" />
    </pattern>
  </defs>

  <rect width="${W}" height="${H}" fill="${p.bg}" />
  <rect width="${W}" height="${H}" fill="url(#rc-grid)" />

  <!-- Technical corner frame -->
  <rect x="18" y="18" width="${W - 36}" height="${H - 36}" rx="14" fill="none" stroke="${p.panelBorder}" stroke-width="1.2" />
  <path d="M 18 42 L 18 18 L 42 18 M ${W - 42} 18 L ${W - 18} 18 L ${W - 18} 42 M 18 ${H - 42} L 18 ${H - 18} L 42 ${H - 18} M ${W - 42} ${H - 18} L ${W - 18} ${H - 18} L ${W - 18} ${H - 42}" fill="none" stroke="${p.accent}" stroke-width="2" />

  <!-- Header -->
  <g transform="translate(48, 46)">
    <rect x="0" y="0" width="7" height="24" rx="2" fill="${p.accent}" />
    <text x="18" y="17" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="12" font-weight="700" letter-spacing="2" fill="${p.accent}">${escapeXml(truncate(spec.kicker.toUpperCase(), 58))}</text>
    <g transform="translate(888, -2)">
      <rect x="0" y="0" width="216" height="28" rx="6" fill="${p.panel}" stroke="${p.panelBorder}" stroke-width="1" />
      <circle cx="16" cy="14" r="4" fill="${p.accent}" />
      <text x="30" y="18" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11" font-weight="700" letter-spacing="1.4" fill="${p.ink}">CAMBRIDGETCG.COM</text>
    </g>
    <text x="0" y="68" font-family="ui-sans-serif, system-ui, -apple-system, sans-serif" font-size="34" font-weight="700" fill="${p.ink}">${escapeXml(truncate(spec.title, 62))}</text>
    <text x="0" y="96" font-family="ui-sans-serif, system-ui, -apple-system, sans-serif" font-size="16" fill="${p.inkMuted}">${escapeXml(truncate(spec.subtitle, 108))}</text>
  </g>

  <!-- KPI Row -->
  ${kpiMarkup}

  <!-- Breakdown panel -->
  <rect x="48" y="308" width="${contentW}" height="${tableHeight}" rx="10" fill="${p.panel}" stroke="${p.panelBorder}" stroke-width="1" />
  ${rowMarkup}

  <!-- Footer provenance -->
  <line x1="48" y1="${H - 54}" x2="${W - 48}" y2="${H - 54}" stroke="${p.panelBorder}" stroke-width="1" />
  <text x="48" y="${H - 30}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11.5" fill="${p.inkFaint}">${escapeXml(truncate(spec.basisLine, 108))}</text>
  <text x="${W - 48}" y="${H - 30}" text-anchor="end" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11.5" font-weight="700" fill="${p.accent}">cambridgetcg.com${escapeXml(spec.routePath)}</text>
</svg>`;
}

export function resultCardDataUri(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
