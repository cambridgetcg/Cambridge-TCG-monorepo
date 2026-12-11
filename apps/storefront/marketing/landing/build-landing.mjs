#!/usr/bin/env node
/**
 * Cambridge TCG Landing Page ArtCraft Flagship Banners Generator
 *
 * Composes 3 panoramic Obsidian Tech Vault + Heritage Brass illustrations
 * proportioned specifically for `cambridgetcg.com` (`/`):
 *
 *   1. `home-market-corridor.webp` (1600x380) — 4-stage Cross-Market TCG Telemetry Pipeline
 *   2. `home-workbench-tools.webp` (1400x400) — 5-Tool Collector & Seller Workbench Strip
 *   3. `home-open-specs-finale.webp` (1440x400) — Closing Obsidian & Brass Showcase Banner
 *
 * Saves editable `.vectorcraft` studio masters in `marketing/landing/masters/`
 * and crisp WebP renders in `public/images/stock/` via `vectorcraft-cli` and
 * `photocraft-cli` (zero warnings).
 */

import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import {
  C,
  arrowRight,
  card,
  checkCircle,
  dotGrid,
  esc,
  lockupReversedInner,
  miniCardGlyph,
  pill,
  resolveCli,
  sharedDefs,
} from "../stock/build-stock.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const APP_ROOT = resolve(__dirname, "../..");
const MASTERS_DIR = resolve(__dirname, "masters");
const PUBLIC_STOCK_DIR = resolve(APP_ROOT, "public/images/stock");
const TMP_DIR = resolve(__dirname, ".tmp-landing");

const VECTORCRAFT = resolveCli("vectorcraft-cli");
const PHOTOCRAFT = resolveCli("photocraft-cli");

function run(bin, args) {
  return execFileSync(bin, args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
}

// ============================================================================
// 1. HOME MARKET CORRIDOR (1600x380 panoramic)
// ============================================================================
function buildMarketCorridorSvg() {
  const p = "hmc";
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="380" viewBox="0 0 1600 380">
  <title>Cambridge TCG 4-stage cross-market trading card intelligence pipeline</title>
  ${sharedDefs(p)}
  <rect width="1600" height="380" fill="${C.bg}"/>
  ${dotGrid(1600, 380, 44)}
  <ellipse cx="800" cy="180" rx="640" ry="150" fill="url(#${p}-glow-cyan)"/>
  <rect x="0" y="0" width="1600" height="4" fill="url(#${p}-top-bar)"/>

  <!-- Connector arrows -->
  ${arrowRight(366, 168, 422, C.brass)}
  ${arrowRight(760, 168, 816, C.cyan)}
  ${arrowRight(1154, 168, 1210, C.mint)}

  <!-- Bottom return loop note -->
  <path d="M1388 308 C1388 348, 212 348, 212 308" fill="none" stroke="${C.lineStrong}" stroke-width="1.8" stroke-dasharray="6 6"/>
  ${pill(524, 322, 552, 34, "Source rights explicitly bounded · Zero fabricated prices · CC0 open identity spec", {
    fill: C.surface,
    stroke: C.lineStrong,
    color: C.muted,
    fontSize: 13,
  })}

  <!-- STAGE 1: Regional Sources -->
  ${card(46, 40, 316, 256, { rx: 20, fill: C.surface, stroke: C.brassStroke })}
  ${pill(70, 64, 162, 28, "01 · REGIONAL FEEDS", { fill: C.brassWash, stroke: C.brassStroke, color: C.brass, fontSize: 11 })}
  <text x="70" y="128" font-family="Inter" font-size="22" font-weight="600" fill="${C.ink}">JP · EU · US</text>
  <text x="70" y="156" font-family="Inter" font-size="14" fill="${C.muted}">CardRush · Cardmarket · TCGplayer</text>
  <rect x="70" y="182" width="268" height="38" rx="10" fill="${C.surfaceUp}" stroke="${C.line}"/>
  <text x="86" y="206" font-family="Inter" font-size="13" fill="${C.brass}">¥ JPY</text>
  <text x="168" y="206" font-family="Inter" font-size="13" fill="${C.cyan}">€ EUR</text>
  <text x="252" y="206" font-family="Inter" font-size="13" fill="${C.mint}">$ USD</text>
  <text x="70" y="264" font-family="Inter" font-size="12" fill="${C.faint}">Raw display quotes keep source terms</text>

  <!-- STAGE 2: Canonical SKU -->
  ${card(428, 40, 326, 256, { rx: 20, fill: C.surface, stroke: C.violetStroke })}
  ${pill(452, 64, 174, 28, "02 · CANONICAL KEY", { fill: C.violetWash, stroke: C.violetStroke, color: C.violet, fontSize: 11 })}
  <text x="452" y="128" font-family="Inter" font-size="22" font-weight="600" fill="${C.ink}">CTCG-SKU-v1</text>
  <text x="452" y="156" font-family="Inter" font-size="14" fill="${C.muted}">Exact printing &amp; variant crosswalk</text>
  <rect x="452" y="182" width="278" height="44" rx="10" fill="${C.bgAlt}" stroke="${C.violetStroke}"/>
  <text x="591" y="210" text-anchor="middle" font-family="Inter" font-size="16" font-weight="600" fill="${C.violet}">OP-OP01-016-JA-AA</text>
  <text x="452" y="264" font-family="Inter" font-size="12" fill="${C.faint}">Prevents base vs alt-art price collisions</text>

  <!-- STAGE 3: Live ECB FX -->
  ${card(822, 40, 326, 256, { rx: 20, fill: C.surface, stroke: C.cyanStroke })}
  ${pill(846, 64, 160, 28, "03 · LIVE ECB FX", { fill: C.cyanWash, stroke: C.cyanStroke, color: C.cyan, fontSize: 11 })}
  <text x="846" y="128" font-family="Inter" font-size="22" font-weight="600" fill="${C.ink}">Normalised GBP</text>
  <text x="846" y="156" font-family="Inter" font-size="14" fill="${C.muted}">Daily European Central Bank crosses</text>
  <rect x="846" y="182" width="278" height="44" rx="10" fill="${C.surfaceUp}" stroke="${C.cyanStroke}"/>
  <text x="864" y="210" font-family="Inter" font-size="14" font-weight="600" fill="${C.cyan}">GBP · JPY · EUR · USD</text>
  ${checkCircle(1100, 204, 11, { fill: C.mint, stroke: C.bg })}
  <text x="846" y="264" font-family="Inter" font-size="12" fill="${C.faint}">Exact decimal math · Date-stamped FX</text>

  <!-- STAGE 4: Derived Telemetry -->
  ${card(1216, 40, 338, 256, { rx: 20, fill: C.surfaceUp, stroke: C.mintStroke, strokeWidth: 2 })}
  ${pill(1240, 64, 174, 28, "04 · OPEN OUTPUTS", { fill: C.mintWash, stroke: C.mintStroke, color: C.mint, fontSize: 11 })}
  <text x="1240" y="128" font-family="Inter" font-size="22" font-weight="600" fill="${C.ink}">Ready to Act</text>
  <text x="1240" y="156" font-family="Inter" font-size="14" fill="${C.muted}">Human desks &amp; machine endpoints</text>
  ${pill(1240, 184, 138, 32, "/prices Desk", { fill: C.surface, stroke: C.cyanStroke, color: C.cyan, fontSize: 12 })}
  ${pill(1388, 184, 142, 32, "/infographics", { fill: C.surface, stroke: C.violetStroke, color: C.violet, fontSize: 12 })}
  ${pill(1240, 228, 138, 32, "/tools Math", { fill: C.surface, stroke: C.brassStroke, color: C.brass, fontSize: 12 })}
  ${pill(1388, 228, 142, 32, "Data MCP", { fill: C.mintWash, stroke: C.mintStroke, color: C.mint, fontSize: 12 })}
</svg>`;
}

// ============================================================================
// 2. HOME WORKBENCH TOOLS (1400x400 panoramic)
// ============================================================================
function buildWorkbenchToolsSvg() {
  const p = "hwt";
  const tools = [
    { num: "01", title: "Pull Odds", metric: "13 Games", sub: "50%/90% box math", color: C.violet, wash: C.violetWash, stroke: C.violetStroke },
    { num: "02", title: "Japan Import", metric: "£135 VAT", sub: "Live ECB + Remambo", color: C.cyan, wash: C.cyanWash, stroke: C.cyanStroke },
    { num: "03", title: "Seller Margin", metric: "7 Channels", sub: "€100 cap + Buylist", color: C.mint, wash: C.mintWash, stroke: C.mintStroke },
    { num: "04", title: "Grading ROI", metric: "Gem-10 EV", sub: "CGC UK · PSA tiers", color: C.brass, wash: C.brassWash, stroke: C.brassStroke },
    { num: "05", title: "Deck Mulligan", metric: "Exact C(K,k)", sub: "Prize & combo odds", color: C.cyan, wash: C.cyanWash, stroke: C.cyanStroke },
  ];

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="400" viewBox="0 0 1400 400">
  <title>Cambridge TCG 5-calculator browser-local trading card market workbench</title>
  ${sharedDefs(p)}
  <rect width="1400" height="400" fill="${C.bg}"/>
  ${dotGrid(1400, 400, 42)}
  <ellipse cx="700" cy="200" rx="560" ry="170" fill="url(#${p}-glow-violet)"/>
  <rect x="0" y="0" width="1400" height="4" fill="url(#${p}-top-bar)"/>

  <text x="56" y="54" font-family="Inter" font-size="13" font-weight="600" fill="${C.cyan}">CAMBRIDGE TCG · INTERACTIVE MARKET WORKBENCH (/TOOLS)</text>
  ${pill(1046, 30, 298, 30, "Zero login · Zero uploads · 16:9 PNG Export", {
    fill: C.mintWash,
    stroke: C.mintStroke,
    color: C.mint,
    fontSize: 12,
  })}

  ${tools
    .map((t, idx) => {
      const x = 56 + idx * 262;
      return `
      ${card(x, 82, 242, 246, { rx: 18, fill: C.surface, stroke: t.stroke })}
      ${pill(x + 20, 106, 62, 24, t.num, { fill: t.wash, stroke: t.stroke, color: t.color, fontSize: 11 })}
      <text x="${x + 20}" y="168" font-family="Inter" font-size="21" font-weight="600" fill="${C.ink}">${esc(t.title)}</text>
      <rect x="${x + 20}" y="188" width="202" height="58" rx="12" fill="${C.bgAlt}" stroke="${t.stroke}"/>
      <text x="${x + 121}" y="225" text-anchor="middle" font-family="Inter" font-size="22" font-weight="600" fill="${t.color}">${esc(t.metric)}</text>
      <text x="${x + 20}" y="282" font-family="Inter" font-size="13" fill="${C.muted}">${esc(t.sub)}</text>
      <rect x="${x + 20}" y="302" width="110" height="4" rx="2" fill="${t.color}"/>`;
    })
    .join("")}

  ${pill(370, 348, 660, 32, "Every preset carries its source date · Every assumption stays editable in your browser", {
    fill: C.surfaceUp,
    stroke: C.line,
    color: C.muted,
    fontSize: 12,
  })}
</svg>`;
}

// ============================================================================
// 3. HOME OPEN SPECS FINALE (1440x400 panoramic closing banner)
// ============================================================================
function buildOpenSpecsFinaleSvg() {
  const p = "hof";
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="400" viewBox="0 0 1440 400">
  <title>Cambridge TCG — Open trading card intelligence, built in Cambridge, UK</title>
  ${sharedDefs(p)}
  <rect width="1440" height="400" fill="${C.bg}"/>
  ${dotGrid(1440, 400, 44)}
  <ellipse cx="1060" cy="200" rx="440" ry="210" fill="url(#${p}-glow-brass)"/>
  <ellipse cx="340" cy="200" rx="380" ry="180" fill="url(#${p}-glow-cyan)"/>
  <rect x="0" y="0" width="1440" height="6" fill="url(#${p}-top-bar)"/>

  <!-- Left brand column -->
  <g transform="translate(64, 52) scale(0.46)">
    ${lockupReversedInner}
  </g>
  <text x="64" y="168" font-family="Inter" font-size="40" font-weight="600" fill="${C.ink}">Trading card intelligence,</text>
  <text x="64" y="220" font-family="Inter" font-size="40" font-weight="600" fill="${C.cyan}">open by architecture.</text>
  <text x="64" y="266" font-family="Inter" font-size="18" fill="${C.muted}">CC0 card identity specs · Audited 13-game odds · Derived GBP telemetry.</text>

  ${pill(64, 304, 160, 38, "CC0 Standards", { fill: C.brassWash, stroke: C.brassStroke, color: C.brass, fontSize: 13 })}
  ${pill(238, 304, 148, 38, "Data MCP", { fill: C.violetWash, stroke: C.violetStroke, color: C.violet, fontSize: 13 })}
  ${pill(400, 304, 174, 38, "Zero Ad Tracking", { fill: C.mintWash, stroke: C.mintStroke, color: C.mint, fontSize: 13 })}

  <!-- Right architectural showcase viewport -->
  ${card(760, 44, 616, 312, { rx: 24, fill: C.surface, stroke: C.lineStrong, strokeWidth: 2 })}

  <!-- Inner left card: Verified SKU Identity -->
  ${card(788, 72, 268, 256, { rx: 16, fill: C.bgAlt, stroke: C.brassStroke, shadow: false })}
  <text x="808" y="102" font-family="Inter" font-size="11" font-weight="600" fill="${C.brass}">CANONICAL IDENTITY</text>
  ${miniCardGlyph(874, 120, 96, 128, { fill: C.surfaceUp, stroke: C.brass, accent: C.brass })}
  ${pill(808, 268, 228, 36, "CTCG-SKU-v1 · Verified", { fill: C.brassWash, stroke: C.brassStroke, color: C.brass, fontSize: 12 })}

  <!-- Inner right stack: Telemetry + Exports -->
  ${card(1078, 72, 270, 120, { rx: 16, fill: C.surfaceUp, stroke: C.cyanStroke, shadow: false })}
  <text x="1098" y="102" font-family="Inter" font-size="11" font-weight="600" fill="${C.cyan}">LIVE TELEMETRY &amp; TOOLS</text>
  <text x="1098" y="138" font-family="Inter" font-size="24" font-weight="600" fill="${C.ink}">13 Games · 5 Tools</text>
  <text x="1098" y="168" font-family="Inter" font-size="13" fill="${C.muted}">Live ECB FX · 8 Playbooks</text>

  ${card(1078, 208, 270, 120, { rx: 16, fill: C.surfaceUp, stroke: C.mintStroke, shadow: false })}
  ${checkCircle(1108, 244, 13, { fill: C.mint, stroke: C.bg })}
  <text x="1132" y="249" font-family="Inter" font-size="15" font-weight="600" fill="${C.ink}">cambridgetcg.com</text>
  <text x="1098" y="282" font-family="Inter" font-size="13" fill="${C.muted}">Built in the open from</text>
  <text x="1098" y="304" font-family="Inter" font-size="13" fill="${C.mint}">Cambridge, United Kingdom</text>
</svg>`;
}

const BANNERS = [
  { slug: "home-market-corridor", build: buildMarketCorridorSvg },
  { slug: "home-workbench-tools", build: buildWorkbenchToolsSvg },
  { slug: "home-open-specs-finale", build: buildOpenSpecsFinaleSvg },
];

function main() {
  mkdirSync(MASTERS_DIR, { recursive: true });
  mkdirSync(PUBLIC_STOCK_DIR, { recursive: true });
  mkdirSync(TMP_DIR, { recursive: true });

  let totalWebp = 0;
  let totalMaster = 0;
  let totalWarnings = 0;

  try {
    for (const b of BANNERS) {
      const svgPath = join(TMP_DIR, `${b.slug}.svg`);
      const pngPath = join(TMP_DIR, `${b.slug}.png`);
      const masterPath = join(MASTERS_DIR, `${b.slug}.vectorcraft`);
      const webpPath = join(PUBLIC_STOCK_DIR, `${b.slug}.webp`);

      writeFileSync(svgPath, b.build(), "utf8");
      const vcRes = JSON.parse(run(VECTORCRAFT, ["convert", svgPath, masterPath]));
      const pngRes = JSON.parse(run(VECTORCRAFT, ["convert", masterPath, pngPath, "--scale", "1"]));
      run(PHOTOCRAFT, ["convert", pngPath, webpPath, "--quality", "90"]);

      const warnings = [...(vcRes.warnings || []), ...(pngRes.warnings || [])];
      totalWarnings += warnings.length;
      const mSize = statSync(masterPath).size;
      const wSize = statSync(webpPath).size;
      totalMaster += mSize;
      totalWebp += wSize;

      console.log(
        `✓ ${b.slug.padEnd(26)} master=${(mSize / 1024).toFixed(1).padStart(5)}KB  webp=${(wSize / 1024).toFixed(1).padStart(5)}KB` +
          (warnings.length ? `  WARNINGS=${warnings.length}: ${warnings.join("; ")}` : ""),
      );
    }
    console.log(
      `\nBuilt ${BANNERS.length} Cambridge TCG ArtCraft landing banners | masters=${(totalMaster / 1024).toFixed(0)}KB | webp=${(totalWebp / 1024).toFixed(0)}KB | warnings=${totalWarnings}`,
    );
    if (totalWarnings > 0) process.exitCode = 1;
  } finally {
    rmSync(TMP_DIR, { recursive: true, force: true });
  }
}

if (resolve(process.argv[1] || "") === fileURLToPath(import.meta.url)) {
  main();
}
