/**
 * Pure deterministic vector SVG renderer for Cambridge TCG infographics.
 *
 * Generates publication-ready standalone SVGs across 3 social/web aspect ratios
 * (16x9, 4x5, 9x16) and 2 themes (Obsidian Dark & Precision Swiss Light).
 * Uses strictly verified Cambridge TCG data and never embeds copyrighted
 * publisher card artwork so exported social graphics always obey /legal/card-images.
 */

import {
  INFOGRAPHIC_ASPECTS,
  type InfographicAspect,
  type InfographicLiveContext,
  type InfographicSlug,
  type InfographicTheme,
} from "./types";
import {
  disclosureBreakdown,
  getInfographicBySlug,
  registeredGameTotal,
} from "./catalog";
import type { Currency } from "@/lib/fx/rates";

interface ThemePalette {
  bg: string;
  surface: string;
  subtle: string;
  elevated: string;
  border: string;
  borderStrong: string;
  ink: string;
  muted: string;
  faint: string;
  cyan: string;
  emerald: string;
  violet: string;
  amber: string;
  rose: string;
  gridOpacity: string;
}

const DARK_PALETTE: ThemePalette = {
  bg: "#080c12",
  surface: "#0f1622",
  subtle: "#151f2e",
  elevated: "#1b2738",
  border: "#27374d",
  borderStrong: "#56708e",
  ink: "#eef4fb",
  muted: "#b6c5d8",
  faint: "#8fa5be",
  cyan: "#5cd1ff",
  emerald: "#5eead4",
  violet: "#bda6ff",
  amber: "#ffd166",
  rose: "#ff99ac",
  gridOpacity: "0.22",
};

const LIGHT_PALETTE: ThemePalette = {
  bg: "#f4f7fb",
  surface: "#ffffff",
  subtle: "#e7eef6",
  elevated: "#f8fbff",
  border: "#c8d5e5",
  borderStrong: "#64748b",
  ink: "#0f172a",
  muted: "#334155",
  faint: "#475569",
  cyan: "#0369a1",
  emerald: "#047857",
  violet: "#5b21b6",
  amber: "#b45309",
  rose: "#be123c",
  gridOpacity: "0.35",
};

function esc(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function truncate(value: string, max: number): string {
  return value.length <= max ? value : `${value.slice(0, Math.max(0, max - 1))}…`;
}

function paletteFor(theme: InfographicTheme): ThemePalette {
  return theme === "light" ? LIGHT_PALETTE : DARK_PALETTE;
}

function formatFxRate(rate: number, code: Currency): string {
  if (!Number.isFinite(rate)) return "—";
  if (code === "JPY") return `¥${Math.round(rate).toLocaleString("en-GB")}`;
  const symbols: Record<Currency, string> = {
    GBP: "£",
    USD: "$",
    EUR: "€",
    JPY: "¥",
    HKD: "HK$",
    CHF: "CHF ",
  };
  return `${symbols[code]}${rate.toFixed(2)}`;
}

interface LayoutMetrics {
  w: number;
  h: number;
  pad: number;
  headerH: number;
  footerH: number;
  bodyY: number;
  bodyH: number;
  bodyW: number;
  isLandscape: boolean;
  isTall: boolean;
}

function layoutFor(aspect: InfographicAspect): LayoutMetrics {
  const { width: w, height: h } = INFOGRAPHIC_ASPECTS[aspect];
  const isLandscape = aspect === "16x9";
  const isTall = aspect === "9x16";
  const pad = isLandscape ? 56 : 52;
  const headerH = isLandscape ? 148 : isTall ? 210 : 184;
  const footerH = isLandscape ? 72 : 84;
  const bodyY = pad + headerH;
  const bodyH = h - bodyY - footerH - pad;
  const bodyW = w - pad * 2;
  return { w, h, pad, headerH, footerH, bodyY, bodyH, bodyW, isLandscape, isTall };
}

function renderChrome(
  slug: InfographicSlug,
  aspect: InfographicAspect,
  theme: InfographicTheme,
  ctx: InfographicLiveContext,
  bodySvg: string,
): string {
  const def = getInfographicBySlug(slug)!;
  const p = paletteFor(theme);
  const m = layoutFor(aspect);
  const accent = theme === "light" ? p.cyan : def.accentHex;
  const titleSize = m.isLandscape ? 42 : m.isTall ? 46 : 42;
  const subSize = m.isLandscape ? 18 : 20;
  const footerY = m.h - m.pad - m.footerH + 16;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${m.w} ${m.h}" width="${m.w}" height="${m.h}" role="img" aria-labelledby="infographic-title infographic-desc">
  <title id="infographic-title">${esc(def.title)} — Cambridge TCG Infographic</title>
  <desc id="infographic-desc">${esc(def.subtitle)} Data basis: ${esc(def.dataBasis)}</desc>
  <defs>
    <pattern id="grid-${slug}-${aspect}" width="32" height="32" patternUnits="userSpaceOnUse">
      <path d="M 32 0 L 0 0 0 32" fill="none" stroke="${p.border}" stroke-width="0.7" opacity="${p.gridOpacity}" />
    </pattern>
    <radialGradient id="glow-a-${slug}" cx="85%" cy="10%" r="55%">
      <stop offset="0%" stop-color="${accent}" stop-opacity="${theme === "dark" ? "0.18" : "0.10"}" />
      <stop offset="100%" stop-color="${accent}" stop-opacity="0" />
    </radialGradient>
    <radialGradient id="glow-b-${slug}" cx="12%" cy="90%" r="50%">
      <stop offset="0%" stop-color="${p.violet}" stop-opacity="${theme === "dark" ? "0.14" : "0.08"}" />
      <stop offset="100%" stop-color="${p.violet}" stop-opacity="0" />
    </radialGradient>
  </defs>

  <rect width="${m.w}" height="${m.h}" fill="${p.bg}" />
  <rect width="${m.w}" height="${m.h}" fill="url(#grid-${slug}-${aspect})" />
  <rect width="${m.w}" height="${m.h}" fill="url(#glow-a-${slug})" />
  <rect width="${m.w}" height="${m.h}" fill="url(#glow-b-${slug})" />

  <!-- Outer technical frame -->
  <rect x="20" y="20" width="${m.w - 40}" height="${m.h - 40}" rx="14" fill="none" stroke="${p.border}" stroke-width="1.2" />
  <path d="M 20 44 L 20 20 L 44 20 M ${m.w - 44} 20 L ${m.w - 20} 20 L ${m.w - 20} 44 M 20 ${m.h - 44} L 20 ${m.h - 20} L 44 ${m.h - 20} M ${m.w - 44} ${m.h - 20} L ${m.w - 20} ${m.h - 20} L ${m.w - 20} ${m.h - 44}" fill="none" stroke="${accent}" stroke-width="2" />

  <!-- Header -->
  <g transform="translate(${m.pad}, ${m.pad})">
    <rect x="0" y="0" width="8" height="28" rx="2" fill="${accent}" />
    <text x="20" y="20" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="14" font-weight="700" letter-spacing="2" fill="${accent}">${esc(def.kicker)}</text>
    <g transform="translate(${m.bodyW - 210}, 0)">
      <rect x="0" y="-2" width="210" height="32" rx="6" fill="${p.surface}" stroke="${p.border}" stroke-width="1" />
      <circle cx="18" cy="14" r="4" fill="${p.emerald}" />
      <text x="32" y="19" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="12" font-weight="600" fill="${p.muted}">CAMBRIDGETCG.COM</text>
    </g>
    <text x="0" y="${m.isLandscape ? 82 : 94}" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="${titleSize}" font-weight="700" letter-spacing="-1.2" fill="${p.ink}">${esc(def.title)}</text>
    <text x="0" y="${m.isLandscape ? 116 : 136}" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="${subSize}" fill="${p.muted}">${esc(truncate(def.subtitle, m.isLandscape ? 112 : 76))}</text>
    <line x1="0" y1="${m.headerH - 14}" x2="${m.bodyW}" y2="${m.headerH - 14}" stroke="${p.border}" stroke-width="1" />
  </g>

  <!-- Body Canvas -->
  <g transform="translate(${m.pad}, ${m.bodyY})">
    ${bodySvg}
  </g>

  <!-- Footer & Provenance -->
  <g transform="translate(${m.pad}, ${footerY})">
    <line x1="0" y1="-14" x2="${m.bodyW}" y2="-14" stroke="${p.border}" stroke-width="1" />
    <!-- Brand Mark -->
    <g transform="translate(0, 4) scale(1.1)" fill="${accent}">
      <path d="M5.75 0H19A3 3 0 0 1 22 3V20.25A0.75 0.75 0 0 1 20.5 20.25V3A1.5 1.5 0 0 0 19 1.5H5.75A0.75 0.75 0 0 1 5.75 0Z" />
      <path d="M3 5H14A3 3 0 0 1 17 8V23A3 3 0 0 1 14 26H3A3 3 0 0 1 0 23V8A3 3 0 0 1 3 5ZM3 7A1 1 0 0 0 2 8V23A1 1 0 0 0 3 24H14A1 1 0 0 0 15 23V8A1 1 0 0 0 14 7Z" />
      <path d="M8.5 10.625L12.25 15.5L8.5 20.375L4.75 15.5Z" />
    </g>
    <text x="38" y="20" font-family="system-ui, -apple-system, sans-serif" font-size="16" font-weight="700" fill="${p.ink}">Cambridge TCG</text>
    <text x="38" y="38" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="12" fill="${p.faint}">SOURCE: ${esc(truncate(def.dataBasis, m.isLandscape ? 88 : 54))}</text>
    <text x="${m.bodyW}" y="20" text-anchor="end" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="12" font-weight="600" fill="${p.muted}">RENDERED ${esc(ctx.generatedOn)} · ${aspect.toUpperCase()}</text>
    <text x="${m.bodyW}" y="38" text-anchor="end" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11" fill="${p.faint}">OPEN VISUAL · CAMBRIDGETCG.COM/INFOGRAPHICS</text>
  </g>
</svg>`;
}

function renderPullRateTransparency(m: LayoutMetrics, p: ThemePalette): string {
  const d = disclosureBreakdown();
  const statusColor = (s: "yes" | "partial" | "no") =>
    s === "yes" ? p.emerald : s === "partial" ? p.amber : p.rose;
  const statusLabel = (s: "yes" | "partial" | "no") =>
    s === "yes" ? "OFFICIAL ODDS" : s === "partial" ? "PARTIAL" : "NO ODDS";
  const barRatio = (s: "yes" | "partial" | "no") =>
    s === "yes" ? 1 : s === "partial" ? 0.48 : 0.12;

  if (m.isLandscape) {
    const leftW = 430;
    const rightX = leftW + 32;
    const rightW = m.bodyW - rightX;
    const rowH = Math.floor((m.bodyH - 44) / d.rows.length);

    const kpis = [
      { label: "PUBLISH FULL ODDS", val: `${d.full.length}`, sub: "WotC · LSS", color: p.emerald },
      { label: "PARTIAL DISCLOSURE", val: `${d.partial.length}`, sub: "FFG · Bushiroad · Konami", color: p.amber },
      { label: "PUBLISH ZERO ODDS", val: `${d.none.length}`, sub: "Bandai · TPCi · Ravensburger", color: p.rose },
    ];

    const leftCards = kpis
      .map((k, i) => {
        const y = i * 136;
        return `
        <rect x="0" y="${y}" width="${leftW}" height="120" rx="10" fill="${p.surface}" stroke="${p.border}" stroke-width="1" />
        <rect x="0" y="${y}" width="5" height="120" rx="2" fill="${k.color}" />
        <text x="24" y="${y + 32}" font-family="ui-monospace, monospace" font-size="12" font-weight="700" letter-spacing="1.2" fill="${k.color}">${k.label}</text>
        <text x="24" y="${y + 82}" font-family="ui-monospace, monospace" font-size="44" font-weight="700" fill="${p.ink}">${k.val}<tspan font-size="20" fill="${p.faint}"> / ${d.totalPublishers} publishers</tspan></text>
        <text x="24" y="${y + 106}" font-family="system-ui, sans-serif" font-size="14" fill="${p.muted}">${esc(k.sub)}</text>`;
      })
      .join("");

    const calloutY = 416;
    const callout = `
      <rect x="0" y="${calloutY}" width="${leftW}" height="${Math.max(120, m.bodyH - calloutY)}" rx="10" fill="${p.subtle}" stroke="${p.border}" stroke-width="1" />
      <text x="22" y="${calloutY + 32}" font-family="ui-monospace, monospace" font-size="12" font-weight="700" letter-spacing="1.2" fill="${p.cyan}">KEY FINDING · ${d.totalGames} GAMES AUDITED</text>
      <text x="22" y="${calloutY + 64}" font-family="system-ui, sans-serif" font-size="16" font-weight="600" fill="${p.ink}">8 of 13 tracked card games have</text>
      <text x="22" y="${calloutY + 88}" font-family="system-ui, sans-serif" font-size="16" font-weight="600" fill="${p.ink}">zero official pull-rate tables.</text>
      <text x="22" y="${calloutY + 118}" font-family="system-ui, sans-serif" font-size="13" fill="${p.muted}">Every community pull rate on Cambridge TCG</text>
      <text x="22" y="${calloutY + 138}" font-family="system-ui, sans-serif" font-size="13" fill="${p.muted}">carries its sample basis and confidence level.</text>`;

    const rows = d.rows
      .map((row, idx) => {
        const y = 44 + idx * rowH;
        const c = statusColor(row.publishes);
        const bw = Math.round(180 * barRatio(row.publishes));
        return `
        <rect x="0" y="${y}" width="${rightW}" height="${rowH - 8}" rx="8" fill="${p.surface}" stroke="${p.border}" stroke-width="1" />
        <text x="20" y="${y + 24}" font-family="system-ui, sans-serif" font-size="16" font-weight="700" fill="${p.ink}">${esc(row.publisher)}</text>
        <text x="20" y="${y + 44}" font-family="system-ui, sans-serif" font-size="13" fill="${p.muted}">${esc(truncate(row.games, 66))}</text>
        <rect x="${rightW - 320}" y="${y + 18}" width="180" height="12" rx="6" fill="${p.subtle}" />
        <rect x="${rightW - 320}" y="${y + 18}" width="${bw}" height="12" rx="6" fill="${c}" />
        <rect x="${rightW - 126}" y="${y + 12}" width="110" height="24" rx="5" fill="${p.subtle}" stroke="${c}" stroke-width="1" />
        <text x="${rightW - 71}" y="${y + 28}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${c}">${statusLabel(row.publishes)}</text>`;
      })
      .join("");

    return `
      ${leftCards}
      ${callout}
      <g transform="translate(${rightX}, 0)">
        <text x="0" y="22" font-family="ui-monospace, monospace" font-size="13" font-weight="700" letter-spacing="1.4" fill="${p.muted}">PUBLISHER DISCLOSURE MATRIX (VERIFIED ${d.asOf})</text>
        ${rows}
      </g>`;
  }

  // Vertical 4:5 or 9:16 layout
  const cardW = Math.floor((m.bodyW - 32) / 3);
  const kpiH = 136;
  const kpis = [
    { label: "OFFICIAL", val: String(d.full.length), sub: "WotC · LSS", color: p.emerald },
    { label: "PARTIAL", val: String(d.partial.length), sub: "FFG · Bushiroad · Konami", color: p.amber },
    { label: "NONE", val: String(d.none.length), sub: "Bandai · TPCi · Ravensburger", color: p.rose },
  ];
  const topStrip = kpis
    .map((k, i) => {
      const x = i * (cardW + 16);
      return `
      <rect x="${x}" y="0" width="${cardW}" height="${kpiH}" rx="10" fill="${p.surface}" stroke="${p.border}" stroke-width="1" />
      <rect x="${x}" y="0" width="${cardW}" height="5" rx="2" fill="${k.color}" />
      <text x="${x + 20}" y="34" font-family="ui-monospace, monospace" font-size="12" font-weight="700" letter-spacing="1.2" fill="${k.color}">${k.label}</text>
      <text x="${x + 20}" y="86" font-family="ui-monospace, monospace" font-size="48" font-weight="700" fill="${p.ink}">${k.val}</text>
      <text x="${x + 20}" y="114" font-family="system-ui, sans-serif" font-size="13" fill="${p.muted}">${esc(truncate(k.sub, 28))}</text>`;
    })
    .join("");

  const listY = kpiH + 44;
  const rowH = Math.floor((m.bodyH - listY - 12) / d.rows.length);
  const rows = d.rows
    .map((row, idx) => {
      const y = listY + idx * rowH;
      const c = statusColor(row.publishes);
      const bw = Math.round(160 * barRatio(row.publishes));
      return `
      <rect x="0" y="${y}" width="${m.bodyW}" height="${rowH - 12}" rx="10" fill="${p.surface}" stroke="${p.border}" stroke-width="1" />
      <text x="22" y="${y + 32}" font-family="system-ui, sans-serif" font-size="19" font-weight="700" fill="${p.ink}">${esc(row.publisher)}</text>
      <text x="22" y="${y + 58}" font-family="system-ui, sans-serif" font-size="14" fill="${p.muted}">${esc(truncate(row.games, 64))}</text>
      <rect x="${m.bodyW - 300}" y="${y + 24}" width="160" height="12" rx="6" fill="${p.subtle}" />
      <rect x="${m.bodyW - 300}" y="${y + 24}" width="${bw}" height="12" rx="6" fill="${c}" />
      <rect x="${m.bodyW - 124}" y="${y + 18}" width="106" height="26" rx="5" fill="${p.subtle}" stroke="${c}" stroke-width="1" />
      <text x="${m.bodyW - 71}" y="${y + 35}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="${c}">${statusLabel(row.publishes)}</text>`;
    })
    .join("");

  return `
    ${topStrip}
    <text x="0" y="${listY - 14}" font-family="ui-monospace, monospace" font-size="13" font-weight="700" letter-spacing="1.4" fill="${p.muted}">ALL ${d.totalPublishers} PUBLISHERS ACROSS ${d.totalGames} GAMES</text>
    ${rows}`;
}

function renderCrossMarketFxCorridor(
  m: LayoutMetrics,
  p: ThemePalette,
  ctx: InfographicLiveContext,
): string {
  const rates = ctx.fxRates.rates;
  const fxList: { code: Currency; label: string; color: string }[] = [
    { code: "JPY", label: "JP · Display", color: p.amber },
    { code: "USD", label: "US · TCGplayer", color: p.emerald },
    { code: "EUR", label: "EU · Cardmarket", color: p.cyan },
    { code: "HKD", label: "APAC · Display", color: p.violet },
    { code: "CHF", label: "CH · Display", color: p.rose },
  ];

  const isLive = ctx.derivedStatus === "live" && (ctx.derivedIndices.length > 0 || ctx.derivedPremiums.length > 0);
  const statusTag = isLive ? "DERIVED INDICES, EACH DATED" : "ECB LIVE FX · DERIVED INDICES STAGED";
  const statusColor = isLive ? p.emerald : p.amber;

  if (m.isLandscape) {
    // Top FX ticker row (5 cards)
    const fxW = Math.floor((m.bodyW - 64) / 5);
    const fxRow = fxList
      .map((item, i) => {
        const x = i * (fxW + 16);
        return `
        <rect x="${x}" y="0" width="${fxW}" height="104" rx="10" fill="${p.surface}" stroke="${p.border}" stroke-width="1" />
        <rect x="${x}" y="0" width="${fxW}" height="4" rx="2" fill="${item.color}" />
        <text x="${x + 18}" y="30" font-family="ui-monospace, monospace" font-size="12" font-weight="700" fill="${item.color}">£1 GBP → ${item.code}</text>
        <text x="${x + 18}" y="68" font-family="ui-monospace, monospace" font-size="30" font-weight="700" fill="${p.ink}">${esc(formatFxRate(rates[item.code], item.code))}</text>
        <text x="${x + 18}" y="90" font-family="system-ui, sans-serif" font-size="12" fill="${p.faint}">${esc(item.label)}</text>`;
      })
      .join("");

    // Left panel: Regional Corridor Diagram
    const panelY = 128;
    const panelH = m.bodyH - panelY;
    const leftW = 760;
    const rightX = leftW + 28;
    const rightW = m.bodyW - rightX;

    const corridor = `
      <rect x="0" y="${panelY}" width="${leftW}" height="${panelH}" rx="12" fill="${p.surface}" stroke="${p.border}" stroke-width="1" />
      <text x="24" y="${panelY + 34}" font-family="ui-monospace, monospace" font-size="13" font-weight="700" letter-spacing="1.4" fill="${p.cyan}">CROSS-MARKET LIQUIDITY CORRIDOR</text>
      <text x="${leftW - 24}" y="${panelY + 34}" text-anchor="end" font-family="ui-monospace, monospace" font-size="12" fill="${p.faint}">ECB FX AS OF ${esc(ctx.fxRates.as_of.slice(0, 10))} (${esc(ctx.fxRates.source)})</text>

      <!-- Optical corridor arcs -->
      <path d="M 140 ${panelY + 180} Q 380 ${panelY + 82} 620 ${panelY + 180}" fill="none" stroke="${p.cyan}" stroke-width="2.5" stroke-dasharray="6 5" />
      <path d="M 140 ${panelY + 215} Q 380 ${panelY + 290} 620 ${panelY + 215}" fill="none" stroke="${p.emerald}" stroke-width="2" opacity="0.8" />
      <path d="M 380 ${panelY + 145} L 380 ${panelY + 290}" fill="none" stroke="${p.violet}" stroke-width="2" stroke-dasharray="4 4" />

      <!-- Tokyo Node -->
      <rect x="34" y="${panelY + 125}" width="206" height="132" rx="10" fill="${p.elevated}" stroke="${p.amber}" stroke-width="1.5" />
      <text x="52" y="${panelY + 154}" font-family="ui-monospace, monospace" font-size="11" font-weight="700" fill="${p.amber}">REGION 01 · JAPAN</text>
      <text x="52" y="${panelY + 182}" font-family="system-ui, sans-serif" font-size="20" font-weight="700" fill="${p.ink}">CardRush JP</text>
      <text x="52" y="${panelY + 208}" font-family="ui-monospace, monospace" font-size="14" fill="${p.muted}">JPY → GBP via ECB</text>
      <text x="52" y="${panelY + 234}" font-family="system-ui, sans-serif" font-size="12" fill="${p.faint}">Collection stopped 27 Dec 2026</text>

      <!-- Europe / Cambridge Node -->
      <rect x="277" y="${panelY + 90}" width="206" height="132" rx="10" fill="${p.elevated}" stroke="${p.cyan}" stroke-width="1.5" />
      <text x="295" y="${panelY + 119}" font-family="ui-monospace, monospace" font-size="11" font-weight="700" fill="${p.cyan}">REGION 02 · UK &amp; EU</text>
      <text x="295" y="${panelY + 147}" font-family="system-ui, sans-serif" font-size="20" font-weight="700" fill="${p.ink}">Cardmarket EU</text>
      <text x="295" y="${panelY + 173}" font-family="ui-monospace, monospace" font-size="14" fill="${p.muted}">EUR → GBP canonical</text>
      <text x="295" y="${panelY + 199}" font-family="system-ui, sans-serif" font-size="12" fill="${p.faint}">Member display · export paused</text>

      <!-- US Node -->
      <rect x="520" y="${panelY + 125}" width="206" height="132" rx="10" fill="${p.elevated}" stroke="${p.emerald}" stroke-width="1.5" />
      <text x="538" y="${panelY + 154}" font-family="ui-monospace, monospace" font-size="11" font-weight="700" fill="${p.emerald}">REGION 03 · US</text>
      <text x="538" y="${panelY + 182}" font-family="system-ui, sans-serif" font-size="20" font-weight="700" fill="${p.ink}">TCGplayer US</text>
      <text x="538" y="${panelY + 208}" font-family="ui-monospace, monospace" font-size="14" fill="${p.muted}">USD → GBP via ECB</text>
      <text x="538" y="${panelY + 234}" font-family="system-ui, sans-serif" font-size="12" fill="${p.faint}">Display-only · derived input</text>

      <!-- Cambridge Derived Engine bar -->
      <rect x="34" y="${panelY + 292}" width="${leftW - 68}" height="106" rx="10" fill="${p.subtle}" stroke="${p.violet}" stroke-width="1.2" />
      <text x="56" y="${panelY + 324}" font-family="ui-monospace, monospace" font-size="12" font-weight="700" fill="${p.violet}">CAMBRIDGE DERIVATION ENGINE · ctcg.market-derived/v1</text>
      <text x="56" y="${panelY + 354}" font-family="system-ui, sans-serif" font-size="16" font-weight="600" fill="${p.ink}">Game &amp; Set Indices (Base 100) · Earlier Regional Spread Ratios, Dated</text>
      <text x="56" y="${panelY + 380}" font-family="system-ui, sans-serif" font-size="13" fill="${p.muted}">Raw upstream prices stay display-only on Cambridge pages; only Cambridge-derived outputs serve API plans.</text>`;

    // Right panel: Derived Data (each row dated; CardRush's ended) or Staged Method Summary
    const rightContent = isLive
      ? ctx.derivedIndices
          .slice(0, 5)
          .map((idx, i) => {
            const ry = panelY + 86 + i * 64;
            const chg = idx.change7d ? `${Number(idx.change7d) >= 0 ? "+" : ""}${idx.change7d}% (7d)` : "7d —";
            const chgCol = idx.change7d && Number(idx.change7d) < 0 ? p.rose : p.emerald;
            return `
            <rect x="20" y="${ry}" width="${rightW - 40}" height="52" rx="8" fill="${p.elevated}" stroke="${p.border}" stroke-width="1" />
            <text x="36" y="${ry + 24}" font-family="ui-monospace, monospace" font-size="13" font-weight="700" fill="${p.ink}">${esc(idx.game.toUpperCase())} · ${esc(idx.market.toUpperCase())}</text>
            <text x="36" y="${ry + 42}" font-family="ui-monospace, monospace" font-size="11" fill="${p.faint}">${idx.constituents} SKUs · ${esc(idx.asOf)}</text>
            <text x="${rightW - 36}" y="${ry + 24}" text-anchor="end" font-family="ui-monospace, monospace" font-size="18" font-weight="700" fill="${p.cyan}">${esc(idx.level)}</text>
            <text x="${rightW - 36}" y="${ry + 42}" text-anchor="end" font-family="ui-monospace, monospace" font-size="11" font-weight="600" fill="${chgCol}">${esc(chg)}</text>`;
          })
          .join("")
      : `
        <rect x="20" y="${panelY + 86}" width="${rightW - 40}" height="96" rx="8" fill="${p.elevated}" stroke="${p.border}" stroke-width="1" />
        <text x="36" y="${panelY + 114}" font-family="ui-monospace, monospace" font-size="12" font-weight="700" fill="${p.amber}">STATUS: STAGED (DATA_API_READS OFF)</text>
        <text x="36" y="${panelY + 140}" font-family="system-ui, sans-serif" font-size="14" fill="${p.muted}">No synthetic index values are substituted.</text>
        <text x="36" y="${panelY + 162}" font-family="system-ui, sans-serif" font-size="14" fill="${p.muted}">Live indices populate automatically when</text>
        <text x="36" y="${panelY + 180}" font-family="ui-monospace, monospace" font-size="12" fill="${p.cyan}">DATA_API_READS=on</text>

        <rect x="20" y="${panelY + 198}" width="${rightW - 40}" height="100" rx="8" fill="${p.elevated}" stroke="${p.border}" stroke-width="1" />
        <text x="36" y="${panelY + 226}" font-family="ui-monospace, monospace" font-size="12" font-weight="700" fill="${p.emerald}">DATA-RIGHTS BOUNDARY</text>
        <text x="36" y="${panelY + 252}" font-family="system-ui, sans-serif" font-size="14" fill="${p.ink}">• Raw prices: signed-in page display only</text>
        <text x="36" y="${panelY + 276}" font-family="system-ui, sans-serif" font-size="14" fill="${p.ink}">• Derived GBP indices: API &amp; Market Pulse</text>

        <rect x="20" y="${panelY + 314}" width="${rightW - 40}" height="86" rx="8" fill="${p.elevated}" stroke="${p.border}" stroke-width="1" />
        <text x="36" y="${panelY + 342}" font-family="ui-monospace, monospace" font-size="12" font-weight="700" fill="${p.cyan}">VERIFIED MULTI-SOURCE GUARD</text>
        <text x="36" y="${panelY + 368}" font-family="system-ui, sans-serif" font-size="14" fill="${p.muted}">Every reference requires ≥2 unexported sources</text>
        <text x="36" y="${panelY + 388}" font-family="system-ui, sans-serif" font-size="14" fill="${p.muted}">and unrevoked release evidence per run.</text>`;

    return `
      ${fxRow}
      ${corridor}
      <g transform="translate(${rightX}, 0)">
        <rect x="0" y="${panelY}" width="${rightW}" height="${panelH}" rx="12" fill="${p.surface}" stroke="${p.border}" stroke-width="1" />
        <rect x="20" y="${panelY + 22}" width="10" height="10" rx="5" fill="${statusColor}" />
        <text x="40" y="${panelY + 32}" font-family="ui-monospace, monospace" font-size="12" font-weight="700" letter-spacing="1.2" fill="${statusColor}">${statusTag}</text>
        <text x="20" y="${panelY + 62}" font-family="system-ui, sans-serif" font-size="20" font-weight="700" fill="${p.ink}">Derived Telemetry Feed</text>
        ${rightContent}
      </g>`;
  }

  // Portrait 4:5 / 9:16
  const fxW = Math.floor((m.bodyW - 32) / 3);
  const fxCards = fxList
    .slice(0, 3)
    .map((item, i) => {
      const x = i * (fxW + 16);
      return `
      <rect x="${x}" y="0" width="${fxW}" height="124" rx="10" fill="${p.surface}" stroke="${p.border}" stroke-width="1" />
      <rect x="${x}" y="0" width="${fxW}" height="5" rx="2" fill="${item.color}" />
      <text x="${x + 18}" y="34" font-family="ui-monospace, monospace" font-size="12" font-weight="700" fill="${item.color}">£1 → ${item.code}</text>
      <text x="${x + 18}" y="80" font-family="ui-monospace, monospace" font-size="34" font-weight="700" fill="${p.ink}">${esc(formatFxRate(rates[item.code], item.code))}</text>
      <text x="${x + 18}" y="106" font-family="system-ui, sans-serif" font-size="13" fill="${p.faint}">${esc(item.label)}</text>`;
    })
    .join("");

  const midY = 156;
  const regions = [
    { region: "JAPAN · JPY", desk: "CardRush JP", note: "Japanese retail prices · collection stopped 27 December 2026, no longer shown", color: p.amber },
    { region: "EUROPE · EUR", desk: "Cardmarket EU", note: "European benchmark files · member display, export paused", color: p.cyan },
    { region: "UNITED STATES · USD", desk: "TCGplayer US", note: "US price-guide observations · display-only & derived input", color: p.emerald },
  ];
  const regionBlocks = regions
    .map((r, i) => {
      const y = midY + i * 132;
      return `
      <rect x="0" y="${y}" width="${m.bodyW}" height="114" rx="10" fill="${p.surface}" stroke="${r.color}" stroke-width="1.3" />
      <text x="24" y="${y + 34}" font-family="ui-monospace, monospace" font-size="12" font-weight="700" fill="${r.color}">${r.region}</text>
      <text x="24" y="${y + 66}" font-family="system-ui, sans-serif" font-size="24" font-weight="700" fill="${p.ink}">${r.desk}</text>
      <text x="24" y="${y + 94}" font-family="system-ui, sans-serif" font-size="15" fill="${p.muted}">${esc(r.note)}</text>`;
    })
    .join("");

  const botY = midY + 420;
  const botH = Math.max(240, m.bodyH - botY);
  return `
    ${fxCards}
    ${regionBlocks}
    <rect x="0" y="${botY}" width="${m.bodyW}" height="${botH}" rx="12" fill="${p.surface}" stroke="${p.border}" stroke-width="1" />
    <text x="26" y="${botY + 38}" font-family="ui-monospace, monospace" font-size="13" font-weight="700" fill="${statusColor}">${statusTag}</text>
    <text x="26" y="${botY + 76}" font-family="system-ui, sans-serif" font-size="24" font-weight="700" fill="${p.ink}">ctcg.market-derived/v1</text>
    <text x="26" y="${botY + 114}" font-family="system-ui, sans-serif" font-size="16" fill="${p.muted}">• Per-game &amp; per-set Base-100 market indices (7d / 30d / 90d)</text>
    <text x="26" y="${botY + 148}" font-family="system-ui, sans-serif" font-size="16" fill="${p.muted}">• Earlier cross-market premium ratios (P25 / Median / P75), each dated</text>
    <text x="26" y="${botY + 182}" font-family="system-ui, sans-serif" font-size="16" fill="${p.muted}">• Raw source prices are not included</text>
    <text x="26" y="${botY + 216}" font-family="ui-monospace, monospace" font-size="13" fill="${p.faint}">ECB FX AS OF ${esc(ctx.fxRates.as_of.slice(0, 10))} · SOURCE ${esc(ctx.fxRates.source.toUpperCase())}</text>`;
}

function renderOnePieceBoxAnatomy(m: LayoutMetrics, p: ThemePalette): string {
  const tiers = [
    { tier: "Super Rare (SR)", rate: "~7–9 / EN box", detail: "~1 per 3 packs (EN) · 3–4 per JP box", width: 0.92, color: p.cyan, conf: "LOW" },
    { tier: "Alt-Art Parallel (R/SR)", rate: "~2 / EN box", detail: "JP OP-16: SR-para ~1/2.8 boxes · R-para ~1/4 boxes", width: 0.62, color: p.emerald, conf: "MED" },
    { tier: "Secret Rare (SEC)", rate: "~0.5–1 / EN box", detail: "~5–8 per 12-box EN case", width: 0.44, color: p.violet, conf: "LOW" },
    { tier: "Leader Parallel", rate: "~1 / 6 JP boxes", detail: "~2 per 12-box carton (OP-16 sample)", width: 0.28, color: p.amber, conf: "LOW" },
    { tier: "Special Card (SP)", rate: "~1–2 / 12-box case", detail: "Set-dependent (OP-05 ~2–3/case · OP-16 JP ~1/9 boxes)", width: 0.18, color: p.rose, conf: "LOW" },
    { tier: "Manga Rare (Comic)", rate: "~1 / 2–6 cases EN", detail: "JP OP-16 ~1/100 boxes (~1/8 cartons); high variance", width: 0.08, color: p.rose, conf: "LOW" },
  ];

  if (m.isLandscape) {
    const leftW = 480;
    const rightX = leftW + 32;
    const rightW = m.bodyW - rightX;
    const rowH = Math.floor((m.bodyH - 44) / tiers.length);

    const compare = `
      <rect x="0" y="0" width="${leftW}" height="248" rx="12" fill="${p.surface}" stroke="${p.border}" stroke-width="1" />
      <text x="24" y="34" font-family="ui-monospace, monospace" font-size="12" font-weight="700" letter-spacing="1.4" fill="${p.rose}">CRITICAL JP vs EN BOX DIFFERENCE</text>
      <rect x="24" y="54" width="204" height="168" rx="8" fill="${p.elevated}" stroke="${p.amber}" stroke-width="1.2" />
      <text x="40" y="82" font-family="ui-monospace, monospace" font-size="12" font-weight="700" fill="${p.amber}">JAPANESE BOX</text>
      <text x="40" y="128" font-family="ui-monospace, monospace" font-size="38" font-weight="700" fill="${p.ink}">144</text>
      <text x="40" y="152" font-family="system-ui, sans-serif" font-size="14" fill="${p.muted}">cards per box</text>
      <text x="40" y="182" font-family="ui-monospace, monospace" font-size="13" fill="${p.faint}">24 packs × 6 cards</text>
      <text x="40" y="204" font-family="ui-monospace, monospace" font-size="13" fill="${p.amber}">¥220 MSRP / pack</text>

      <rect x="252" y="54" width="204" height="168" rx="8" fill="${p.elevated}" stroke="${p.cyan}" stroke-width="1.2" />
      <text x="268" y="82" font-family="ui-monospace, monospace" font-size="12" font-weight="700" fill="${p.cyan}">ENGLISH BOX</text>
      <text x="268" y="128" font-family="ui-monospace, monospace" font-size="38" font-weight="700" fill="${p.ink}">288</text>
      <text x="268" y="152" font-family="system-ui, sans-serif" font-size="14" fill="${p.muted}">cards per box (2×)</text>
      <text x="268" y="182" font-family="ui-monospace, monospace" font-size="13" fill="${p.faint}">24 packs × 12 cards</text>
      <text x="268" y="204" font-family="ui-monospace, monospace" font-size="13" fill="${p.cyan}">$4.99 MSRP / pack</text>

      <rect x="0" y="272" width="${leftW}" height="${m.bodyH - 272}" rx="12" fill="${p.surface}" stroke="${p.border}" stroke-width="1" />
      <text x="24" y="306" font-family="ui-monospace, monospace" font-size="12" font-weight="700" letter-spacing="1.4" fill="${p.emerald}">CASE STRUCTURE &amp; HONESTY NOTE</text>
      <text x="24" y="348" font-family="ui-monospace, monospace" font-size="30" font-weight="700" fill="${p.ink}">12 Boxes = 1 Case</text>
      <text x="24" y="378" font-family="system-ui, sans-serif" font-size="14" fill="${p.muted}">Both EN and JP main-set cartons hold 12 boxes (288 packs).</text>
      <text x="24" y="408" font-family="system-ui, sans-serif" font-size="14" fill="${p.muted}">Bandai prints zero official odds or box guarantees. Every</text>
      <text x="24" y="430" font-family="system-ui, sans-serif" font-size="14" fill="${p.muted}">estimate on the right comes from box-break surveys &amp;</text>
      <text x="24" y="452" font-family="system-ui, sans-serif" font-size="14" fill="${p.muted}">OP-16 era tracking — treat as a dated photograph.</text>
      <text x="24" y="492" font-family="ui-monospace, monospace" font-size="12" fill="${p.faint}">OP-16 JP SET: 45C · 30UC · 26R · 10SR · 2SEC · 6L · 6SP · 1TR</text>`;

    const ladder = tiers
      .map((t, idx) => {
        const y = 44 + idx * rowH;
        const barMax = rightW - 270;
        const bw = Math.max(24, Math.round(barMax * t.width));
        return `
        <rect x="0" y="${y}" width="${rightW}" height="${rowH - 10}" rx="8" fill="${p.surface}" stroke="${p.border}" stroke-width="1" />
        <text x="20" y="${y + 26}" font-family="system-ui, sans-serif" font-size="16" font-weight="700" fill="${p.ink}">${esc(t.tier)}</text>
        <text x="${rightW - 96}" y="${y + 26}" text-anchor="end" font-family="ui-monospace, monospace" font-size="15" font-weight="700" fill="${t.color}">${esc(t.rate)}</text>
        <rect x="${rightW - 82}" y="${y + 10}" width="66" height="22" rx="4" fill="${p.subtle}" stroke="${p.border}" stroke-width="1" />
        <text x="${rightW - 49}" y="${y + 25}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="700" fill="${p.muted}">${t.conf}</text>
        <rect x="20" y="${y + 40}" width="${barMax}" height="10" rx="5" fill="${p.subtle}" />
        <rect x="20" y="${y + 40}" width="${bw}" height="10" rx="5" fill="${t.color}" />
        <text x="20" y="${y + 68}" font-family="system-ui, sans-serif" font-size="12.5" fill="${p.faint}">${esc(t.detail)}</text>`;
      })
      .join("");

    return `
      ${compare}
      <g transform="translate(${rightX}, 0)">
        <text x="0" y="22" font-family="ui-monospace, monospace" font-size="13" font-weight="700" letter-spacing="1.4" fill="${p.muted}">OBSERVED RARITY LADDER (COMMUNITY ESTIMATES)</text>
        ${ladder}
      </g>`;
  }

  // Portrait 4:5 / 9:16
  const halfW = Math.floor((m.bodyW - 20) / 2);
  const topBoxes = `
    <rect x="0" y="0" width="${halfW}" height="184" rx="12" fill="${p.surface}" stroke="${p.amber}" stroke-width="1.3" />
    <text x="22" y="34" font-family="ui-monospace, monospace" font-size="12" font-weight="700" fill="${p.amber}">JAPANESE BOOSTER BOX</text>
    <text x="22" y="92" font-family="ui-monospace, monospace" font-size="48" font-weight="700" fill="${p.ink}">144 <tspan font-size="18" fill="${p.muted}">cards</tspan></text>
    <text x="22" y="130" font-family="ui-monospace, monospace" font-size="14" fill="${p.muted}">24 packs × 6 cards · ¥220/pack</text>
    <text x="22" y="158" font-family="ui-monospace, monospace" font-size="13" fill="${p.faint}">12 boxes per carton</text>

    <rect x="${halfW + 20}" y="0" width="${halfW}" height="184" rx="12" fill="${p.surface}" stroke="${p.cyan}" stroke-width="1.3" />
    <text x="${halfW + 42}" y="34" font-family="ui-monospace, monospace" font-size="12" font-weight="700" fill="${p.cyan}">ENGLISH BOOSTER BOX</text>
    <text x="${halfW + 42}" y="92" font-family="ui-monospace, monospace" font-size="48" font-weight="700" fill="${p.ink}">288 <tspan font-size="18" fill="${p.muted}">cards</tspan></text>
    <text x="${halfW + 42}" y="130" font-family="ui-monospace, monospace" font-size="14" fill="${p.muted}">24 packs × 12 cards · $4.99 MSRP</text>
    <text x="${halfW + 42}" y="158" font-family="ui-monospace, monospace" font-size="13" fill="${p.faint}">12 boxes per case (2× card volume)</text>`;

  const startY = 230;
  const rowH = Math.floor((m.bodyH - startY - 12) / tiers.length);
  const rows = tiers
    .map((t, idx) => {
      const y = startY + idx * rowH;
      const bw = Math.max(26, Math.round((m.bodyW - 44) * t.width));
      return `
      <rect x="0" y="${y}" width="${m.bodyW}" height="${rowH - 14}" rx="10" fill="${p.surface}" stroke="${p.border}" stroke-width="1" />
      <text x="22" y="${y + 32}" font-family="system-ui, sans-serif" font-size="19" font-weight="700" fill="${p.ink}">${esc(t.tier)}</text>
      <text x="${m.bodyW - 22}" y="${y + 32}" text-anchor="end" font-family="ui-monospace, monospace" font-size="17" font-weight="700" fill="${t.color}">${esc(t.rate)}</text>
      <rect x="22" y="${y + 48}" width="${m.bodyW - 44}" height="12" rx="6" fill="${p.subtle}" />
      <rect x="22" y="${y + 48}" width="${bw}" height="12" rx="6" fill="${t.color}" />
      <text x="22" y="${y + 82}" font-family="system-ui, sans-serif" font-size="14" fill="${p.muted}">${esc(t.detail)} · Confidence: ${t.conf}</text>`;
    })
    .join("");

  return `
    ${topBoxes}
    <text x="0" y="${startY - 16}" font-family="ui-monospace, monospace" font-size="13" font-weight="700" letter-spacing="1.4" fill="${p.muted}">OBSERVED RARITY STAIRCASE (NO OFFICIAL BANDAI ODDS)</text>
    ${rows}`;
}

function renderPokemonJpVsEnOdds(m: LayoutMetrics, p: ThemePalette): string {
  const slots = [
    { label: "4 Commons", count: 4, color: p.faint },
    { label: "3 Uncommons", count: 3, color: p.cyan },
    { label: "2 Reverse Holo+", count: 2, color: p.violet },
    { label: "1 Holo Rare+", count: 1, color: p.amber },
  ];
  const stats = [
    { label: "EN Booster Display", value: "36 packs · 360 cards", sub: "No printed per-box hit guarantee · 6 boxes / case", color: p.cyan },
    { label: "JP Standard Booster Box", value: "30 packs · 150 cards", sub: "5 cards/pack · Community-observed ~1 SR+ per box", color: p.amber },
    { label: "JP High-Class Box", value: "10 packs · 100 cards", sub: "10 cards/pack · Dense foil collation & God Pack chance", color: p.violet },
    { label: "Publisher Disclosure", value: "NONE (0 official tables)", sub: "TPCi publishes pack slot rules, not chase probabilities", color: p.rose },
  ];

  // Stacked 10-card pack anatomy bar
  const barW = m.bodyW - 48;
  let offset = 0;
  const packSegments = slots
    .map((s) => {
      const segW = Math.round((s.count / 10) * barW);
      const x = 24 + offset;
      offset += segW;
      return `
      <rect x="${x}" y="62" width="${segW - 4}" height="44" rx="6" fill="${s.color}" opacity="0.88" />
      <text x="${x + (segW - 4) / 2}" y="89" text-anchor="middle" font-family="ui-monospace, monospace" font-size="${m.isLandscape ? 14 : 12}" font-weight="700" fill="${p.bg}">${esc(s.label)}</text>`;
    })
    .join("");

  const anatomyPanel = `
    <rect x="0" y="0" width="${m.bodyW}" height="156" rx="12" fill="${p.surface}" stroke="${p.border}" stroke-width="1" />
    <text x="24" y="34" font-family="ui-monospace, monospace" font-size="12" font-weight="700" letter-spacing="1.4" fill="${p.amber}">EN 10-CARD PACK SLOT ANATOMY (SCARLET &amp; VIOLET / MEGA ERA · OFFICIAL TPCi)</text>
    ${packSegments}
    <text x="24" y="134" font-family="system-ui, sans-serif" font-size="13.5" fill="${p.muted}">Every EN pack includes ≥3 foils (2 Reverse Holo slots + 1 Holo Rare or better) plus 1 basic Energy + 1 TCG Live code card.</text>`;

  const gridY = 184;
  if (m.isLandscape) {
    const colW = Math.floor((m.bodyW - 24) / 2);
    const cardH = Math.floor((m.bodyH - gridY - 24) / 2);
    const cards = stats
      .map((st, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const x = col * (colW + 24);
        const y = gridY + row * (cardH + 24);
        return `
        <rect x="${x}" y="${y}" width="${colW}" height="${cardH}" rx="12" fill="${p.surface}" stroke="${p.border}" stroke-width="1" />
        <rect x="${x}" y="${y}" width="6" height="${cardH}" rx="2" fill="${st.color}" />
        <text x="${x + 26}" y="${y + 38}" font-family="ui-monospace, monospace" font-size="13" font-weight="700" letter-spacing="1.2" fill="${st.color}">${esc(st.label.toUpperCase())}</text>
        <text x="${x + 26}" y="${y + 92}" font-family="ui-monospace, monospace" font-size="30" font-weight="700" fill="${p.ink}">${esc(st.value)}</text>
        <text x="${x + 26}" y="${y + 130}" font-family="system-ui, sans-serif" font-size="15" fill="${p.muted}">${esc(st.sub)}</text>`;
      })
      .join("");
    return `${anatomyPanel}${cards}`;
  }

  const cardH = Math.floor((m.bodyH - gridY - 48) / stats.length);
  const cards = stats
    .map((st, idx) => {
      const y = gridY + idx * (cardH + 16);
      return `
      <rect x="0" y="${y}" width="${m.bodyW}" height="${cardH}" rx="12" fill="${p.surface}" stroke="${p.border}" stroke-width="1" />
      <rect x="0" y="${y}" width="6" height="${cardH}" rx="2" fill="${st.color}" />
      <text x="26" y="${y + 38}" font-family="ui-monospace, monospace" font-size="13" font-weight="700" letter-spacing="1.2" fill="${st.color}">${esc(st.label.toUpperCase())}</text>
      <text x="26" y="${y + 84}" font-family="ui-monospace, monospace" font-size="30" font-weight="700" fill="${p.ink}">${esc(st.value)}</text>
      <text x="26" y="${y + 120}" font-family="system-ui, sans-serif" font-size="16" fill="${p.muted}">${esc(st.sub)}</text>`;
    })
    .join("");
  return `${anatomyPanel}${cards}`;
}

function renderTcgCatalogAtlas(
  m: LayoutMetrics,
  p: ThemePalette,
  ctx: InfographicLiveContext,
): string {
  const totalGames = registeredGameTotal();
  const skuParts = [
    { token: "OP", field: "GAME", desc: "2–3 char code", color: p.cyan },
    { token: "OP01", field: "SET", desc: "Canonical set", color: p.emerald },
    { token: "016", field: "NUMBER", desc: "Collector #", color: p.violet },
    { token: "JA", field: "LANG", desc: "ISO 639-1", color: p.amber },
    { token: "V11LD", field: "VARIANT", desc: "Printing key", color: p.rose },
  ];

  const sorted = [...ctx.catalogGames]
    .sort((a, b) => (b.cardCount ?? -1) - (a.cardCount ?? -1))
    .slice(0, 7);
  const maxCount = Math.max(1, ...sorted.map((g) => g.cardCount ?? 0));
  const hasAnyLiveCount = sorted.some((g) => g.cardCount !== null && g.cardCount > 0);

  // SKU Grammar strip at top
  const segGap = 14;
  const segW = Math.floor((m.bodyW - 48 - segGap * (skuParts.length - 1)) / skuParts.length);
  const skuStrip = `
    <rect x="0" y="0" width="${m.bodyW}" height="164" rx="12" fill="${p.surface}" stroke="${p.border}" stroke-width="1" />
    <text x="24" y="34" font-family="ui-monospace, monospace" font-size="12" font-weight="700" letter-spacing="1.4" fill="${p.violet}">UNIVERSAL IDENTITY GRAMMAR · CTCG-SKU-v1 (CC0 SPEC · ${totalGames} REGISTERED GAMES)</text>
    ${skuParts
      .map((part, i) => {
        const x = 24 + i * (segW + segGap);
        return `
        <rect x="${x}" y="52" width="${segW}" height="90" rx="8" fill="${p.elevated}" stroke="${part.color}" stroke-width="1.3" />
        <text x="${x + segW / 2}" y="86" text-anchor="middle" font-family="ui-monospace, monospace" font-size="24" font-weight="700" fill="${part.color}">${part.token}</text>
        <text x="${x + segW / 2}" y="110" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" font-weight="700" fill="${p.ink}">${part.field}</text>
        <text x="${x + segW / 2}" y="128" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.5" fill="${p.faint}">${part.desc}</text>`;
      })
      .join("")}`;

  const chartY = 192;
  const chartH = m.bodyH - chartY;
  const rowH = Math.floor((chartH - 58) / sorted.length);
  const labelW = m.isLandscape ? 250 : 210;
  const countW = 180;
  const barW = Math.max(120, m.bodyW - labelW - countW - 64);

  const bars = sorted
    .map((g, i) => {
      const y = chartY + 48 + i * rowH;
      const count = g.cardCount;
      const ratio = count && count > 0 ? Math.max(0.06, count / maxCount) : 0;
      const fillCol = i === 0 ? p.cyan : i === 1 ? p.emerald : i === 2 ? p.violet : p.amber;
      const countText =
        count !== null && count > 0
          ? `${count.toLocaleString("en-GB")} rows`
          : count === 0
            ? "0 rows"
            : g.observed
              ? "observed"
              : "anticipated";
      return `
      <text x="24" y="${y + 22}" font-family="system-ui, sans-serif" font-size="16" font-weight="700" fill="${p.ink}">${esc(g.name)} <tspan font-family="ui-monospace, monospace" font-size="12" fill="${p.faint}">[${esc(g.code)}]</tspan></text>
      <rect x="${labelW + 24}" y="${y + 8}" width="${barW}" height="18" rx="6" fill="${p.subtle}" />
      ${ratio > 0 ? `<rect x="${labelW + 24}" y="${y + 8}" width="${Math.round(barW * ratio)}" height="18" rx="6" fill="${fillCol}" />` : ""}
      <text x="${m.bodyW - 24}" y="${y + 22}" text-anchor="end" font-family="ui-monospace, monospace" font-size="14" font-weight="600" fill="${ratio > 0 ? fillCol : p.faint}">${esc(countText)}</text>`;
    })
    .join("");

  return `
    ${skuStrip}
    <rect x="0" y="${chartY}" width="${m.bodyW}" height="${chartH}" rx="12" fill="${p.surface}" stroke="${p.border}" stroke-width="1" />
    <text x="24" y="${chartY + 32}" font-family="ui-monospace, monospace" font-size="12" font-weight="700" letter-spacing="1.4" fill="${p.cyan}">${hasAnyLiveCount ? "LIVE CATALOG RECORD DEPTH BY GAME" : "CURATED GAME COVERAGE REGISTRY (LIVE COUNTS REQUIRE CATALOG CONNECTION)"}</text>
    ${bars}`;
}

function renderWoodblockToHolofoil(m: LayoutMetrics, p: ThemePalette): string {
  const epochs = [
    {
      year: "1794",
      title: "Mica-Ground Portraits",
      maker: "Tōshūsai Sharaku · Met Open Access",
      detail: "Crushed white mica dusted onto woodblock prints created the first angle-dependent collector sheen.",
      color: p.amber,
    },
    {
      year: "1835",
      title: "Prussian Blue Keyblocks",
      maker: "Utagawa Hiroshige · ArtIC Public Domain",
      detail: "Multi-block color registration (keyblock + pigment passes) established layered print editions.",
      color: p.cyan,
    },
    {
      year: "1996",
      title: "Metallic Foil Card Printing",
      maker: "First-gen TCG Holofoils",
      detail: "Selective white-ink masks over laminated foil stock turned print rarity into tactile surface optics.",
      color: p.emerald,
    },
    {
      year: "2026",
      title: "Parallel Art & Named Hands",
      maker: "Cambridge TCG Media & Artists Archive",
      detail: "Micro-etched diffraction textures & alt-art parallels paired with verified illustrator credits (/artists).",
      color: p.violet,
    },
  ];

  if (m.isLandscape) {
    const colW = Math.floor((m.bodyW - 48) / 4);
    const lineY = 82;
    const cards = epochs
      .map((e, i) => {
        const x = i * (colW + 16);
        return `
        <circle cx="${x + colW / 2}" cy="${lineY}" r="11" fill="${p.bg}" stroke="${e.color}" stroke-width="3" />
        <circle cx="${x + colW / 2}" cy="${lineY}" r="4" fill="${e.color}" />
        <text x="${x + colW / 2}" y="${lineY - 24}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="24" font-weight="700" fill="${e.color}">${e.year}</text>
        <rect x="${x}" y="118" width="${colW}" height="${m.bodyH - 118}" rx="12" fill="${p.surface}" stroke="${p.border}" stroke-width="1" />
        <rect x="${x}" y="118" width="${colW}" height="5" rx="2" fill="${e.color}" />
        <text x="${x + 22}" y="160" font-family="system-ui, sans-serif" font-size="21" font-weight="700" fill="${p.ink}">${esc(e.title)}</text>
        <text x="${x + 22}" y="188" font-family="ui-monospace, monospace" font-size="11.5" fill="${e.color}">${esc(truncate(e.maker, 38))}</text>
        <line x1="${x + 22}" y1="208" x2="${x + colW - 22}" y2="208" stroke="${p.border}" stroke-width="1" />
        <foreignObject x="${x + 22}" y="224" width="${colW - 44}" height="${m.bodyH - 250}">
          <div xmlns="http://www.w3.org/1999/xhtml" style="font-family:system-ui,sans-serif;font-size:15px;line-height:1.55;color:${p.muted};">${esc(e.detail)}</div>
        </foreignObject>`;
      })
      .join("");

    return `
      <line x1="${colW / 2}" y1="${lineY}" x2="${m.bodyW - colW / 2}" y2="${lineY}" stroke="${p.borderStrong}" stroke-width="2" stroke-dasharray="6 6" />
      ${cards}`;
  }

  const rowH = Math.floor((m.bodyH - 48) / epochs.length);
  return epochs
    .map((e, i) => {
      const y = i * (rowH + 16);
      return `
      <rect x="0" y="${y}" width="${m.bodyW}" height="${rowH}" rx="12" fill="${p.surface}" stroke="${p.border}" stroke-width="1" />
      <rect x="0" y="${y}" width="6" height="${rowH}" rx="2" fill="${e.color}" />
      <text x="28" y="${y + 44}" font-family="ui-monospace, monospace" font-size="28" font-weight="700" fill="${e.color}">${e.year}</text>
      <text x="140" y="${y + 42}" font-family="system-ui, sans-serif" font-size="24" font-weight="700" fill="${p.ink}">${esc(e.title)}</text>
      <text x="140" y="${y + 72}" font-family="ui-monospace, monospace" font-size="13" fill="${e.color}">${esc(e.maker)}</text>
      <text x="28" y="${y + 114}" font-family="system-ui, sans-serif" font-size="16" fill="${p.muted}">${esc(truncate(e.detail, 94))}</text>`;
    })
    .join("");
}

export function renderInfographicSvg(
  slug: InfographicSlug,
  aspect: InfographicAspect,
  theme: InfographicTheme,
  ctx: InfographicLiveContext,
): string {
  const m = layoutFor(aspect);
  const p = paletteFor(theme);

  let body: string;
  switch (slug) {
    case "pull-rate-transparency":
      body = renderPullRateTransparency(m, p);
      break;
    case "cross-market-fx-corridor":
      body = renderCrossMarketFxCorridor(m, p, ctx);
      break;
    case "one-piece-box-anatomy":
      body = renderOnePieceBoxAnatomy(m, p);
      break;
    case "pokemon-jp-vs-en-odds":
      body = renderPokemonJpVsEnOdds(m, p);
      break;
    case "tcg-catalog-atlas":
      body = renderTcgCatalogAtlas(m, p, ctx);
      break;
    case "woodblock-to-holofoil":
      body = renderWoodblockToHolofoil(m, p);
      break;
  }

  return renderChrome(slug, aspect, theme, ctx, body);
}
