#!/usr/bin/env node
/**
 * Cambridge TCG ArtCraft Vector Stock & OpenGraph Generator
 *
 * Composes 20 unique architectural Obsidian Tech Vault editorial vector scenes
 * paired with Cambridge TCG's official reversed vector lockup
 * (`marketing/kit/logo/lockup-horizontal-reversed.svg`), saves editable native
 * `.vectorcraft` studio masters via `vectorcraft-cli`, and renders:
 *   - `public/images/stock/stock-<slug>.webp` (1200x575 crisp WebP covers)
 *   - `public/images/stock/og-<slug>.jpg`     (1200x630 progressive OG cards)
 *
 * Exports palette tokens, lockup helpers, and all 20 vector scenes so the
 * homepage panoramic banner builder (`marketing/landing/build-landing.mjs`)
 * and 30-asset social campaign builder (`marketing/social/packs/build-social.mjs`)
 * share a single source of truth.
 *
 * Requires ArtCraft CLIs (`vectorcraft-cli` and `photocraft-cli`) on PATH or in
 * `$HOME/.local/bin`.
 */

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const APP_ROOT = resolve(__dirname, "../..");
const LOCKUP_REV_PATH = resolve(APP_ROOT, "marketing/kit/logo/lockup-horizontal-reversed.svg");
const LOCKUP_LIGHT_PATH = resolve(APP_ROOT, "marketing/kit/logo/lockup-horizontal.svg");
const MASTERS_DIR = resolve(__dirname, "masters");
const PUBLIC_STOCK_DIR = resolve(APP_ROOT, "public/images/stock");
const TMP_DIR = resolve(__dirname, ".tmp-stock");

export function resolveCli(name) {
  const candidates = [
    join(process.env.HOME || "", ".local/bin", name),
    `/usr/local/bin/${name}`,
    `/opt/homebrew/bin/${name}`,
    name,
  ];
  for (const c of candidates) {
    if (c === name || existsSync(c)) return c;
  }
  return name;
}

const VECTORCRAFT = resolveCli("vectorcraft-cli");
const PHOTOCRAFT = resolveCli("photocraft-cli");

/**
 * Obsidian Tech Vault + Heritage Brass palette synced with
 * `src/app/themes.css` (`midnight`) and `marketing/kit/colour/tokens.json`.
 */
export const C = {
  bg: "#080C12",
  bgAlt: "#0B111B",
  surface: "#0F1622",
  surfaceUp: "#151F2E",
  surfaceHi: "#1C293D",
  line: "#27374D",
  lineStrong: "#3E5473",
  dot: "#1E2D42",

  ink: "#EEF4FB",
  muted: "#B6C5D8",
  faint: "#8EA4BE",
  parchment: "#E9E4D6",

  cyan: "#5CD1FF",
  cyanDeep: "#0EA5E9",
  cyanWash: "#0F283A",
  cyanStroke: "#1E5576",

  brass: "#E0B866",
  brassDeep: "#A2813B",
  brassWash: "#271F10",
  brassStroke: "#6B5220",

  mint: "#5EEAD4",
  mintDeep: "#14B8A6",
  mintWash: "#0E2B28",
  mintStroke: "#1E665C",

  violet: "#BDA6FF",
  violetDeep: "#8B5CF6",
  violetWash: "#1F1B3A",
  violetStroke: "#4C3D8F",

  coral: "#FF8EA3",
  coralDeep: "#F43F5E",
  coralWash: "#331622",
  coralStroke: "#7A2840",

  amber: "#FFD166",
  amberWash: "#2B2210",
  amberStroke: "#73581C",

  // Light paper tokens for dual-contrast accents
  paper: "#F4F7FB",
  paperInk: "#0F172A",
};

function extractInnerSvg(svgPath) {
  const raw = readFileSync(svgPath, "utf8");
  const start = raw.indexOf("<g id=\"cambridge-tcg\">");
  const end = raw.lastIndexOf("</svg>");
  if (start === -1 || end === -1) {
    throw new Error(`Unexpected lockup SVG format in ${svgPath}`);
  }
  return raw.slice(start, end).trim();
}

export const lockupReversedInner = extractInnerSvg(LOCKUP_REV_PATH);
export const lockupLightInner = extractInnerSvg(LOCKUP_LIGHT_PATH);

export function esc(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function wrapLines(text, maxChars) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let cur = "";
  for (const w of words) {
    if (!cur) cur = w;
    else if (cur.length + 1 + w.length <= maxChars) cur += " " + w;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

export function sharedDefs(p) {
  return `<defs>
    <linearGradient id="${p}-cyan-grad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${C.cyan}"/>
      <stop offset="100%" stop-color="${C.cyanDeep}"/>
    </linearGradient>
    <linearGradient id="${p}-mint-grad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${C.mint}"/>
      <stop offset="100%" stop-color="${C.mintDeep}"/>
    </linearGradient>
    <linearGradient id="${p}-brass-grad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${C.brass}"/>
      <stop offset="100%" stop-color="${C.brassDeep}"/>
    </linearGradient>
    <linearGradient id="${p}-violet-grad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${C.violet}"/>
      <stop offset="100%" stop-color="${C.violetDeep}"/>
    </linearGradient>
    <linearGradient id="${p}-coral-grad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${C.coral}"/>
      <stop offset="100%" stop-color="${C.coralDeep}"/>
    </linearGradient>
    <linearGradient id="${p}-surface-grad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${C.surfaceUp}"/>
      <stop offset="100%" stop-color="${C.surface}"/>
    </linearGradient>
    <linearGradient id="${p}-top-bar" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${C.cyan}"/>
      <stop offset="50%" stop-color="${C.violet}"/>
      <stop offset="100%" stop-color="${C.brass}"/>
    </linearGradient>
    <radialGradient id="${p}-glow-cyan" cx="50%" cy="48%" r="55%">
      <stop offset="0%" stop-color="${C.cyan}" stop-opacity="0.14"/>
      <stop offset="100%" stop-color="${C.bg}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="${p}-glow-brass" cx="50%" cy="48%" r="55%">
      <stop offset="0%" stop-color="${C.brass}" stop-opacity="0.12"/>
      <stop offset="100%" stop-color="${C.bg}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="${p}-glow-violet" cx="50%" cy="48%" r="55%">
      <stop offset="0%" stop-color="${C.violet}" stop-opacity="0.14"/>
      <stop offset="100%" stop-color="${C.bg}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="${p}-glow-mint" cx="50%" cy="48%" r="55%">
      <stop offset="0%" stop-color="${C.mint}" stop-opacity="0.13"/>
      <stop offset="100%" stop-color="${C.bg}" stop-opacity="0"/>
    </radialGradient>
  </defs>`;
}

export function dotGrid(w, h, step = 40, color = C.dot) {
  const dots = [];
  for (let y = Math.floor(step / 2); y < h; y += step) {
    for (let x = Math.floor(step / 2); x < w; x += step) {
      dots.push(`<circle cx="${x}" cy="${y}" r="1.4" fill="${color}"/>`);
    }
  }
  return `<g id="dot-grid">${dots.join("")}</g>`;
}

export function card(x, y, w, h, { rx = 18, fill = C.surface, stroke = C.line, strokeWidth = 1.5, shadow = true } = {}) {
  const sh = shadow
    ? `<rect x="${x + 4}" y="${y + 8}" width="${w}" height="${h}" rx="${rx}" fill="#020408" fill-opacity="0.45"/>`
    : "";
  return `${sh}<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}"/>`;
}

export function pill(x, y, w, h, label, { fill = C.cyanWash, stroke = C.cyanStroke, color = C.cyan, fontSize = 13, weight = 600 } = {}) {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${Math.round(h / 2)}" fill="${fill}" stroke="${stroke}" stroke-width="1.2"/>
  <text x="${x + w / 2}" y="${y + h / 2 + fontSize * 0.36}" text-anchor="middle" font-family="Inter" font-size="${fontSize}" font-weight="${weight}" fill="${color}">${esc(label)}</text>`;
}

export function checkCircle(cx, cy, r = 13, { fill = C.mint, stroke = C.bg } = {}) {
  const s = r * 0.44;
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/>
  <path d="M${(cx - s).toFixed(1)} ${(cy + 0.5).toFixed(1)} L${(cx - s * 0.2).toFixed(1)} ${(cy + s * 0.85).toFixed(1)} L${(cx + s * 1.1).toFixed(1)} ${(cy - s * 0.75).toFixed(1)}" fill="none" stroke="${stroke}" stroke-width="${(r * 0.2).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round"/>`;
}

export function miniCardGlyph(x, y, w, h, { fill = C.surfaceUp, stroke = C.cyan, accent = C.cyan, diamond = true } = {}) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const rx = Math.max(4, Math.round(w * 0.12));
  const dw = Math.round(w * 0.24);
  const dh = Math.round(h * 0.2);
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
  <rect x="${x + 5}" y="${y + 5}" width="${w - 10}" height="${h - 10}" rx="${Math.max(2, rx - 3)}" fill="none" stroke="${accent}" stroke-opacity="0.35" stroke-width="1"/>
  ${diamond ? `<polygon points="${cx},${cy - dh} ${cx + dw},${cy} ${cx},${cy + dh} ${cx - dw},${cy}" fill="${accent}" fill-opacity="0.85"/>` : ""}`;
}

export function arrowRight(x1, y, x2, color = C.cyan) {
  return `<line x1="${x1}" y1="${y}" x2="${x2 - 10}" y2="${y}" stroke="${color}" stroke-width="2.5" stroke-linecap="round"/>
  <polygon points="${x2},${y} ${x2 - 11},${y - 6} ${x2 - 11},${y + 6}" fill="${color}"/>`;
}

// ============================================================================
// 20 UNIQUE ARCHITECTURAL SCENES (960x460 internal stage)
//   8 Blog Playbooks · 6 Collector Guides · 6 Market Tools
// ============================================================================

export const SCENES = [
  // ── 1. BLOG: UK £135 Import VAT & Japan Proxy Guide ───────────────────────
  {
    slug: "blog-japan-import-vat",
    group: "blog",
    eyebrow: "IMPORT PLAYBOOK",
    ogTitle: ["Japan to UK Card", "Import VAT Guide"],
    ogSub: "Navigate the £135 HMRC threshold, proxy consolidation, and carrier clearance fees without surprises.",
    glow: "cyan",
    draw(p) {
      return `
      <!-- Left: Tokyo Proxy Consolidation Parcel -->
      ${card(56, 66, 286, 326, { fill: C.surface, stroke: C.cyanStroke })}
      ${pill(78, 90, 140, 28, "TOKYO PROXY", { fill: C.cyanWash, stroke: C.cyanStroke, color: C.cyan, fontSize: 12 })}
      <text x="78" y="156" font-family="Inter" font-size="22" font-weight="600" fill="${C.ink}">CardRush Haul</text>
      <text x="78" y="182" font-family="Inter" font-size="14" fill="${C.muted}">12 consolidated singles</text>
      <rect x="78" y="206" width="242" height="58" rx="12" fill="${C.surfaceUp}" stroke="${C.line}"/>
      <text x="94" y="232" font-family="Inter" font-size="12" fill="${C.faint}">GOODS SUBTOTAL</text>
      <text x="94" y="253" font-family="Inter" font-size="20" font-weight="600" fill="${C.brass}">¥24,800 · £126.40</text>
      <rect x="78" y="278" width="242" height="44" rx="10" fill="${C.surfaceUp}" stroke="${C.line}"/>
      <text x="94" y="305" font-family="Inter" font-size="13" fill="${C.muted}">Proxy + EMS Share</text>
      <text x="304" y="305" text-anchor="end" font-family="Inter" font-size="14" font-weight="600" fill="${C.cyan}">£19.20</text>
      ${pill(78, 340, 242, 32, "Consolidating cuts £6.40/card", { fill: C.mintWash, stroke: C.mintStroke, color: C.mint, fontSize: 12 })}

      ${arrowRight(352, 228, 410, C.cyan)}

      <!-- Right: HMRC £135 Threshold & Fee Split -->
      ${card(420, 56, 486, 346, { fill: C.surface, stroke: C.lineStrong })}
      <text x="448" y="96" font-family="Inter" font-size="13" font-weight="600" fill="${C.faint}">UK CUSTOMS THRESHOLD CHECK</text>
      ${pill(760, 74, 120, 28, "£135 RULE", { fill: C.brassWash, stroke: C.brassStroke, color: C.brass, fontSize: 12 })}

      <!-- Threshold Bar -->
      <rect x="448" y="122" width="432" height="22" rx="11" fill="${C.surfaceUp}" stroke="${C.line}"/>
      <rect x="448" y="122" width="286" height="22" rx="11" fill="url(#${p}-mint-grad)"/>
      <line x1="752" y1="112" x2="752" y2="156" stroke="${C.brass}" stroke-width="2.5" stroke-dasharray="4 3"/>
      <text x="448" y="172" font-family="Inter" font-size="12" font-weight="600" fill="${C.mint}">£126.40 Goods (Under £135)</text>
      <text x="880" y="172" text-anchor="end" font-family="Inter" font-size="12" fill="${C.brass}">£135 Duty Line</text>

      <!-- Two scenario boxes -->
      ${card(448, 194, 206, 182, { rx: 14, fill: C.surfaceUp, stroke: C.mintStroke, shadow: false })}
      ${checkCircle(474, 222, 12, { fill: C.mint, stroke: C.bg })}
      <text x="496" y="227" font-family="Inter" font-size="14" font-weight="600" fill="${C.ink}">≤ £135 Goods</text>
      <text x="466" y="262" font-family="Inter" font-size="13" fill="${C.muted}">Customs Duty:</text>
      <text x="636" y="262" text-anchor="end" font-family="Inter" font-size="14" font-weight="600" fill="${C.mint}">£0.00</text>
      <text x="466" y="290" font-family="Inter" font-size="13" fill="${C.muted}">UK Import VAT:</text>
      <text x="636" y="290" text-anchor="end" font-family="Inter" font-size="14" font-weight="600" fill="${C.ink}">20%</text>
      <text x="466" y="318" font-family="Inter" font-size="13" fill="${C.muted}">Handling risk:</text>
      <text x="636" y="318" text-anchor="end" font-family="Inter" font-size="13" font-weight="600" fill="${C.amber}">£0–£12</text>
      <text x="466" y="354" font-family="Inter" font-size="11" fill="${C.mint}">Best unit landed cost</text>

      ${card(674, 194, 206, 182, { rx: 14, fill: C.surfaceUp, stroke: C.coralStroke, shadow: false })}
      <circle cx="700" cy="222" r="12" fill="${C.coral}"/>
      <text x="700" y="227" text-anchor="middle" font-family="Inter" font-size="14" font-weight="600" fill="${C.bg}">!</text>
      <text x="722" y="227" font-family="Inter" font-size="14" font-weight="600" fill="${C.ink}">&gt; £135 Goods</text>
      <text x="692" y="262" font-family="Inter" font-size="13" fill="${C.muted}">Import VAT:</text>
      <text x="862" y="262" text-anchor="end" font-family="Inter" font-size="14" font-weight="600" fill="${C.coral}">20% CIF</text>
      <text x="692" y="290" font-family="Inter" font-size="13" fill="${C.muted}">Courier fee:</text>
      <text x="862" y="290" text-anchor="end" font-family="Inter" font-size="14" font-weight="600" fill="${C.coral}">£8–£18</text>
      <text x="692" y="318" font-family="Inter" font-size="13" fill="${C.muted}">Tariff code:</text>
      <text x="862" y="318" text-anchor="end" font-family="Inter" font-size="13" font-weight="600" fill="${C.muted}">HS 9504</text>
      <text x="692" y="354" font-family="Inter" font-size="11" fill="${C.coral}">Collects at UK border</text>`;
    },
  },

  // ── 2. BLOG: PSA vs CGC UK Grading Breakeven (2026) ───────────────────────
  {
    slug: "blog-psa-cgc-uk-grading",
    group: "blog",
    eyebrow: "GRADING ROI",
    ogTitle: ["PSA vs CGC UK", "Grading Breakeven"],
    ogSub: "Real 2026 UK submission fees, London drop-off vs US middlemen, and the exact Gem-10 rate needed to beat raw.",
    glow: "brass",
    draw(p) {
      return `
      <!-- Left: Slab 1 CGC UK London -->
      ${card(56, 58, 250, 344, { fill: C.surface, stroke: C.cyanStroke })}
      <rect x="74" y="76" width="214" height="58" rx="10" fill="${C.cyanWash}" stroke="${C.cyanStroke}"/>
      <text x="90" y="102" font-family="Inter" font-size="12" font-weight="600" fill="${C.cyan}">CGC UK · LONDON</text>
      <text x="90" y="123" font-family="Inter" font-size="17" font-weight="600" fill="${C.ink}">GEM MINT 10</text>
      <text x="272" y="114" text-anchor="end" font-family="Inter" font-size="22" font-weight="600" fill="${C.cyan}">10</text>
      ${miniCardGlyph(118, 154, 126, 150, { fill: C.surfaceUp, stroke: C.cyan, accent: C.cyan })}
      <text x="78" y="338" font-family="Inter" font-size="13" fill="${C.muted}">Bulk tier (25+):</text>
      <text x="284" y="338" text-anchor="end" font-family="Inter" font-size="15" font-weight="600" fill="${C.mint}">~£16.80</text>
      <text x="78" y="366" font-family="Inter" font-size="13" fill="${C.muted}">UK domestic drop:</text>
      <text x="284" y="366" text-anchor="end" font-family="Inter" font-size="13" font-weight="600" fill="${C.ink}">Bloomsbury</text>

      <!-- Middle: Slab 2 PSA via UK Dealer -->
      ${card(330, 58, 250, 344, { fill: C.surface, stroke: C.brassStroke })}
      <rect x="348" y="76" width="214" height="58" rx="10" fill="${C.brassWash}" stroke="${C.brassStroke}"/>
      <text x="364" y="102" font-family="Inter" font-size="12" font-weight="600" fill="${C.brass}">PSA · UK DEALER</text>
      <text x="364" y="123" font-family="Inter" font-size="17" font-weight="600" fill="${C.ink}">GEM MT 10</text>
      <text x="546" y="114" text-anchor="end" font-family="Inter" font-size="22" font-weight="600" fill="${C.brass}">10</text>
      ${miniCardGlyph(392, 154, 126, 150, { fill: C.surfaceUp, stroke: C.brass, accent: C.brass })}
      <text x="352" y="338" font-family="Inter" font-size="13" fill="${C.muted}">All-in UK cost:</text>
      <text x="558" y="338" text-anchor="end" font-family="Inter" font-size="15" font-weight="600" fill="${C.brass}">£35–£65+</text>
      <text x="352" y="366" font-family="Inter" font-size="13" fill="${C.muted}">Liquidity:</text>
      <text x="558" y="366" text-anchor="end" font-family="Inter" font-size="13" font-weight="600" fill="${C.ink}">Highest EV</text>

      <!-- Right: Breakeven EV Panel -->
      ${card(604, 58, 300, 344, { fill: C.surface, stroke: C.lineStrong })}
      ${pill(626, 82, 168, 28, "BREAKEVEN MATH", { fill: C.mintWash, stroke: C.mintStroke, color: C.mint, fontSize: 12 })}
      <text x="626" y="144" font-family="Inter" font-size="14" fill="${C.muted}">Required Gem-10 Rate</text>
      <text x="626" y="192" font-family="Inter" font-size="44" font-weight="600" fill="${C.mint}">46.5%</text>
      <!-- Mini bar chart -->
      <line x1="626" y1="308" x2="880" y2="308" stroke="${C.line}" stroke-width="1.5"/>
      <rect x="640" y="264" width="48" height="44" rx="6" fill="${C.lineStrong}"/>
      <rect x="708" y="250" width="48" height="58" rx="6" fill="${C.cyanDeep}"/>
      <rect x="776" y="214" width="48" height="94" rx="6" fill="url(#${p}-brass-grad)"/>
      <text x="664" y="328" text-anchor="middle" font-family="Inter" font-size="11" fill="${C.faint}">Raw</text>
      <text x="732" y="328" text-anchor="middle" font-family="Inter" font-size="11" fill="${C.faint}">Grade 9</text>
      <text x="800" y="328" text-anchor="middle" font-family="Inter" font-size="11" fill="${C.brass}">Gem 10</text>
      ${pill(626, 350, 256, 32, "3× Rule: Raw ≥ £45 before submitting", { fill: C.surfaceUp, stroke: C.line, color: C.muted, fontSize: 11 })}`;
    },
  },

  // ── 3. BLOG: Cardmarket vs eBay UK vs Whatnot Seller Fees ─────────────────
  {
    slug: "blog-seller-fees-margin",
    group: "blog",
    eyebrow: "SELLER MARGINS",
    ogTitle: ["Cardmarket vs eBay", "vs Whatnot Fees"],
    ogSub: "Compare effective take rates, the Cardmarket €100 cap, UK VAT on fees, and net cash on £100–£2,500 cards.",
    glow: "mint",
    draw(p) {
      return `
      ${card(56, 52, 848, 356, { fill: C.surface, stroke: C.lineStrong })}
      <text x="88" y="92" font-family="Inter" font-size="13" font-weight="600" fill="${C.faint}">NET SELLER PAYOUT ON A £200 SINGLE CARD (UK COMMERCIAL BASELINE)</text>
      ${pill(726, 70, 148, 28, "2026 FEE AUDIT", { fill: C.mintWash, stroke: C.mintStroke, color: C.mint, fontSize: 12 })}

      <!-- Row 1: Cardmarket -->
      <text x="88" y="152" font-family="Inter" font-size="16" font-weight="600" fill="${C.ink}">Cardmarket</text>
      <text x="88" y="172" font-family="Inter" font-size="12" fill="${C.mint}">5% · capped at €100/card</text>
      <rect x="290" y="132" width="490" height="36" rx="10" fill="${C.surfaceUp}"/>
      <rect x="290" y="132" width="464" height="36" rx="10" fill="url(#${p}-mint-grad)"/>
      <text x="794" y="156" font-family="Inter" font-size="17" font-weight="600" fill="${C.mint}">£189.68</text>

      <!-- Row 2: Whatnot UK -->
      <text x="88" y="232" font-family="Inter" font-size="16" font-weight="600" fill="${C.ink}">Whatnot UK</text>
      <text x="88" y="252" font-family="Inter" font-size="12" fill="${C.cyan}">6.67% + 2.42% + VAT on fees</text>
      <rect x="290" y="212" width="490" height="36" rx="10" fill="${C.surfaceUp}"/>
      <rect x="290" y="212" width="430" height="36" rx="10" fill="url(#${p}-cyan-grad)"/>
      <text x="794" y="236" font-family="Inter" font-size="17" font-weight="600" fill="${C.cyan}">£177.80</text>

      <!-- Row 3: eBay UK Business -->
      <text x="88" y="312" font-family="Inter" font-size="16" font-weight="600" fill="${C.ink}">eBay UK Biz</text>
      <text x="88" y="332" font-family="Inter" font-size="12" fill="${C.coral}">~12.8% + £0.40 + 0.35% reg</text>
      <rect x="290" y="292" width="490" height="36" rx="10" fill="${C.surfaceUp}"/>
      <rect x="290" y="292" width="414" height="36" rx="10" fill="url(#${p}-coral-grad)"/>
      <text x="794" y="316" font-family="Inter" font-size="17" font-weight="600" fill="${C.coral}">£172.90</text>

      <!-- Bottom callout pills -->
      ${pill(88, 358, 250, 30, "Private eBay UK: 0% FVF (hobbyist)", { fill: C.surfaceUp, stroke: C.line, color: C.muted, fontSize: 11 })}
      ${pill(354, 358, 256, 30, "High-ticket >£2,000: €100 Cap wins", { fill: C.brassWash, stroke: C.brassStroke, color: C.brass, fontSize: 11 })}
      ${pill(626, 358, 248, 30, "Check 7 channels in /tools", { fill: C.cyanWash, stroke: C.cyanStroke, color: C.cyan, fontSize: 11 })}`;
    },
  },

  // ── 4. BLOG: JP vs EN Booster Box Pull Rates & Mapping ────────────────────
  {
    slug: "blog-jp-en-pull-rates",
    group: "blog",
    eyebrow: "PULL-RATE DATA",
    ogTitle: ["Japanese vs English", "Booster Box Odds"],
    ogSub: "Compare structured Japanese box collation against English variance across One Piece and Pokémon TCG.",
    glow: "violet",
    draw(p) {
      return `
      <!-- Left: Japanese Box Structured Hits -->
      ${card(56, 56, 412, 348, { fill: C.surface, stroke: C.mintStroke })}
      ${pill(82, 80, 178, 28, "JAPANESE BOX", { fill: C.mintWash, stroke: C.mintStroke, color: C.mint, fontSize: 12 })}
      <text x="442" y="100" text-anchor="end" font-family="Inter" font-size="13" font-weight="600" fill="${C.muted}">24–30 Packs · Structured</text>
      <text x="82" y="142" font-family="Inter" font-size="22" font-weight="600" fill="${C.ink}">Predictable Floor</text>

      <!-- Structured hit bars -->
      <text x="82" y="182" font-family="Inter" font-size="12" fill="${C.muted}">Guaranteed SR / AR Slot</text>
      <rect x="82" y="192" width="360" height="18" rx="9" fill="${C.surfaceUp}"/>
      <rect x="82" y="192" width="342" height="18" rx="9" fill="url(#${p}-mint-grad)"/>

      <text x="82" y="242" font-family="Inter" font-size="12" fill="${C.muted}">SEC / Alt Art Hit Band</text>
      <rect x="82" y="252" width="360" height="18" rx="9" fill="${C.surfaceUp}"/>
      <rect x="82" y="252" width="218" height="18" rx="9" fill="url(#${p}-cyan-grad)"/>

      <text x="82" y="302" font-family="Inter" font-size="12" fill="${C.muted}">Manga / Top Chase (Case Mapped)</text>
      <rect x="82" y="312" width="360" height="18" rx="9" fill="${C.surfaceUp}"/>
      <rect x="82" y="312" width="54" height="18" rx="9" fill="url(#${p}-brass-grad)"/>
      <text x="82" y="366" font-family="Inter" font-size="12" fill="${C.faint}">Note: Not legal in Western official tournaments</text>

      <!-- Right: English Box Wide Variance -->
      ${card(492, 56, 412, 348, { fill: C.surface, stroke: C.violetStroke })}
      ${pill(518, 80, 178, 28, "ENGLISH BOX", { fill: C.violetWash, stroke: C.violetStroke, color: C.violet, fontSize: 12 })}
      <text x="878" y="100" text-anchor="end" font-family="Inter" font-size="13" font-weight="600" fill="${C.muted}">24–36 Packs · High Variance</text>
      <text x="518" y="142" font-family="Inter" font-size="22" font-weight="600" fill="${C.ink}">Wider Tail Swings</text>

      <!-- Distribution curve bars -->
      <line x1="518" y1="322" x2="878" y2="322" stroke="${C.line}" stroke-width="1.5"/>
      <rect x="530" y="272" width="36" height="50" rx="6" fill="${C.coral}"/>
      <rect x="578" y="240" width="36" height="82" rx="6" fill="${C.lineStrong}"/>
      <rect x="626" y="206" width="36" height="116" rx="6" fill="${C.violetDeep}"/>
      <rect x="674" y="190" width="36" height="132" rx="6" fill="url(#${p}-violet-grad)"/>
      <rect x="722" y="220" width="36" height="102" rx="6" fill="${C.cyanDeep}"/>
      <rect x="770" y="256" width="36" height="66" rx="6" fill="${C.cyan}"/>
      <rect x="818" y="284" width="36" height="38" rx="6" fill="${C.brass}"/>
      <text x="548" y="342" text-anchor="middle" font-family="Inter" font-size="11" fill="${C.coral}">Dead</text>
      <text x="692" y="342" text-anchor="middle" font-family="Inter" font-size="11" fill="${C.violet}">Median</text>
      <text x="836" y="342" text-anchor="middle" font-family="Inter" font-size="11" fill="${C.brass}">Spike</text>
      <text x="518" y="372" font-family="Inter" font-size="12" fill="${C.faint}">Tournament legal across UK / EU / US circuits</text>`;
    },
  },

  // ── 5. BLOG: Spotting Resealed Boxes & Counterfeit Singles ────────────────
  {
    slug: "blog-counterfeit-resealed",
    group: "blog",
    eyebrow: "AUTHENTICITY",
    ogTitle: ["Spot Resealed Boxes", "& Fake TCG Singles"],
    ogSub: "A 4-point physical verification checklist: shrink-wrap seams, foil micro-texture, weight delta, and core layers.",
    glow: "brass",
    draw() {
      return `
      <!-- Left: Inspected Card + Magnifying Loupe -->
      ${card(56, 56, 372, 348, { fill: C.surface, stroke: C.cyanStroke })}
      ${miniCardGlyph(94, 92, 180, 248, { fill: C.surfaceUp, stroke: C.brass, accent: C.brass, diamond: false })}
      <!-- Foil texture waves inside card -->
      <path d="M114 148 Q184 128 254 148" fill="none" stroke="${C.cyan}" stroke-width="1.5" stroke-opacity="0.7"/>
      <path d="M114 172 Q184 152 254 172" fill="none" stroke="${C.violet}" stroke-width="1.5" stroke-opacity="0.7"/>
      <path d="M114 196 Q184 176 254 196" fill="none" stroke="${C.cyan}" stroke-width="1.5" stroke-opacity="0.7"/>
      <path d="M114 220 Q184 200 254 220" fill="none" stroke="${C.brass}" stroke-width="1.5" stroke-opacity="0.7"/>
      <path d="M114 244 Q184 224 254 244" fill="none" stroke="${C.mint}" stroke-width="1.5" stroke-opacity="0.7"/>
      <!-- Loupe lens overlay -->
      <circle cx="294" cy="216" r="78" fill="${C.bg}" fill-opacity="0.92" stroke="${C.cyan}" stroke-width="3.5"/>
      <circle cx="294" cy="216" r="64" fill="none" stroke="${C.cyanStroke}" stroke-width="1.5" stroke-dasharray="5 4"/>
      <path d="M246 200 Q294 178 342 200" fill="none" stroke="${C.cyan}" stroke-width="2.5"/>
      <path d="M246 218 Q294 196 342 218" fill="none" stroke="${C.mint}" stroke-width="2.5"/>
      <path d="M246 236 Q294 214 342 236" fill="none" stroke="${C.brass}" stroke-width="2.5"/>
      <text x="294" y="264" text-anchor="middle" font-family="Inter" font-size="11" font-weight="600" fill="${C.cyan}">10× RELIEF</text>
      <text x="94" y="376" font-family="Inter" font-size="13" font-weight="600" fill="${C.muted}">Directional foil fingerprint test</text>

      <!-- Right: 4-Point Physical Checklist -->
      ${card(452, 56, 452, 348, { fill: C.surface, stroke: C.lineStrong })}
      <text x="480" y="96" font-family="Inter" font-size="13" font-weight="600" fill="${C.faint}">4-POINT AUTHENTICITY PROTOCOL</text>

      ${card(480, 114, 396, 56, { rx: 12, fill: C.surfaceUp, stroke: C.mintStroke, shadow: false })}
      ${checkCircle(508, 142, 12, { fill: C.mint, stroke: C.bg })}
      <text x="532" y="138" font-family="Inter" font-size="14" font-weight="600" fill="${C.ink}">01 · Shrink Wrap &amp; Air Vents</text>
      <text x="532" y="157" font-family="Inter" font-size="12" fill="${C.muted}">Factory-tight seams · no heat-gun wrinkles</text>

      ${card(480, 182, 396, 56, { rx: 12, fill: C.surfaceUp, stroke: C.cyanStroke, shadow: false })}
      ${checkCircle(508, 210, 12, { fill: C.cyan, stroke: C.bg })}
      <text x="532" y="206" font-family="Inter" font-size="14" font-weight="600" fill="${C.ink}">02 · Directional Foil Texture</text>
      <text x="532" y="225" font-family="Inter" font-size="12" fill="${C.muted}">Smooth glossy alt-art / SIR = immediate red flag</text>

      ${card(480, 250, 396, 56, { rx: 12, fill: C.surfaceUp, stroke: C.brassStroke, shadow: false })}
      ${checkCircle(508, 278, 12, { fill: C.brass, stroke: C.bg })}
      <text x="532" y="274" font-family="Inter" font-size="14" font-weight="600" fill="${C.ink}">03 · Precision Scale Weight</text>
      <text x="532" y="293" font-family="Inter" font-size="12" fill="${C.muted}">Compare sealed box mass against set baseline</text>

      ${card(480, 318, 396, 56, { rx: 12, fill: C.surfaceUp, stroke: C.violetStroke, shadow: false })}
      ${checkCircle(508, 346, 12, { fill: C.violet, stroke: C.bg })}
      <text x="532" y="342" font-family="Inter" font-size="14" font-weight="600" fill="${C.ink}">04 · Black Core &amp; Back Ink</text>
      <text x="532" y="361" font-family="Inter" font-size="12" fill="${C.muted}">Crisp rosette print · authentic inner security layer</text>`;
    },
  },

  // ── 6. BLOG: Hypergeometric Deck Math & Mulligan Guide ────────────────────
  {
    slug: "blog-hypergeometric-mulligan",
    group: "blog",
    eyebrow: "COMPETITIVE MATH",
    ogTitle: ["TCG Hypergeometric", "& Mulligan Playbook"],
    ogSub: "Build consistent 50- and 60-card decks across One Piece, Pokémon 6-prize risk, MTG London, and Lorcana.",
    glow: "cyan",
    draw(p) {
      return `
      ${card(56, 54, 534, 352, { fill: C.surface, stroke: C.cyanStroke })}
      <text x="84" y="92" font-family="Inter" font-size="13" font-weight="600" fill="${C.faint}">TURN-1 HIT PROBABILITY · 50-CARD DECK (ONE PIECE MULLIGAN)</text>
      <!-- Axes -->
      <line x1="94" y1="326" x2="556" y2="326" stroke="${C.lineStrong}" stroke-width="1.5"/>
      <line x1="94" y1="126" x2="94" y2="326" stroke="${C.lineStrong}" stroke-width="1.5"/>
      <!-- Grid lines -->
      <line x1="94" y1="276" x2="556" y2="276" stroke="${C.line}" stroke-dasharray="4 4"/>
      <line x1="94" y1="226" x2="556" y2="226" stroke="${C.line}" stroke-dasharray="4 4"/>
      <line x1="94" y1="176" x2="556" y2="176" stroke="${C.line}" stroke-dasharray="4 4"/>

      <!-- Paired bars for 4 / 8 / 12 copies (No Mull vs With Mull) -->
      <rect x="136" y="256" width="38" height="70" rx="6" fill="${C.lineStrong}"/>
      <rect x="180" y="206" width="38" height="120" rx="6" fill="url(#${p}-cyan-grad)"/>
      <text x="177" y="348" text-anchor="middle" font-family="Inter" font-size="12" fill="${C.muted}">4 Copies</text>
      <text x="199" y="196" text-anchor="middle" font-family="Inter" font-size="12" font-weight="600" fill="${C.cyan}">57.5%</text>

      <rect x="284" y="208" width="38" height="118" rx="6" fill="${C.lineStrong}"/>
      <rect x="328" y="154" width="38" height="172" rx="6" fill="url(#${p}-mint-grad)"/>
      <text x="325" y="348" text-anchor="middle" font-family="Inter" font-size="12" fill="${C.muted}">8 Copies</text>
      <text x="347" y="144" text-anchor="middle" font-family="Inter" font-size="12" font-weight="600" fill="${C.mint}">83.7%</text>

      <rect x="432" y="172" width="38" height="154" rx="6" fill="${C.lineStrong}"/>
      <rect x="476" y="136" width="38" height="190" rx="6" fill="url(#${p}-brass-grad)"/>
      <text x="473" y="348" text-anchor="middle" font-family="Inter" font-size="12" fill="${C.muted}">12 Copies</text>
      <text x="495" y="128" text-anchor="middle" font-family="Inter" font-size="12" font-weight="600" fill="${C.brass}">94.5%</text>

      ${pill(94, 366, 178, 26, "Grey = Opening 5 only", { fill: C.surfaceUp, stroke: C.line, color: C.muted, fontSize: 11 })}
      ${pill(284, 366, 198, 26, "Coloured = With Mulligan", { fill: C.cyanWash, stroke: C.cyanStroke, color: C.cyan, fontSize: 11 })}

      <!-- Right: Game Rules Cards -->
      ${card(614, 54, 290, 352, { fill: C.surface, stroke: C.lineStrong })}
      <text x="640" y="92" font-family="Inter" font-size="13" font-weight="600" fill="${C.faint}">RULE-EXACT MODELS</text>
      ${card(636, 110, 246, 60, { rx: 12, fill: C.surfaceUp, stroke: C.cyanStroke, shadow: false })}
      <text x="652" y="135" font-family="Inter" font-size="14" font-weight="600" fill="${C.cyan}">One Piece TCG</text>
      <text x="652" y="155" font-family="Inter" font-size="12" fill="${C.muted}">50 cards · 5-card full redraw</text>

      ${card(636, 182, 246, 60, { rx: 12, fill: C.surfaceUp, stroke: C.brassStroke, shadow: false })}
      <text x="652" y="207" font-family="Inter" font-size="14" font-weight="600" fill="${C.brass}">Pokémon TCG</text>
      <text x="652" y="227" font-family="Inter" font-size="12" fill="${C.muted}">60 cards · 6-prize lockout check</text>

      ${card(636, 254, 246, 60, { rx: 12, fill: C.surfaceUp, stroke: C.violetStroke, shadow: false })}
      <text x="652" y="279" font-family="Inter" font-size="14" font-weight="600" fill="${C.violet}">Magic: The Gathering</text>
      <text x="652" y="299" font-family="Inter" font-size="12" fill="${C.muted}">London mulligan · 60 / 99 deck</text>

      ${card(636, 326, 246, 60, { rx: 12, fill: C.surfaceUp, stroke: C.mintStroke, shadow: false })}
      <text x="652" y="351" font-family="Inter" font-size="14" font-weight="600" fill="${C.mint}">Disney Lorcana</text>
      <text x="652" y="371" font-family="Inter" font-size="12" fill="${C.muted}">Selective alter · keep hits</text>`;
    },
  },

  // ── 7. BLOG: JP -> EU -> UK Cross-Market Price Lag & FX Corridor ──────────
  {
    slug: "blog-cross-market-fx-lag",
    group: "blog",
    eyebrow: "MARKET TELEMETRY",
    ogTitle: ["JP · EU · US Card", "Price Corridor Math"],
    ogSub: "How Japanese set releases, ECB FX shifts, and regional liquidity spreads move UK and European single prices.",
    glow: "mint",
    draw(p) {
      return `
      <!-- 3 Regional Nodes -->
      ${card(52, 72, 248, 224, { fill: C.surface, stroke: C.brassStroke })}
      ${pill(74, 96, 114, 26, "TOKYO · JPY", { fill: C.brassWash, stroke: C.brassStroke, color: C.brass, fontSize: 11 })}
      <text x="74" y="152" font-family="Inter" font-size="20" font-weight="600" fill="${C.ink}">CardRush</text>
      <text x="74" y="178" font-family="Inter" font-size="13" fill="${C.muted}">Earliest meta price signal</text>
      <text x="74" y="232" font-family="Inter" font-size="28" font-weight="600" fill="${C.brass}">¥18,800</text>
      <text x="74" y="262" font-family="Inter" font-size="12" fill="${C.faint}">Lead indicator · Day 0</text>

      ${arrowRight(308, 184, 352, C.brass)}

      ${card(360, 72, 248, 224, { fill: C.surface, stroke: C.cyanStroke })}
      ${pill(382, 96, 118, 26, "EUROPE · EUR", { fill: C.cyanWash, stroke: C.cyanStroke, color: C.cyan, fontSize: 11 })}
      <text x="382" y="152" font-family="Inter" font-size="20" font-weight="600" fill="${C.ink}">Cardmarket</text>
      <text x="382" y="178" font-family="Inter" font-size="13" fill="${C.muted}">Cross-border EU floor</text>
      <text x="382" y="232" font-family="Inter" font-size="28" font-weight="600" fill="${C.cyan}">€124.50</text>
      <text x="382" y="262" font-family="Inter" font-size="12" fill="${C.faint}">ECB FX normalised</text>

      ${arrowRight(616, 184, 660, C.cyan)}

      ${card(668, 72, 240, 224, { fill: C.surface, stroke: C.mintStroke })}
      ${pill(690, 96, 134, 26, "DERIVED · GBP", { fill: C.mintWash, stroke: C.mintStroke, color: C.mint, fontSize: 11 })}
      <text x="690" y="152" font-family="Inter" font-size="20" font-weight="600" fill="${C.ink}">UK Telemetry</text>
      <text x="690" y="178" font-family="Inter" font-size="13" fill="${C.muted}">Landed spread &amp; index</text>
      <text x="690" y="232" font-family="Inter" font-size="28" font-weight="600" fill="${C.mint}">£108.90</text>
      <text x="690" y="262" font-family="Inter" font-size="12" fill="${C.faint}">ctcg.market-derived/v1</text>

      <!-- Bottom waveform telemetry strip -->
      ${card(52, 318, 856, 86, { rx: 14, fill: C.surfaceUp, stroke: C.line })}
      <text x="78" y="348" font-family="Inter" font-size="12" font-weight="600" fill="${C.faint}">CROSS-MARKET SPREAD AFTER ECB FX + IMPORT FRICTION</text>
      <path d="M78 386 L180 374 L280 382 L380 364 L490 370 L610 354 L730 360 L860 348" fill="none" stroke="url(#${p}-mint-grad)" stroke-width="3" stroke-linecap="round"/>
      <circle cx="860" cy="348" r="5" fill="${C.mint}"/>
      ${pill(680, 358, 198, 28, "Live ECB FX · 0 Fabricated Quotes", { fill: C.surface, stroke: C.mintStroke, color: C.mint, fontSize: 11 })}`;
    },
  },

  // ── 8. BLOG: Canonical Card Identity & Agentic TCG Data ───────────────────
  {
    slug: "blog-open-sku-agentic-catalog",
    group: "blog",
    eyebrow: "OPEN SPECS & MCP",
    ogTitle: ["Canonical Card SKUs", "& Agentic TCG Data"],
    ogSub: "Why trading card catalogs break across languages and how CTCG-SKU-v1, JSON-LD, and Data MCP keep records aligned.",
    glow: "violet",
    draw() {
      return `
      <!-- Top: Parsed SKU Token Strip -->
      ${card(56, 54, 848, 150, { fill: C.surface, stroke: C.violetStroke })}
      <text x="84" y="88" font-family="Inter" font-size="12" font-weight="600" fill="${C.faint}">CANONICAL CARD IDENTIFIER · CTCG-SKU-V1 (CC0)</text>
      ${pill(756, 68, 122, 26, "OPEN STANDARD", { fill: C.violetWash, stroke: C.violetStroke, color: C.violet, fontSize: 11 })}

      ${card(84, 108, 134, 72, { rx: 12, fill: C.cyanWash, stroke: C.cyanStroke, shadow: false })}
      <text x="151" y="142" text-anchor="middle" font-family="Inter" font-size="22" font-weight="600" fill="${C.cyan}">OP</text>
      <text x="151" y="164" text-anchor="middle" font-family="Inter" font-size="11" fill="${C.muted}">GAME</text>

      ${card(242, 108, 134, 72, { rx: 12, fill: C.brassWash, stroke: C.brassStroke, shadow: false })}
      <text x="309" y="142" text-anchor="middle" font-family="Inter" font-size="22" font-weight="600" fill="${C.brass}">OP01</text>
      <text x="309" y="164" text-anchor="middle" font-family="Inter" font-size="11" fill="${C.muted}">SET CODE</text>

      ${card(400, 108, 134, 72, { rx: 12, fill: C.mintWash, stroke: C.mintStroke, shadow: false })}
      <text x="467" y="142" text-anchor="middle" font-family="Inter" font-size="22" font-weight="600" fill="${C.mint}">016</text>
      <text x="467" y="164" text-anchor="middle" font-family="Inter" font-size="11" fill="${C.muted}">NUMBER</text>

      ${card(558, 108, 134, 72, { rx: 12, fill: C.violetWash, stroke: C.violetStroke, shadow: false })}
      <text x="625" y="142" text-anchor="middle" font-family="Inter" font-size="22" font-weight="600" fill="${C.violet}">JA</text>
      <text x="625" y="164" text-anchor="middle" font-family="Inter" font-size="11" fill="${C.muted}">LANGUAGE</text>

      ${card(716, 108, 160, 72, { rx: 12, fill: C.surfaceUp, stroke: C.lineStrong, shadow: false })}
      <text x="796" y="142" text-anchor="middle" font-family="Inter" font-size="22" font-weight="600" fill="${C.ink}">AA-P1</text>
      <text x="796" y="164" text-anchor="middle" font-family="Inter" font-size="11" fill="${C.muted}">VARIANT</text>

      <!-- Bottom: 3 Machine-Readable Endpoints -->
      ${card(56, 232, 266, 172, { fill: C.surface, stroke: C.cyanStroke })}
      <text x="82" y="268" font-family="Inter" font-size="13" font-weight="600" fill="${C.cyan}">/api/v1/manifest</text>
      <text x="82" y="296" font-family="Inter" font-size="14" font-weight="600" fill="${C.ink}">Read-Only Discovery</text>
      <text x="82" y="324" font-family="Inter" font-size="12" fill="${C.muted}">OpenAPI + llms.txt +</text>
      <text x="82" y="344" font-family="Inter" font-size="12" fill="${C.muted}">rights-tagged envelopes</text>
      ${pill(82, 362, 134, 24, "Zero auth needed", { fill: C.cyanWash, stroke: C.cyanStroke, color: C.cyan, fontSize: 11 })}

      ${card(347, 232, 266, 172, { fill: C.surface, stroke: C.violetStroke })}
      <text x="373" y="268" font-family="Inter" font-size="13" font-weight="600" fill="${C.violet}">/.well-known/mcp.json</text>
      <text x="373" y="296" font-family="Inter" font-size="14" font-weight="600" fill="${C.ink}">Standard Data MCP</text>
      <text x="373" y="324" font-family="Inter" font-size="12" fill="${C.muted}">Typed card search, pull</text>
      <text x="373" y="344" font-family="Inter" font-size="12" fill="${C.muted}">rates &amp; market telemetry</text>
      ${pill(373, 362, 140, 24, "Agent-ready JSON", { fill: C.violetWash, stroke: C.violetStroke, color: C.violet, fontSize: 11 })}

      ${card(638, 232, 266, 172, { fill: C.surface, stroke: C.mintStroke })}
      <text x="664" y="268" font-family="Inter" font-size="13" font-weight="600" fill="${C.mint}">/standards/card-data</text>
      <text x="664" y="296" font-family="Inter" font-size="14" font-weight="600" fill="${C.ink}">Provenance First</text>
      <text x="664" y="324" font-family="Inter" font-size="12" fill="${C.muted}">Separates raw display quotes</text>
      <text x="664" y="344" font-family="Inter" font-size="12" fill="${C.muted}">from derived indices</text>
      ${pill(664, 362, 132, 24, "CC0 specification", { fill: C.mintWash, stroke: C.mintStroke, color: C.mint, fontSize: 11 })}`;
    },
  },

  // ── 9. GUIDE: Read a Card, One Detail at a Time ───────────────────────────
  {
    slug: "guide-read-a-card",
    group: "guide",
    eyebrow: "IDENTIFICATION GUIDE",
    ogTitle: ["Read a Trading Card", "Detail by Detail"],
    ogSub: "Separate card identity, set printing, language stamp, and physical copy before comparing market prices.",
    glow: "cyan",
    draw() {
      return `
      <!-- Center architectural card -->
      ${card(322, 42, 316, 376, { rx: 20, fill: C.surfaceUp, stroke: C.brass, strokeWidth: 2.2 })}
      <rect x="342" y="62" width="276" height="36" rx="8" fill="${C.surface}" stroke="${C.line}"/>
      <text x="358" y="85" font-family="Inter" font-size="14" font-weight="600" fill="${C.ink}">CARD IDENTITY</text>
      <text x="602" y="85" text-anchor="end" font-family="Inter" font-size="13" font-weight="600" fill="${C.cyan}">COST 4</text>
      <!-- Art window -->
      <rect x="342" y="110" width="276" height="164" rx="10" fill="${C.bg}" stroke="${C.cyanStroke}"/>
      <polygon points="480,140 536,192 480,244 424,192" fill="${C.cyanWash}" stroke="${C.cyan}" stroke-width="2"/>
      <polygon points="480,162 510,192 480,222 450,192" fill="${C.brass}" fill-opacity="0.85"/>
      <!-- Rules & Footer -->
      <rect x="342" y="286" width="276" height="68" rx="8" fill="${C.surface}" stroke="${C.line}"/>
      <rect x="358" y="304" width="188" height="9" rx="4.5" fill="${C.lineStrong}"/>
      <rect x="358" y="324" width="142" height="9" rx="4.5" fill="${C.line}"/>
      <rect x="342" y="366" width="136" height="32" rx="8" fill="${C.brassWash}" stroke="${C.brassStroke}"/>
      <text x="410" y="387" text-anchor="middle" font-family="Inter" font-size="13" font-weight="600" fill="${C.brass}">OP01-016 · SR</text>
      <rect x="490" y="366" width="128" height="32" rx="8" fill="${C.mintWash}" stroke="${C.mintStroke}"/>
      <text x="554" y="387" text-anchor="middle" font-family="Inter" font-size="13" font-weight="600" fill="${C.mint}">EN · ALT ART</text>

      <!-- Left callout pointers -->
      ${card(46, 70, 224, 72, { rx: 12, fill: C.surface, stroke: C.cyanStroke })}
      <text x="66" y="100" font-family="Inter" font-size="13" font-weight="600" fill="${C.cyan}">01 · Name &amp; Rules Text</text>
      <text x="66" y="122" font-family="Inter" font-size="12" fill="${C.muted}">Same game piece across reprints</text>
      <line x1="270" y1="106" x2="342" y2="82" stroke="${C.cyan}" stroke-width="2" stroke-dasharray="4 3"/>

      ${card(46, 326, 224, 72, { rx: 12, fill: C.surface, stroke: C.brassStroke })}
      <text x="66" y="356" font-family="Inter" font-size="13" font-weight="600" fill="${C.brass}">02 · Set &amp; Number</text>
      <text x="66" y="378" font-family="Inter" font-size="12" fill="${C.muted}">Pins exact release &amp; rarity code</text>
      <line x1="270" y1="364" x2="342" y2="382" stroke="${C.brass}" stroke-width="2" stroke-dasharray="4 3"/>

      <!-- Right callout pointers -->
      ${card(690, 144, 224, 76, { rx: 12, fill: C.surface, stroke: C.violetStroke })}
      <text x="710" y="174" font-family="Inter" font-size="13" font-weight="600" fill="${C.violet}">03 · Foil &amp; Parallel</text>
      <text x="710" y="196" font-family="Inter" font-size="12" fill="${C.muted}">Base vs Alt Art · 10× price gap</text>
      <line x1="690" y1="184" x2="618" y2="192" stroke="${C.violet}" stroke-width="2" stroke-dasharray="4 3"/>

      ${card(690, 326, 224, 72, { rx: 12, fill: C.surface, stroke: C.mintStroke })}
      <text x="710" y="356" font-family="Inter" font-size="13" font-weight="600" fill="${C.mint}">04 · Language &amp; Copy</text>
      <text x="710" y="378" font-family="Inter" font-size="12" fill="${C.muted}">JP vs EN legality &amp; condition</text>
      <line x1="690" y1="364" x2="618" y2="382" stroke="${C.mint}" stroke-width="2" stroke-dasharray="4 3"/>`;
    },
  },

  // ── 10. GUIDE: Every Way to Buy a Card ────────────────────────────────────
  {
    slug: "guide-buying-cards",
    group: "guide",
    eyebrow: "BUYING HANDBOOK",
    ogTitle: ["Every Way to Buy", "a Trading Card"],
    ogSub: "Compare European singles on Cardmarket, importing from Japan via proxy, and graded slabs with honest costs.",
    glow: "mint",
    draw() {
      return `
      <!-- 3-route comparison grid -->
      ${card(50, 56, 272, 348, { fill: C.surface, stroke: C.cyanStroke })}
      ${pill(74, 82, 138, 28, "ROUTE 01 · EU/UK", { fill: C.cyanWash, stroke: C.cyanStroke, color: C.cyan, fontSize: 11 })}
      <text x="74" y="144" font-family="Inter" font-size="22" font-weight="600" fill="${C.ink}">Cardmarket</text>
      <text x="74" y="170" font-family="Inter" font-size="13" fill="${C.muted}">Broadest EU/UK raw depth</text>
      <line x1="74" y1="194" x2="298" y2="194" stroke="${C.line}"/>
      <text x="74" y="226" font-family="Inter" font-size="13" fill="${C.faint}">Typical wait</text>
      <text x="298" y="226" text-anchor="end" font-family="Inter" font-size="14" font-weight="600" fill="${C.ink}">3–9 days</text>
      <text x="74" y="260" font-family="Inter" font-size="13" fill="${C.faint}">Buyer protection</text>
      <text x="298" y="260" text-anchor="end" font-family="Inter" font-size="14" font-weight="600" fill="${C.mint}">Trustee</text>
      <text x="74" y="294" font-family="Inter" font-size="13" fill="${C.faint}">Watch out for</text>
      <text x="298" y="294" text-anchor="end" font-family="Inter" font-size="13" font-weight="600" fill="${C.amber}">Postage split</text>
      ${pill(74, 344, 224, 32, "Best for English singles", { fill: C.cyanWash, stroke: C.cyanStroke, color: C.cyan, fontSize: 12 })}

      ${card(344, 56, 272, 348, { fill: C.surface, stroke: C.brassStroke })}
      ${pill(368, 82, 138, 28, "ROUTE 02 · JAPAN", { fill: C.brassWash, stroke: C.brassStroke, color: C.brass, fontSize: 11 })}
      <text x="368" y="144" font-family="Inter" font-size="22" font-weight="600" fill="${C.ink}">Japan Proxy</text>
      <text x="368" y="170" font-family="Inter" font-size="13" fill="${C.muted}">CardRush + Remambo haul</text>
      <line x1="368" y1="194" x2="592" y2="194" stroke="${C.line}"/>
      <text x="368" y="226" font-family="Inter" font-size="13" fill="${C.faint}">Typical wait</text>
      <text x="592" y="226" text-anchor="end" font-family="Inter" font-size="14" font-weight="600" fill="${C.ink}">10–21 days</text>
      <text x="368" y="260" font-family="Inter" font-size="13" fill="${C.faint}">Key threshold</text>
      <text x="592" y="260" text-anchor="end" font-family="Inter" font-size="14" font-weight="600" fill="${C.brass}">£135 / €150</text>
      <text x="368" y="294" font-family="Inter" font-size="13" fill="${C.faint}">Watch out for</text>
      <text x="592" y="294" text-anchor="end" font-family="Inter" font-size="13" font-weight="600" fill="${C.amber}">20% VAT + EMS</text>
      ${pill(368, 344, 224, 32, "Best for Japanese bulk hauls", { fill: C.brassWash, stroke: C.brassStroke, color: C.brass, fontSize: 12 })}

      ${card(638, 56, 272, 348, { fill: C.surface, stroke: C.violetStroke })}
      ${pill(662, 82, 152, 28, "ROUTE 03 · SLABS", { fill: C.violetWash, stroke: C.violetStroke, color: C.violet, fontSize: 11 })}
      <text x="662" y="144" font-family="Inter" font-size="22" font-weight="600" fill="${C.ink}">Graded Slabs</text>
      <text x="662" y="170" font-family="Inter" font-size="13" fill="${C.muted}">Verified condition &amp; cert</text>
      <line x1="662" y1="194" x2="886" y2="194" stroke="${C.line}"/>
      <text x="662" y="226" font-family="Inter" font-size="13" fill="${C.faint}">Grade 9 vs 10</text>
      <text x="886" y="226" text-anchor="end" font-family="Inter" font-size="14" font-weight="600" fill="${C.mint}">9 ≈ Raw price</text>
      <text x="662" y="260" font-family="Inter" font-size="13" fill="${C.faint}">Cert check</text>
      <text x="886" y="260" text-anchor="end" font-family="Inter" font-size="14" font-weight="600" fill="${C.ink}">PSA / CGC</text>
      <text x="662" y="294" font-family="Inter" font-size="13" fill="${C.faint}">Watch out for</text>
      <text x="886" y="294" text-anchor="end" font-family="Inter" font-size="13" font-weight="600" fill="${C.amber}">Slab premium</text>
      ${pill(662, 344, 224, 32, "Compare raw EV first", { fill: C.violetWash, stroke: C.violetStroke, color: C.violet, fontSize: 12 })}`;
    },
  },

  // ── 11. GUIDE: Condition & Grading Standards ──────────────────────────────
  {
    slug: "guide-condition-grading",
    group: "guide",
    eyebrow: "CONDITION GUIDE",
    ogTitle: ["Card Condition &", "Grading Standards"],
    ogSub: "Assess surface wear, corners, edge whitening, and centering ratios against published PSA and CGC criteria.",
    glow: "cyan",
    draw() {
      return `
      <!-- Left: Card with 4 inspection zones -->
      ${card(64, 52, 286, 356, { rx: 18, fill: C.surfaceUp, stroke: C.cyanStroke, strokeWidth: 2 })}
      <!-- Centering guide lines -->
      <rect x="92" y="80" width="230" height="300" rx="10" fill="${C.bg}" stroke="${C.cyan}" stroke-width="1.5" stroke-dasharray="6 4"/>
      <line x1="207" y1="68" x2="207" y2="392" stroke="${C.cyan}" stroke-opacity="0.4" stroke-width="1.5"/>
      <line x1="78" y1="230" x2="336" y2="230" stroke="${C.cyan}" stroke-opacity="0.4" stroke-width="1.5"/>
      <!-- Corner highlight circles -->
      <circle cx="92" cy="80" r="16" fill="${C.mintWash}" stroke="${C.mint}" stroke-width="2"/>
      <circle cx="322" cy="80" r="16" fill="${C.mintWash}" stroke="${C.mint}" stroke-width="2"/>
      <circle cx="92" cy="380" r="16" fill="${C.brassWash}" stroke="${C.brass}" stroke-width="2"/>
      <circle cx="322" cy="380" r="16" fill="${C.mintWash}" stroke="${C.mint}" stroke-width="2"/>
      ${pill(136, 214, 142, 32, "52 / 48 CENTER", { fill: C.cyanWash, stroke: C.cyan, color: C.cyan, fontSize: 12 })}

      <!-- Right: 4 Pillars + Grade Scale -->
      ${card(382, 52, 520, 356, { fill: C.surface, stroke: C.lineStrong })}
      <text x="412" y="92" font-family="Inter" font-size="13" font-weight="600" fill="${C.faint}">FOUR PUBLISHED SUBGRADE PILLARS</text>

      ${card(412, 110, 222, 92, { rx: 12, fill: C.surfaceUp, stroke: C.cyanStroke, shadow: false })}
      <text x="430" y="140" font-family="Inter" font-size="15" font-weight="600" fill="${C.cyan}">Centering</text>
      <text x="430" y="164" font-family="Inter" font-size="12" fill="${C.muted}">PSA 10 front ≤ 55/45</text>
      <text x="430" y="184" font-family="Inter" font-size="12" fill="${C.faint}">Back ≤ 75/25 tolerance</text>

      ${card(650, 110, 222, 92, { rx: 12, fill: C.surfaceUp, stroke: C.mintStroke, shadow: false })}
      <text x="668" y="140" font-family="Inter" font-size="15" font-weight="600" fill="${C.mint}">Corners</text>
      <text x="668" y="164" font-family="Inter" font-size="12" fill="${C.muted}">Sharp factory cut radius</text>
      <text x="668" y="184" font-family="Inter" font-size="12" fill="${C.faint}">Zero white dots under light</text>

      ${card(412, 218, 222, 92, { rx: 12, fill: C.surfaceUp, stroke: C.brassStroke, shadow: false })}
      <text x="430" y="248" font-family="Inter" font-size="15" font-weight="600" fill="${C.brass}">Edges</text>
      <text x="430" y="272" font-family="Inter" font-size="12" fill="${C.muted}">Clean foil bevel &amp; trim</text>
      <text x="430" y="292" font-family="Inter" font-size="12" fill="${C.faint}">No silvering or chipping</text>

      ${card(650, 218, 222, 92, { rx: 12, fill: C.surfaceUp, stroke: C.violetStroke, shadow: false })}
      <text x="668" y="248" font-family="Inter" font-size="15" font-weight="600" fill="${C.violet}">Surface</text>
      <text x="668" y="272" font-family="Inter" font-size="12" fill="${C.muted}">Print lines &amp; micro-dents</text>
      <text x="668" y="292" font-family="Inter" font-size="12" fill="${C.faint}">Inspect at 45° raking light</text>

      <!-- Raw condition bar -->
      ${pill(412, 338, 84, 34, "NM", { fill: C.mintWash, stroke: C.mintStroke, color: C.mint, fontSize: 13 })}
      ${pill(508, 338, 84, 34, "LP", { fill: C.cyanWash, stroke: C.cyanStroke, color: C.cyan, fontSize: 13 })}
      ${pill(604, 338, 84, 34, "MP", { fill: C.brassWash, stroke: C.brassStroke, color: C.brass, fontSize: 13 })}
      ${pill(700, 338, 84, 34, "HP", { fill: C.coralWash, stroke: C.coralStroke, color: C.coral, fontSize: 13 })}
      ${pill(796, 338, 76, 34, "DMG", { fill: C.surfaceUp, stroke: C.line, color: C.faint, fontSize: 12 })}`;
    },
  },

  // ── 12. GUIDE: Condition Checklist & Border Ratios ────────────────────────
  {
    slug: "guide-condition-checklist",
    group: "guide",
    eyebrow: "PRINTABLE WORKSHEET",
    ogTitle: ["Condition Checklist", "& Centering Ratios"],
    ogSub: "Manual inspection sheet for edges, surfaces, and exact front/back millimeter centering ratios in page memory.",
    glow: "cyan",
    draw() {
      return `
      ${card(64, 50, 476, 360, { fill: C.surface, stroke: C.lineStrong })}
      <text x="92" y="88" font-family="Inter" font-size="13" font-weight="600" fill="${C.cyan}">INSPECTION WORKSHEET · PAGE-MEMORY ONLY</text>
      <!-- Checklist rows -->
      ${checkCircle(108, 134, 11, { fill: C.mint, stroke: C.bg })}
      <text x="132" y="139" font-family="Inter" font-size="14" font-weight="600" fill="${C.ink}">Front surface checked under raking lamp</text>
      <line x1="92" y1="162" x2="512" y2="162" stroke="${C.line}"/>

      ${checkCircle(108, 192, 11, { fill: C.mint, stroke: C.bg })}
      <text x="132" y="197" font-family="Inter" font-size="14" font-weight="600" fill="${C.ink}">Four corners inspected front &amp; back</text>
      <line x1="92" y1="220" x2="512" y2="220" stroke="${C.line}"/>

      ${checkCircle(108, 250, 11, { fill: C.mint, stroke: C.bg })}
      <text x="132" y="255" font-family="Inter" font-size="14" font-weight="600" fill="${C.ink}">Edge silvering &amp; whitening disclosed</text>
      <line x1="92" y1="278" x2="512" y2="278" stroke="${C.line}"/>

      ${checkCircle(108, 308, 11, { fill: C.brass, stroke: C.bg })}
      <text x="132" y="313" font-family="Inter" font-size="14" font-weight="600" fill="${C.ink}">Millimeter borders measured (L/R · T/B)</text>
      ${pill(92, 348, 420, 34, "Zero uploads · Print-ready buyer disclosure record", { fill: C.surfaceUp, stroke: C.line, color: C.muted, fontSize: 12 })}

      <!-- Right: Caliper Ratio Calculator Visual -->
      ${card(566, 50, 336, 360, { fill: C.surface, stroke: C.cyanStroke })}
      <text x="594" y="88" font-family="Inter" font-size="13" font-weight="600" fill="${C.faint}">BORDER RATIO MATH</text>
      ${card(594, 108, 280, 112, { rx: 12, fill: C.surfaceUp, stroke: C.cyanStroke, shadow: false })}
      <text x="612" y="136" font-family="Inter" font-size="12" fill="${C.muted}">LEFT / RIGHT BORDERS</text>
      <text x="612" y="168" font-family="Inter" font-size="24" font-weight="600" fill="${C.cyan}">2.4mm / 2.6mm</text>
      <text x="612" y="198" font-family="Inter" font-size="14" font-weight="600" fill="${C.mint}">Ratio: 48.0 / 52.0 ✓</text>

      ${card(594, 238, 280, 112, { rx: 12, fill: C.surfaceUp, stroke: C.brassStroke, shadow: false })}
      <text x="612" y="266" font-family="Inter" font-size="12" fill="${C.muted}">TOP / BOTTOM BORDERS</text>
      <text x="612" y="298" font-family="Inter" font-size="24" font-weight="600" fill="${C.brass}">2.7mm / 2.3mm</text>
      <text x="612" y="328" font-family="Inter" font-size="14" font-weight="600" fill="${C.mint}">Ratio: 54.0 / 46.0 ✓</text>
      <text x="734" y="384" text-anchor="middle" font-family="Inter" font-size="11" fill="${C.faint}">Arithmetic only · no synthetic grade</text>`;
    },
  },

  // ── 13. GUIDE: Ordering From Japan ────────────────────────────────────────
  {
    slug: "guide-from-japan",
    group: "guide",
    eyebrow: "JAPAN PROXY GUIDE",
    ogTitle: ["Ordering Cards From", "Japan Step by Step"],
    ogSub: "Direct CardRush links, condition rank translations, Remambo proxy consolidation, and UK/EU customs clarity.",
    glow: "brass",
    draw() {
      return `
      <!-- 4-step pipeline cards -->
      ${card(42, 76, 196, 282, { rx: 16, fill: C.surface, stroke: C.brassStroke })}
      ${pill(60, 100, 74, 24, "STEP 01", { fill: C.brassWash, stroke: C.brassStroke, color: C.brass, fontSize: 11 })}
      <text x="60" y="156" font-family="Inter" font-size="18" font-weight="600" fill="${C.ink}">CardRush</text>
      <text x="60" y="182" font-family="Inter" font-size="12" fill="${C.muted}">Pick JP singles by</text>
      <text x="60" y="200" font-family="Inter" font-size="12" fill="${C.muted}">condition rank</text>
      ${pill(60, 232, 72, 26, "状態A", { fill: C.mintWash, stroke: C.mintStroke, color: C.mint, fontSize: 12 })}
      ${pill(140, 232, 76, 26, "状態A-", { fill: C.cyanWash, stroke: C.cyanStroke, color: C.cyan, fontSize: 12 })}
      <text x="60" y="316" font-family="Inter" font-size="11" fill="${C.faint}">Watch B/C playwear</text>

      ${arrowRight(244, 216, 268, C.brass)}

      ${card(274, 76, 196, 282, { rx: 16, fill: C.surface, stroke: C.cyanStroke })}
      ${pill(292, 100, 74, 24, "STEP 02", { fill: C.cyanWash, stroke: C.cyanStroke, color: C.cyan, fontSize: 11 })}
      <text x="292" y="156" font-family="Inter" font-size="18" font-weight="600" fill="${C.ink}">Proxy Order</text>
      <text x="292" y="182" font-family="Inter" font-size="12" fill="${C.muted}">Remambo buys in ¥</text>
      <text x="292" y="200" font-family="Inter" font-size="12" fill="${C.muted}">and receives to vault</text>
      <rect x="292" y="232" width="160" height="46" rx="10" fill="${C.surfaceUp}" stroke="${C.line}"/>
      <text x="306" y="260" font-family="Inter" font-size="14" font-weight="600" fill="${C.cyan}">¥500 / order fee</text>
      <text x="292" y="316" font-family="Inter" font-size="11" fill="${C.faint}">45-day free storage</text>

      ${arrowRight(476, 216, 500, C.cyan)}

      ${card(506, 76, 196, 282, { rx: 16, fill: C.surface, stroke: C.violetStroke })}
      ${pill(524, 100, 74, 24, "STEP 03", { fill: C.violetWash, stroke: C.violetStroke, color: C.violet, fontSize: 11 })}
      <text x="524" y="156" font-family="Inter" font-size="18" font-weight="600" fill="${C.ink}">Consolidate</text>
      <text x="524" y="182" font-family="Inter" font-size="12" fill="${C.muted}">Merge multiple orders</text>
      <text x="524" y="200" font-family="Inter" font-size="12" fill="${C.muted}">into one EMS parcel</text>
      <rect x="524" y="232" width="160" height="46" rx="10" fill="${C.surfaceUp}" stroke="${C.line}"/>
      <text x="538" y="260" font-family="Inter" font-size="14" font-weight="600" fill="${C.violet}">10–20 cards / box</text>
      <text x="524" y="316" font-family="Inter" font-size="11" fill="${C.faint}">Stay under £135</text>

      ${arrowRight(708, 216, 732, C.violet)}

      ${card(738, 76, 180, 282, { rx: 16, fill: C.surface, stroke: C.mintStroke })}
      ${pill(756, 100, 74, 24, "STEP 04", { fill: C.mintWash, stroke: C.mintStroke, color: C.mint, fontSize: 11 })}
      <text x="756" y="156" font-family="Inter" font-size="18" font-weight="600" fill="${C.ink}">UK Arrival</text>
      <text x="756" y="182" font-family="Inter" font-size="12" fill="${C.muted}">Clear VAT &amp; track</text>
      <text x="756" y="200" font-family="Inter" font-size="12" fill="${C.muted}">doorstep delivery</text>
      ${checkCircle(828, 256, 22, { fill: C.mint, stroke: C.bg })}
      <text x="828" y="316" text-anchor="middle" font-family="Inter" font-size="11" fill="${C.mint}">Verified landed cost</text>

      ${pill(256, 386, 448, 32, "Model your exact haul in /tools/import-calculator", { fill: C.surfaceUp, stroke: C.lineStrong, color: C.muted, fontSize: 12 })}`;
    },
  },

  // ── 14. GUIDE: How to Play One Piece TCG ──────────────────────────────────
  {
    slug: "guide-how-to-play-op",
    group: "guide",
    eyebrow: "GAMEPLAY GUIDE",
    ogTitle: ["How to Play One", "Piece TCG (Complete)"],
    ogSub: "Board zones, DON!! resource cadence, turn sequence, counter math, and beginner deck-building rules.",
    glow: "violet",
    draw() {
      return `
      ${card(56, 46, 848, 368, { fill: C.surface, stroke: C.lineStrong })}
      <text x="86" y="82" font-family="Inter" font-size="13" font-weight="600" fill="${C.faint}">ONE PIECE TCG · PLAYMAT ARCHITECTURE</text>
      ${pill(694, 62, 182, 26, "50 DECK + 10 DON!!", { fill: C.brassWash, stroke: C.brassStroke, color: C.brass, fontSize: 11 })}

      <!-- Character Zone (top center) -->
      ${card(244, 106, 470, 108, { rx: 12, fill: C.surfaceUp, stroke: C.cyanStroke, shadow: false })}
      <text x="264" y="130" font-family="Inter" font-size="11" font-weight="600" fill="${C.cyan}">CHARACTER AREA (MAX 5)</text>
      ${miniCardGlyph(268, 142, 46, 60, { fill: C.bg, stroke: C.cyan, accent: C.cyan })}
      ${miniCardGlyph(330, 142, 46, 60, { fill: C.bg, stroke: C.cyan, accent: C.cyan })}
      ${miniCardGlyph(392, 142, 46, 60, { fill: C.bg, stroke: C.cyan, accent: C.cyan })}
      <rect x="454" y="142" width="46" height="60" rx="5" fill="none" stroke="${C.line}" stroke-dasharray="4 3"/>
      <rect x="516" y="142" width="46" height="60" rx="5" fill="none" stroke="${C.line}" stroke-dasharray="4 3"/>

      <!-- Life Zone (left) -->
      ${card(86, 106, 136, 198, { rx: 12, fill: C.coralWash, stroke: C.coralStroke, shadow: false })}
      <text x="154" y="132" text-anchor="middle" font-family="Inter" font-size="11" font-weight="600" fill="${C.coral}">LIFE (4–5)</text>
      <rect x="112" y="150" width="84" height="20" rx="4" fill="${C.surface}" stroke="${C.coral}"/>
      <rect x="112" y="178" width="84" height="20" rx="4" fill="${C.surface}" stroke="${C.coral}"/>
      <rect x="112" y="206" width="84" height="20" rx="4" fill="${C.surface}" stroke="${C.coral}"/>
      <rect x="112" y="234" width="84" height="20" rx="4" fill="${C.surface}" stroke="${C.coral}"/>
      <rect x="112" y="262" width="84" height="20" rx="4" fill="${C.surface}" stroke="${C.coral}"/>

      <!-- Leader + Stage (middle row) -->
      ${card(244, 228, 152, 86, { rx: 12, fill: C.brassWash, stroke: C.brass, shadow: false })}
      <text x="320" y="264" text-anchor="middle" font-family="Inter" font-size="15" font-weight="600" fill="${C.brass}">LEADER</text>
      <text x="320" y="288" text-anchor="middle" font-family="Inter" font-size="11" fill="${C.muted}">Sets deck colours</text>

      ${card(412, 228, 146, 86, { rx: 12, fill: C.violetWash, stroke: C.violetStroke, shadow: false })}
      <text x="485" y="264" text-anchor="middle" font-family="Inter" font-size="14" font-weight="600" fill="${C.violet}">STAGE</text>
      <text x="485" y="288" text-anchor="middle" font-family="Inter" font-size="11" fill="${C.muted}">1 active field</text>

      <!-- Cost / DON!! Area -->
      ${card(574, 228, 140, 86, { rx: 12, fill: C.mintWash, stroke: C.mintStroke, shadow: false })}
      <text x="644" y="264" text-anchor="middle" font-family="Inter" font-size="14" font-weight="600" fill="${C.mint}">DON!! ×10</text>
      <text x="644" y="288" text-anchor="middle" font-family="Inter" font-size="11" fill="${C.muted}">+2 / turn · +1000</text>

      <!-- Deck + Trash (right) -->
      ${card(734, 106, 142, 96, { rx: 12, fill: C.surfaceUp, stroke: C.lineStrong, shadow: false })}
      <text x="805" y="150" text-anchor="middle" font-family="Inter" font-size="14" font-weight="600" fill="${C.ink}">DECK</text>
      <text x="805" y="172" text-anchor="middle" font-family="Inter" font-size="11" fill="${C.faint}">50 cards</text>

      ${card(734, 218, 142, 96, { rx: 12, fill: C.surfaceUp, stroke: C.line, shadow: false })}
      <text x="805" y="262" text-anchor="middle" font-family="Inter" font-size="14" font-weight="600" fill="${C.muted}">TRASH</text>
      <text x="805" y="284" text-anchor="middle" font-family="Inter" font-size="11" fill="${C.faint}">Face-up discard</text>

      <!-- Turn sequence footer pills -->
      ${pill(86, 344, 146, 36, "1. Refresh", { fill: C.surfaceUp, stroke: C.line, color: C.ink, fontSize: 12 })}
      ${pill(248, 344, 146, 36, "2. Draw", { fill: C.surfaceUp, stroke: C.line, color: C.ink, fontSize: 12 })}
      ${pill(410, 344, 146, 36, "3. DON!! (+2)", { fill: C.mintWash, stroke: C.mintStroke, color: C.mint, fontSize: 12 })}
      ${pill(572, 344, 146, 36, "4. Main & Battle", { fill: C.cyanWash, stroke: C.cyanStroke, color: C.cyan, fontSize: 12 })}
      ${pill(734, 344, 142, 36, "5. End", { fill: C.surfaceUp, stroke: C.line, color: C.muted, fontSize: 12 })}`;
    },
  },

  // ── 15. TOOL: Pull-Rate & Box-Odds Calculator ─────────────────────────────
  {
    slug: "tool-pull-odds",
    group: "tool",
    eyebrow: "FREE CALCULATOR",
    ogTitle: ["TCG Pull-Rate &", "Box-Odds Calculator"],
    ogSub: "Exact binomial chase-card probability across 13 audited card games with honest ranges and 50%/90% milestones.",
    glow: "violet",
    draw(p) {
      return `
      ${card(56, 52, 540, 356, { fill: C.surface, stroke: C.violetStroke })}
      <text x="86" y="90" font-family="Inter" font-size="13" font-weight="600" fill="${C.faint}">BINOMIAL HIT PROBABILITY BY BOOSTER BOXES OPENED</text>
      <!-- Chart area -->
      <line x1="94" y1="322" x2="564" y2="322" stroke="${C.lineStrong}" stroke-width="1.5"/>
      <line x1="94" y1="122" x2="94" y2="322" stroke="${C.lineStrong}" stroke-width="1.5"/>
      <!-- 50% and 90% dashed lines -->
      <line x1="94" y1="222" x2="564" y2="222" stroke="${C.cyan}" stroke-width="1.5" stroke-dasharray="5 5"/>
      <text x="560" y="214" text-anchor="end" font-family="Inter" font-size="11" font-weight="600" fill="${C.cyan}">50% COIN FLIP</text>
      <line x1="94" y1="142" x2="564" y2="142" stroke="${C.mint}" stroke-width="1.5" stroke-dasharray="5 5"/>
      <text x="560" y="134" text-anchor="end" font-family="Inter" font-size="11" font-weight="600" fill="${C.mint}">90% CONFIDENCE</text>
      <!-- Shaded confidence band -->
      <path d="M94 322 C164 272, 260 194, 380 156 C450 138, 514 132, 560 130 L560 176 C500 184, 420 202, 330 238 C230 274, 154 304, 94 322 Z" fill="${C.violet}" fill-opacity="0.18"/>
      <!-- Midpoint curve -->
      <path d="M94 322 C164 282, 268 214, 380 176 C456 154, 516 146, 560 142" fill="none" stroke="url(#${p}-violet-grad)" stroke-width="4" stroke-linecap="round"/>
      <circle cx="262" cy="222" r="7" fill="${C.cyan}" stroke="${C.bg}" stroke-width="2"/>
      <circle cx="496" cy="148" r="7" fill="${C.mint}" stroke="${C.bg}" stroke-width="2"/>
      <text x="112" y="346" font-family="Inter" font-size="11" fill="${C.faint}">1 Box</text>
      <text x="262" y="346" text-anchor="middle" font-family="Inter" font-size="11" fill="${C.cyan}">4 Boxes</text>
      <text x="380" y="346" text-anchor="middle" font-family="Inter" font-size="11" fill="${C.faint}">8 Boxes</text>
      <text x="530" y="346" text-anchor="middle" font-family="Inter" font-size="11" fill="${C.mint}">12 (Case)</text>
      ${pill(94, 364, 468, 28, "Audited 13-Game Dossier · Conservative to Optimistic Band", { fill: C.surfaceUp, stroke: C.line, color: C.muted, fontSize: 11 })}

      <!-- Right: KPI readout card -->
      ${card(620, 52, 284, 356, { fill: C.surface, stroke: C.lineStrong })}
      ${pill(646, 78, 128, 26, "13 TCG GAMES", { fill: C.violetWash, stroke: C.violetStroke, color: C.violet, fontSize: 11 })}
      <text x="646" y="138" font-family="Inter" font-size="13" fill="${C.muted}">Chance of ≥ 1 Chase</text>
      <text x="646" y="186" font-family="Inter" font-size="44" font-weight="600" fill="${C.ink}">63.8%</text>
      <text x="646" y="212" font-family="Inter" font-size="13" fill="${C.violet}">Range: 51.2% – 74.1%</text>
      <line x1="646" y1="234" x2="878" y2="234" stroke="${C.line}"/>
      <text x="646" y="268" font-family="Inter" font-size="13" fill="${C.faint}">50% Milestone</text>
      <text x="878" y="268" text-anchor="end" font-family="Inter" font-size="15" font-weight="600" fill="${C.cyan}">4 boxes</text>
      <text x="646" y="302" font-family="Inter" font-size="13" fill="${C.faint}">90% Milestone</text>
      <text x="878" y="302" text-anchor="end" font-family="Inter" font-size="15" font-weight="600" fill="${C.mint}">12 boxes</text>
      ${pill(646, 344, 232, 36, "Export 16:9 PNG Result Card", { fill: C.cyanWash, stroke: C.cyanStroke, color: C.cyan, fontSize: 12 })}`;
    },
  },

  // ── 16. TOOL: Cross-Border Landed Card Import Calculator ──────────────────
  {
    slug: "tool-import-calculator",
    group: "tool",
    eyebrow: "FREE CALCULATOR",
    ogTitle: ["Japan & US Card", "Import Calculator"],
    ogSub: "Live ECB exchange rates, Remambo proxy fees, UK £135 / EU €150 VAT checks, and per-card landed totals.",
    glow: "cyan",
    draw(p) {
      return `
      ${card(56, 52, 412, 356, { fill: C.surface, stroke: C.cyanStroke })}
      ${pill(82, 78, 134, 26, "LIVE ECB FX", { fill: C.cyanWash, stroke: C.cyanStroke, color: C.cyan, fontSize: 11 })}
      <text x="82" y="136" font-family="Inter" font-size="22" font-weight="600" fill="${C.ink}">Cost Breakdown</text>

      <!-- Stacked waterfall bars -->
      <text x="82" y="174" font-family="Inter" font-size="12" fill="${C.muted}">Card Subtotal (¥20,000)</text>
      <text x="442" y="174" text-anchor="end" font-family="Inter" font-size="13" font-weight="600" fill="${C.ink}">£102.00</text>
      <rect x="82" y="184" width="360" height="14" rx="7" fill="${C.surfaceUp}"/>
      <rect x="82" y="184" width="248" height="14" rx="7" fill="url(#${p}-cyan-grad)"/>

      <text x="82" y="228" font-family="Inter" font-size="12" fill="${C.muted}">Proxy + EMS Shipping</text>
      <text x="442" y="228" text-anchor="end" font-family="Inter" font-size="13" font-weight="600" fill="${C.brass}">£18.50</text>
      <rect x="82" y="238" width="360" height="14" rx="7" fill="${C.surfaceUp}"/>
      <rect x="82" y="238" width="66" height="14" rx="7" fill="url(#${p}-brass-grad)"/>

      <text x="82" y="282" font-family="Inter" font-size="12" fill="${C.muted}">UK Import VAT (20%)</text>
      <text x="442" y="282" text-anchor="end" font-family="Inter" font-size="13" font-weight="600" fill="${C.violet}">£24.10</text>
      <rect x="82" y="292" width="360" height="14" rx="7" fill="${C.surfaceUp}"/>
      <rect x="82" y="292" width="84" height="14" rx="7" fill="url(#${p}-violet-grad)"/>

      <text x="82" y="336" font-family="Inter" font-size="12" fill="${C.muted}">Customs Duty (Under £135)</text>
      <text x="442" y="336" text-anchor="end" font-family="Inter" font-size="13" font-weight="600" fill="${C.mint}">£0.00</text>
      <rect x="82" y="346" width="360" height="14" rx="7" fill="${C.mintWash}" stroke="${C.mintStroke}"/>

      <!-- Right: Total Landed Output -->
      ${card(494, 52, 410, 356, { fill: C.surface, stroke: C.mintStroke })}
      <text x="524" y="92" font-family="Inter" font-size="13" font-weight="600" fill="${C.faint}">DOOR-TO-DOOR LANDED RESULT</text>
      <text x="524" y="156" font-family="Inter" font-size="48" font-weight="600" fill="${C.mint}">£144.60</text>
      <text x="524" y="186" font-family="Inter" font-size="14" fill="${C.muted}">10 cards consolidated · £14.46 / card</text>

      ${card(524, 212, 350, 74, { rx: 12, fill: C.surfaceUp, stroke: C.line, shadow: false })}
      <text x="544" y="242" font-family="Inter" font-size="12" fill="${C.faint}">EFFECTIVE MULTIPLIER VS LIST PRICE</text>
      <text x="544" y="270" font-family="Inter" font-size="20" font-weight="600" fill="${C.cyan}">1.42× landed · +41.8% overhead</text>

      ${pill(524, 308, 168, 34, "UK £135 Clear ✓", { fill: C.mintWash, stroke: C.mintStroke, color: C.mint, fontSize: 12 })}
      ${pill(706, 308, 168, 34, "EU €150 Mode", { fill: C.surfaceUp, stroke: C.lineStrong, color: C.muted, fontSize: 12 })}
      <text x="524" y="378" font-family="Inter" font-size="11" fill="${C.faint}">Supports Japan (JPY) &amp; US (USD) -> UK / EU</text>`;
    },
  },

  // ── 17. TOOL: Seller Fee Comparator & Card-Show Buylist Desk ──────────────
  {
    slug: "tool-seller-margin",
    group: "tool",
    eyebrow: "FREE CALCULATOR",
    ogTitle: ["Seller Margin &", "Card-Show Buylist"],
    ogSub: "Compare net payouts across 7 marketplaces plus a multi-card cash and trade buylist desk with condition tiers.",
    glow: "mint",
    draw(p) {
      return `
      <!-- Left: 7-Channel Margin Matrix -->
      ${card(52, 52, 466, 356, { fill: C.surface, stroke: C.mintStroke })}
      <text x="80" y="88" font-family="Inter" font-size="13" font-weight="600" fill="${C.faint}">7-CHANNEL NET MARGIN COMPARE</text>
      ${pill(372, 66, 122, 26, "BEST NET", { fill: C.mintWash, stroke: C.mintStroke, color: C.mint, fontSize: 11 })}

      <text x="80" y="132" font-family="Inter" font-size="13" font-weight="600" fill="${C.ink}">Card Show Cash</text>
      <rect x="218" y="116" width="206" height="22" rx="6" fill="url(#${p}-mint-grad)"/>
      <text x="494" y="132" text-anchor="end" font-family="Inter" font-size="13" font-weight="600" fill="${C.mint}">100%</text>

      <text x="80" y="174" font-family="Inter" font-size="13" font-weight="600" fill="${C.ink}">Cardmarket Pro</text>
      <rect x="218" y="158" width="196" height="22" rx="6" fill="url(#${p}-cyan-grad)"/>
      <text x="494" y="174" text-anchor="end" font-family="Inter" font-size="13" font-weight="600" fill="${C.cyan}">97.0%</text>

      <text x="80" y="216" font-family="Inter" font-size="13" font-weight="600" fill="${C.ink}">Cardmarket</text>
      <rect x="218" y="200" width="190" height="22" rx="6" fill="${C.cyanDeep}"/>
      <text x="494" y="216" text-anchor="end" font-family="Inter" font-size="13" font-weight="600" fill="${C.cyan}">95.0%</text>

      <text x="80" y="258" font-family="Inter" font-size="13" font-weight="600" fill="${C.ink}">Whatnot UK</text>
      <rect x="218" y="242" width="174" height="22" rx="6" fill="url(#${p}-violet-grad)"/>
      <text x="494" y="258" text-anchor="end" font-family="Inter" font-size="13" font-weight="600" fill="${C.violet}">88.4%</text>

      <text x="80" y="300" font-family="Inter" font-size="13" font-weight="600" fill="${C.ink}">TCGplayer</text>
      <rect x="218" y="284" width="168" height="22" rx="6" fill="url(#${p}-brass-grad)"/>
      <text x="494" y="300" text-anchor="end" font-family="Inter" font-size="13" font-weight="600" fill="${C.brass}">86.8%</text>

      <text x="80" y="342" font-family="Inter" font-size="13" font-weight="600" fill="${C.ink}">eBay UK Biz</text>
      <rect x="218" y="326" width="164" height="22" rx="6" fill="url(#${p}-coral-grad)"/>
      <text x="494" y="342" text-anchor="end" font-family="Inter" font-size="13" font-weight="600" fill="${C.coral}">86.2%</text>

      <text x="80" y="384" font-family="Inter" font-size="11" fill="${C.faint}">Cardmarket €100 per-article fee cap automatically enforced</text>

      <!-- Right: Card-Show Buylist Desk -->
      ${card(542, 52, 366, 356, { fill: C.surface, stroke: C.brassStroke })}
      ${pill(568, 78, 174, 26, "CARD-SHOW DESK", { fill: C.brassWash, stroke: C.brassStroke, color: C.brass, fontSize: 11 })}
      <text x="568" y="136" font-family="Inter" font-size="20" font-weight="600" fill="${C.ink}">Instant Lot Quote</text>

      ${card(568, 156, 314, 96, { rx: 12, fill: C.surfaceUp, stroke: C.line, shadow: false })}
      <text x="586" y="184" font-family="Inter" font-size="12" fill="${C.faint}">CASH OFFER (70%)</text>
      <text x="864" y="184" text-anchor="end" font-family="Inter" font-size="20" font-weight="600" fill="${C.mint}">£315.00</text>
      <line x1="586" y1="202" x2="864" y2="202" stroke="${C.line}"/>
      <text x="586" y="232" font-family="Inter" font-size="12" fill="${C.faint}">STORE TRADE (85%)</text>
      <text x="864" y="232" text-anchor="end" font-family="Inter" font-size="20" font-weight="600" fill="${C.brass}">£382.50</text>

      <text x="568" y="286" font-family="Inter" font-size="12" font-weight="600" fill="${C.faint}">CONDITION STEP-DOWNS</text>
      ${pill(568, 300, 62, 30, "NM 1.0", { fill: C.mintWash, stroke: C.mintStroke, color: C.mint, fontSize: 11 })}
      ${pill(638, 300, 64, 30, "LP .85", { fill: C.cyanWash, stroke: C.cyanStroke, color: C.cyan, fontSize: 11 })}
      ${pill(710, 300, 66, 30, "MP .70", { fill: C.brassWash, stroke: C.brassStroke, color: C.brass, fontSize: 11 })}
      ${pill(784, 300, 66, 30, "HP .50", { fill: C.coralWash, stroke: C.coralStroke, color: C.coral, fontSize: 11 })}
      <text x="568" y="376" font-family="Inter" font-size="11" fill="${C.faint}">Zero server upload · Offline-friendly desk</text>`;
    },
  },

  // ── 18. TOOL: Grading Breakeven & EV Calculator ───────────────────────────
  {
    slug: "tool-grading-roi",
    group: "tool",
    eyebrow: "FREE CALCULATOR",
    ogTitle: ["Card Grading ROI", "& Breakeven EV"],
    ogSub: "Solve the exact Gem-10 hit probability needed to beat selling raw today with CGC UK London & PSA presets.",
    glow: "brass",
    draw(p) {
      return `
      ${card(56, 52, 504, 356, { fill: C.surface, stroke: C.brassStroke })}
      <text x="84" y="90" font-family="Inter" font-size="13" font-weight="600" fill="${C.faint}">EXPECTED VALUE CURVE VS SELLING RAW TODAY</text>
      <!-- Axes -->
      <line x1="94" y1="320" x2="528" y2="320" stroke="${C.lineStrong}" stroke-width="1.5"/>
      <line x1="94" y1="120" x2="94" y2="320" stroke="${C.lineStrong}" stroke-width="1.5"/>
      <!-- Raw sale flat floor line -->
      <line x1="94" y1="242" x2="528" y2="242" stroke="${C.muted}" stroke-width="2" stroke-dasharray="6 4"/>
      <text x="524" y="234" text-anchor="end" font-family="Inter" font-size="11" font-weight="600" fill="${C.muted}">RAW SALE FLOOR (£110)</text>
      <!-- EV upward slope line -->
      <line x1="94" y1="306" x2="520" y2="132" stroke="url(#${p}-brass-grad)" stroke-width="4" stroke-linecap="round"/>
      <!-- Breakeven intersection marker -->
      <circle cx="250" cy="242" r="9" fill="${C.mint}" stroke="${C.bg}" stroke-width="2.5"/>
      <line x1="250" y1="242" x2="250" y2="320" stroke="${C.mint}" stroke-width="1.5" stroke-dasharray="4 3"/>
      ${pill(174, 186, 152, 28, "BREAKEVEN: 38%", { fill: C.mintWash, stroke: C.mint, color: C.mint, fontSize: 12 })}
      <text x="94" y="344" font-family="Inter" font-size="11" fill="${C.faint}">0% Gem-10</text>
      <text x="250" y="344" text-anchor="middle" font-family="Inter" font-size="11" fill="${C.mint}">38% Break-even</text>
      <text x="520" y="344" text-anchor="end" font-family="Inter" font-size="11" fill="${C.brass}">100% Gem-10</text>
      ${pill(94, 362, 434, 28, "Accounts for grading fee + insured shipping + resale fee", { fill: C.surfaceUp, stroke: C.line, color: C.muted, fontSize: 11 })}

      <!-- Right: Verdict Panel -->
      ${card(584, 52, 320, 356, { fill: C.surface, stroke: C.lineStrong })}
      ${pill(610, 78, 174, 26, "CGC UK · PSA PRESETS", { fill: C.brassWash, stroke: C.brassStroke, color: C.brass, fontSize: 11 })}
      <text x="610" y="138" font-family="Inter" font-size="13" fill="${C.muted}">Expected Net Edge vs Raw</text>
      <text x="610" y="186" font-family="Inter" font-size="42" font-weight="600" fill="${C.mint}">+£64.20</text>
      <text x="610" y="212" font-family="Inter" font-size="13" fill="${C.muted}">At 55% Gem-10 · 35% 9 · 10% ≤8</text>
      <line x1="610" y1="236" x2="876" y2="236" stroke="${C.line}"/>
      <text x="610" y="270" font-family="Inter" font-size="13" fill="${C.faint}">3× Overhead Check</text>
      <text x="876" y="270" text-anchor="end" font-family="Inter" font-size="14" font-weight="600" fill="${C.mint}">PASS ✓</text>
      <text x="610" y="304" font-family="Inter" font-size="13" fill="${C.faint}">Total Grading Cost</text>
      <text x="876" y="304" text-anchor="end" font-family="Inter" font-size="14" font-weight="600" fill="${C.brass}">£26.80</text>
      ${pill(610, 344, 266, 36, "Live ECB FX for USD PSA Tiers", { fill: C.cyanWash, stroke: C.cyanStroke, color: C.cyan, fontSize: 12 })}`;
    },
  },

  // ── 19. TOOL: Hypergeometric Draw, Mulligan & Prize Odds ──────────────────
  {
    slug: "tool-play-odds",
    group: "tool",
    eyebrow: "DECK CALCULATOR",
    ogTitle: ["Hypergeometric Draw", "& Mulligan Odds"],
    ogSub: "Exact opening-hand, bivariate 2-card combo, and Pokémon 6-prize probabilities tailored to real TCG rules.",
    glow: "cyan",
    draw() {
      return `
      <!-- Left: Fanned 5-Card Opening Hand -->
      ${card(56, 52, 434, 356, { fill: C.surface, stroke: C.cyanStroke })}
      <text x="84" y="88" font-family="Inter" font-size="13" font-weight="600" fill="${C.faint}">OPENING HAND &amp; 2-GROUP COMBO</text>
      <g transform="translate(88, 134) rotate(-8)">
        ${miniCardGlyph(0, 0, 88, 126, { fill: C.surfaceUp, stroke: C.lineStrong, accent: C.faint })}
      </g>
      <g transform="translate(154, 120) rotate(-3)">
        ${miniCardGlyph(0, 0, 88, 126, { fill: C.cyanWash, stroke: C.cyan, accent: C.cyan })}
      </g>
      <g transform="translate(224, 114)">
        ${miniCardGlyph(0, 0, 88, 126, { fill: C.mintWash, stroke: C.mint, accent: C.mint })}
      </g>
      <g transform="translate(294, 122) rotate(4)">
        ${miniCardGlyph(0, 0, 88, 126, { fill: C.violetWash, stroke: C.violet, accent: C.violet })}
      </g>
      <g transform="translate(358, 136) rotate(9)">
        ${miniCardGlyph(0, 0, 88, 126, { fill: C.surfaceUp, stroke: C.lineStrong, accent: C.faint })}
      </g>
      ${pill(84, 304, 180, 34, "Group A: Starter (8)", { fill: C.cyanWash, stroke: C.cyanStroke, color: C.cyan, fontSize: 12 })}
      ${pill(278, 304, 180, 34, "Group B: Search (6)", { fill: C.mintWash, stroke: C.mintStroke, color: C.mint, fontSize: 12 })}
      ${pill(84, 352, 374, 32, "Bivariate Hypergeometric · Exact C(K,k)", { fill: C.surfaceUp, stroke: C.line, color: C.muted, fontSize: 11 })}

      <!-- Right: Live Probabilities -->
      ${card(514, 52, 390, 356, { fill: C.surface, stroke: C.lineStrong })}
      <text x="542" y="88" font-family="Inter" font-size="13" font-weight="600" fill="${C.faint}">EXACT PROBABILITIES</text>
      ${card(542, 108, 334, 82, { rx: 12, fill: C.surfaceUp, stroke: C.mintStroke, shadow: false })}
      <text x="562" y="136" font-family="Inter" font-size="12" fill="${C.muted}">HIT GROUP A + MULLIGAN</text>
      <text x="562" y="172" font-family="Inter" font-size="30" font-weight="600" fill="${C.mint}">83.7%</text>
      <text x="858" y="168" text-anchor="end" font-family="Inter" font-size="13" font-weight="600" fill="${C.cyan}">+23.8% boost</text>

      ${card(542, 206, 334, 82, { rx: 12, fill: C.surfaceUp, stroke: C.violetStroke, shadow: false })}
      <text x="562" y="234" font-family="Inter" font-size="12" fill="${C.muted}">2-CARD COMBO (A AND B)</text>
      <text x="562" y="270" font-family="Inter" font-size="30" font-weight="600" fill="${C.violet}">41.2%</text>
      <text x="858" y="266" text-anchor="end" font-family="Inter" font-size="13" font-weight="600" fill="${C.muted}">Opening hand</text>

      ${card(542, 304, 334, 82, { rx: 12, fill: C.surfaceUp, stroke: C.coralStroke, shadow: false })}
      <text x="562" y="332" font-family="Inter" font-size="12" fill="${C.muted}">POKÉMON ALL-COPIES PRIZED</text>
      <text x="562" y="368" font-family="Inter" font-size="28" font-weight="600" fill="${C.coral}">0.85%</text>
      <text x="858" y="364" text-anchor="end" font-family="Inter" font-size="13" font-weight="600" fill="${C.faint}">2-of in 6 prizes</text>`;
    },
  },

  // ── 20. TOOL: CTCG-SKU-v1 Identifier Validator & Open Standards ───────────
  {
    slug: "tool-sku-validator",
    group: "tool",
    eyebrow: "OPEN STANDARDS",
    ogTitle: ["CTCG-SKU-v1 Card", "Identifier Validator"],
    ogSub: "Validate canonical GAME-SET-NUM-LANG-VAR card identifiers and inspect public CC0 TCG data specifications.",
    glow: "violet",
    draw() {
      return `
      ${card(56, 56, 848, 348, { fill: C.surface, stroke: C.violetStroke })}
      <text x="88" y="96" font-family="Inter" font-size="13" font-weight="600" fill="${C.faint}">SCHEMA VALIDATOR · CTCG-SKU-V1</text>
      ${pill(736, 74, 138, 28, "VALID · CC0", { fill: C.mintWash, stroke: C.mintStroke, color: C.mint, fontSize: 12 })}

      <!-- Terminal input bar -->
      ${card(88, 122, 784, 68, { rx: 14, fill: C.bg, stroke: C.cyan, strokeWidth: 2, shadow: false })}
      <text x="116" y="164" font-family="Inter" font-size="24" font-weight="600" fill="${C.ink}">PKM - SV08 - 238 - EN - SIR</text>
      ${checkCircle(836, 156, 16, { fill: C.mint, stroke: C.bg })}

      <!-- Parsed anatomy cards -->
      ${card(88, 214, 144, 108, { rx: 12, fill: C.surfaceUp, stroke: C.cyanStroke, shadow: false })}
      <text x="106" y="242" font-family="Inter" font-size="11" font-weight="600" fill="${C.cyan}">GAME</text>
      <text x="106" y="274" font-family="Inter" font-size="20" font-weight="600" fill="${C.ink}">PKM</text>
      <text x="106" y="302" font-family="Inter" font-size="11" fill="${C.muted}">Pokémon TCG</text>

      ${card(248, 214, 144, 108, { rx: 12, fill: C.surfaceUp, stroke: C.brassStroke, shadow: false })}
      <text x="266" y="242" font-family="Inter" font-size="11" font-weight="600" fill="${C.brass}">SET</text>
      <text x="266" y="274" font-family="Inter" font-size="20" font-weight="600" fill="${C.ink}">SV08</text>
      <text x="266" y="302" font-family="Inter" font-size="11" fill="${C.muted}">Surging Sparks</text>

      ${card(408, 214, 144, 108, { rx: 12, fill: C.surfaceUp, stroke: C.mintStroke, shadow: false })}
      <text x="426" y="242" font-family="Inter" font-size="11" font-weight="600" fill="${C.mint}">NUMBER</text>
      <text x="426" y="274" font-family="Inter" font-size="20" font-weight="600" fill="${C.ink}">238</text>
      <text x="426" y="302" font-family="Inter" font-size="11" fill="${C.muted}">Collector #</text>

      ${card(568, 214, 144, 108, { rx: 12, fill: C.surfaceUp, stroke: C.violetStroke, shadow: false })}
      <text x="586" y="242" font-family="Inter" font-size="11" font-weight="600" fill="${C.violet}">LANG</text>
      <text x="586" y="274" font-family="Inter" font-size="20" font-weight="600" fill="${C.ink}">EN</text>
      <text x="586" y="302" font-family="Inter" font-size="11" fill="${C.muted}">ISO-639-1</text>

      ${card(728, 214, 144, 108, { rx: 12, fill: C.surfaceUp, stroke: C.lineStrong, shadow: false })}
      <text x="746" y="242" font-family="Inter" font-size="11" font-weight="600" fill="${C.ink}">VARIANT</text>
      <text x="746" y="274" font-family="Inter" font-size="20" font-weight="600" fill="${C.ink}">SIR</text>
      <text x="746" y="302" font-family="Inter" font-size="11" fill="${C.muted}">Special Illus.</text>

      ${pill(88, 344, 784, 34, "Cross-marketplace card identity · Works across CardRush, Cardmarket, TCGplayer & Scryfall", { fill: C.surfaceUp, stroke: C.line, color: C.muted, fontSize: 12 })}`;
    },
  },
];

export const SCENE_BY_SLUG = Object.fromEntries(SCENES.map((s) => [s.slug, s]));

export function buildCoverSvg(scene) {
  const p = `s${scene.slug.replace(/[^a-z0-9]/gi, "").slice(0, 8)}`;
  const glowId = `${p}-glow-${scene.glow || "cyan"}`;
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="960" height="460" viewBox="0 0 960 460">
  <title>${esc(scene.ogTitle.join(" "))} — Cambridge TCG</title>
  ${sharedDefs(p)}
  <rect width="960" height="460" fill="${C.bg}"/>
  ${dotGrid(960, 460, 40)}
  <ellipse cx="480" cy="230" rx="410" ry="200" fill="url(#${glowId})"/>
  <rect x="0" y="0" width="960" height="4" fill="url(#${p}-top-bar)"/>
  <g id="scene-${esc(scene.slug)}">
    ${scene.draw(p)}
  </g>
</svg>`;
}

export function buildOgSvg(scene) {
  const p = `o${scene.slug.replace(/[^a-z0-9]/gi, "").slice(0, 8)}`;
  const glowId = `${p}-glow-${scene.glow || "cyan"}`;
  const [line1, line2] = scene.ogTitle;
  const pillW = Math.max(176, Math.round(scene.eyebrow.length * 10.2 + 38));
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <title>${esc(scene.ogTitle.join(" "))} — Cambridge TCG</title>
  ${sharedDefs(p)}
  <rect width="1200" height="630" fill="${C.bg}"/>
  ${dotGrid(1200, 630, 44)}
  <ellipse cx="860" cy="315" rx="440" ry="260" fill="url(#${glowId})"/>
  <rect x="0" y="0" width="1200" height="6" fill="url(#${p}-top-bar)"/>

  <!-- Left brand & headline column -->
  <g id="og-copy">
    <g transform="translate(64, 52) scale(0.46)">
      ${lockupReversedInner}
    </g>

    ${pill(64, 148, pillW, 34, scene.eyebrow, {
      fill: C.cyanWash,
      stroke: C.cyanStroke,
      color: C.cyan,
      fontSize: 13,
    })}

    <text x="64" y="244" font-family="Inter" font-size="40" font-weight="600" fill="${C.ink}">${esc(line1)}</text>
    <text x="64" y="294" font-family="Inter" font-size="40" font-weight="600" fill="${C.ink}">${esc(line2)}</text>

    ${wrapLines(scene.ogSub, 39)
      .slice(0, 3)
      .map(
        (ln, idx) =>
          `<text x="64" y="${352 + idx * 30}" font-family="Inter" font-size="19" font-weight="400" fill="${C.muted}">${esc(ln)}</text>`,
      )
      .join("\n    ")}

    <line x1="64" y1="534" x2="516" y2="534" stroke="${C.line}" stroke-width="1.5"/>
    <text x="64" y="574" font-family="Inter" font-size="18" font-weight="600" fill="${C.parchment}">cambridgetcg.com</text>
    <text x="248" y="574" font-family="Inter" font-size="16" font-weight="500" fill="${C.cyan}">Open TCG Intelligence</text>
  </g>

  <!-- Right framed ArtCraft stage -->
  <g id="og-stage">
    ${card(558, 66, 584, 502, { rx: 24, fill: C.bgAlt, stroke: C.lineStrong, strokeWidth: 2 })}
    <g transform="translate(570, 181) scale(0.583333)">
      ${scene.draw(p)}
    </g>
  </g>
</svg>`;
}

function run(bin, args) {
  return execFileSync(bin, args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
}

function main() {
  mkdirSync(MASTERS_DIR, { recursive: true });
  mkdirSync(PUBLIC_STOCK_DIR, { recursive: true });
  mkdirSync(TMP_DIR, { recursive: true });

  let totalWebpBytes = 0;
  let totalOgBytes = 0;
  let totalMasterBytes = 0;
  let totalWarnings = 0;

  try {
    for (const scene of SCENES) {
      const coverSvgPath = join(TMP_DIR, `stock-${scene.slug}.svg`);
      const coverPngPath = join(TMP_DIR, `stock-${scene.slug}.png`);
      const masterPath = join(MASTERS_DIR, `stock-${scene.slug}.vectorcraft`);
      const webpOutPath = join(PUBLIC_STOCK_DIR, `stock-${scene.slug}.webp`);

      const ogSvgPath = join(TMP_DIR, `og-${scene.slug}.svg`);
      const ogPngPath = join(TMP_DIR, `og-${scene.slug}.png`);
      const ogOutPath = join(PUBLIC_STOCK_DIR, `og-${scene.slug}.jpg`);

      // 1. Cover SVG -> editable .vectorcraft master -> 1200x575 PNG (scale 1.25) -> WebP
      writeFileSync(coverSvgPath, buildCoverSvg(scene), "utf8");
      const vcRes = JSON.parse(run(VECTORCRAFT, ["convert", coverSvgPath, masterPath]));
      const pngRes = JSON.parse(run(VECTORCRAFT, ["convert", masterPath, coverPngPath, "--scale", "1.25"]));
      run(PHOTOCRAFT, ["convert", coverPngPath, webpOutPath, "--quality", "90"]);

      // 2. 1200x630 OG SVG -> PNG -> progressive JPEG
      writeFileSync(ogSvgPath, buildOgSvg(scene), "utf8");
      const ogPngRes = JSON.parse(run(VECTORCRAFT, ["convert", ogSvgPath, ogPngPath, "--scale", "1"]));
      run(PHOTOCRAFT, ["convert", ogPngPath, ogOutPath, "--quality", "88", "--jpeg-format", "progressive"]);

      const warnings = [
        ...(vcRes.warnings || []),
        ...(pngRes.warnings || []),
        ...(ogPngRes.warnings || []),
      ];
      totalWarnings += warnings.length;

      const mSize = statSync(masterPath).size;
      const wSize = statSync(webpOutPath).size;
      const oSize = statSync(ogOutPath).size;
      totalMasterBytes += mSize;
      totalWebpBytes += wSize;
      totalOgBytes += oSize;

      console.log(
        `✓ ${scene.slug.padEnd(28)} master=${(mSize / 1024).toFixed(1).padStart(5)}KB  webp=${(wSize / 1024).toFixed(1).padStart(5)}KB  og=${(oSize / 1024).toFixed(1).padStart(5)}KB` +
          (warnings.length ? `  WARNINGS=${warnings.length}: ${warnings.join("; ")}` : ""),
      );
    }

    console.log(
      `\nBuilt ${SCENES.length} Cambridge TCG ArtCraft stock artworks | masters=${(totalMasterBytes / 1024).toFixed(0)}KB | webp=${(totalWebpBytes / 1024).toFixed(0)}KB | og=${(totalOgBytes / 1024).toFixed(0)}KB | warnings=${totalWarnings}`,
    );
    if (totalWarnings > 0) process.exitCode = 1;
  } finally {
    rmSync(TMP_DIR, { recursive: true, force: true });
  }
}

if (resolve(process.argv[1] || "") === fileURLToPath(import.meta.url)) {
  main();
}
