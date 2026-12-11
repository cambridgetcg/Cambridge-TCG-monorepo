#!/usr/bin/env node
/**
 * Cambridge TCG ArtCraft Social Campaign Pack Generator
 *
 * Reuses the Obsidian Tech Vault + Heritage Brass tokens, official reversed
 * vector lockup, and 20 bespoke vector scenes from `marketing/stock/build-stock.mjs`
 * to generate 30 platform-native ArtCraft social assets across YouTube,
 * Instagram / LinkedIn (4:5), and X / Bluesky:
 *
 *   - 6 YouTube 1280x720 thumbnails + 1 YouTube 2560x1440 safe-area channel banner
 *   - 2 Instagram/LinkedIn 5-slide 1080x1350 carousels (10 slides) + 4 standalone 1080x1350 cards
 *   - 8 X / Bluesky 1600x900 feed cards + 1 X / Bluesky 1500x500 avatar-safe header banner
 *
 * Every asset is saved both as an editable `.vectorcraft` studio master in
 * `masters/` (openable directly in VectorCraft.app, live Inter typography,
 * warnings=0) and as a crisp upload-ready PNG in `exports/<channel>/`, plus a
 * machine-readable `manifest.json`.
 */

import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import {
  C,
  SCENE_BY_SLUG,
  card,
  dotGrid,
  esc,
  lockupReversedInner,
  pill,
  resolveCli,
  sharedDefs,
  wrapLines,
} from "../../stock/build-stock.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const MASTERS_DIR = resolve(__dirname, "masters");
const EXPORTS_DIR = resolve(__dirname, "exports");
const TMP_DIR = resolve(__dirname, ".tmp-social");

const VECTORCRAFT = resolveCli("vectorcraft-cli");

function run(bin, args) {
  return execFileSync(bin, args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
}

function sceneSvg(slug, prefix) {
  const s = SCENE_BY_SLUG[slug];
  if (!s) throw new Error(`Unknown stock scene: ${slug}`);
  return s.draw(prefix);
}

function progressDots(cxStart, cy, total, activeIdx, { activeColor = C.cyan, idleColor = C.line } = {}) {
  const out = [];
  for (let i = 0; i < total; i++) {
    const active = i === activeIdx;
    const x = cxStart + i * 26;
    if (active) {
      out.push(`<rect x="${x - 8}" y="${cy - 5}" width="26" height="10" rx="5" fill="${activeColor}"/>`);
    } else {
      const shift = i > activeIdx ? 10 : 0;
      out.push(`<circle cx="${x + shift}" cy="${cy}" r="5" fill="${idleColor}"/>`);
    }
  }
  return out.join("\n    ");
}

// ============================================================================
// 1. YOUTUBE 1280x720 THUMBNAILS (6)
// ============================================================================
const YOUTUBE_THUMBS = [
  {
    id: "yt-01-japan-import-vat",
    slug: "blog-japan-import-vat",
    eyebrow: "UK £135 RULE",
    title: ["Japan to UK", "Card VAT Math"],
    sub: "Avoid £8–£18 border handling shocks with proxy consolidation under £135.",
    url: "https://cambridgetcg.com/blog/uk-135-import-vat-japan-tcg-proxy-guide?utm_source=youtube&utm_medium=video&utm_campaign=japan_import_vat",
    alt: "Cambridge TCG YouTube thumbnail titled Japan to UK Card VAT Math showing a consolidated CardRush proxy parcel beside the £135 HMRC threshold bar.",
  },
  {
    id: "yt-02-psa-cgc-uk-grading",
    slug: "blog-psa-cgc-uk-grading",
    eyebrow: "GRADING ROI 2026",
    title: ["PSA vs CGC UK", "Worth Grading?"],
    sub: "CGC London bulk ~£16.80 vs PSA UK dealers £35–£65+ and exact Gem-10 EV.",
    url: "https://cambridgetcg.com/blog/psa-vs-cgc-uk-grading-breakeven-2026?utm_source=youtube&utm_medium=video&utm_campaign=psa_vs_cgc_uk",
    alt: "Cambridge TCG YouTube thumbnail titled PSA vs CGC UK Worth Grading comparing London CGC bulk fees and PSA dealer costs against a 46.5% breakeven chart.",
  },
  {
    id: "yt-03-seller-fees-margin",
    slug: "blog-seller-fees-margin",
    eyebrow: "SELLER MARGINS",
    title: ["Cardmarket vs", "eBay & Whatnot"],
    sub: "Where £17–£27 per £200 card disappears in UK marketplace fees and VAT.",
    url: "https://cambridgetcg.com/blog/cardmarket-vs-ebay-uk-vs-whatnot-seller-fees-2026?utm_source=youtube&utm_medium=video&utm_campaign=seller_fees_2026",
    alt: "Cambridge TCG YouTube thumbnail comparing net UK seller payouts across Cardmarket, Whatnot UK, and eBay UK Business.",
  },
  {
    id: "yt-04-jp-en-pull-rates",
    slug: "blog-jp-en-pull-rates",
    eyebrow: "BOX PULL RATES",
    title: ["JP vs EN", "Booster Odds"],
    sub: "Structured Japanese hit floors vs English variance across One Piece & Pokémon.",
    url: "https://cambridgetcg.com/blog/japanese-vs-english-booster-box-pull-rates-2026?utm_source=youtube&utm_medium=video&utm_campaign=jp_vs_en_odds",
    alt: "Cambridge TCG YouTube thumbnail contrasting structured Japanese booster box pull rates against wide-variance English boxes.",
  },
  {
    id: "yt-05-counterfeit-resealed",
    slug: "blog-counterfeit-resealed",
    eyebrow: "AUTHENTICITY",
    title: ["Spot Resealed", "& Fake Cards"],
    sub: "4 non-destructive physical checks: shrink seams, 10x foil texture, mass & core.",
    url: "https://cambridgetcg.com/blog/spot-resealed-booster-boxes-fake-tcg-cards?utm_source=youtube&utm_medium=video&utm_campaign=spot_fakes",
    alt: "Cambridge TCG YouTube thumbnail showing a 10x magnifying loupe over directional foil texture beside a 4-point authenticity checklist.",
  },
  {
    id: "yt-06-hypergeometric-mulligan",
    slug: "blog-hypergeometric-mulligan",
    eyebrow: "DECK MATH",
    title: ["Hypergeometric", "Mulligan Odds"],
    sub: "Exact Turn-1 consistency for One Piece, Pokémon 6-prize, MTG & Lorcana.",
    url: "https://cambridgetcg.com/blog/tcg-hypergeometric-mulligan-deck-math?utm_source=youtube&utm_medium=video&utm_campaign=mulligan_math",
    alt: "Cambridge TCG YouTube thumbnail titled Hypergeometric Mulligan Odds showing Turn-1 hit probability bars for 4, 8, and 12 deck copies.",
  },
];

function buildYoutubeThumbSvg(item, idx) {
  const p = `yt${idx}`;
  const [l1, l2] = item.title;
  const pillW = Math.max(182, Math.round(item.eyebrow.length * 11 + 36));
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720">
  <title>${esc(item.title.join(" "))} — Cambridge TCG</title>
  ${sharedDefs(p)}
  <rect width="1280" height="720" fill="${C.bg}"/>
  ${dotGrid(1280, 720, 44)}
  <ellipse cx="920" cy="360" rx="460" ry="290" fill="url(#${p}-glow-cyan)"/>
  <rect x="0" y="0" width="1280" height="8" fill="url(#${p}-top-bar)"/>

  <g transform="translate(64, 54) scale(0.46)">
    ${lockupReversedInner}
  </g>

  ${pill(64, 152, pillW, 38, item.eyebrow, { fill: C.cyanWash, stroke: C.cyanStroke, color: C.cyan, fontSize: 14 })}

  <text x="64" y="274" font-family="Inter" font-size="56" font-weight="600" fill="${C.ink}">${esc(l1)}</text>
  <text x="64" y="342" font-family="Inter" font-size="56" font-weight="600" fill="${C.cyan}">${esc(l2)}</text>

  ${wrapLines(item.sub, 34)
    .slice(0, 3)
    .map(
      (ln, i) =>
        `<text x="64" y="${416 + i * 34}" font-family="Inter" font-size="22" font-weight="400" fill="${C.muted}">${esc(ln)}</text>`,
    )
    .join("\n  ")}

  <line x1="64" y1="604" x2="536" y2="604" stroke="${C.line}" stroke-width="1.5"/>
  <text x="64" y="652" font-family="Inter" font-size="22" font-weight="600" fill="${C.parchment}">cambridgetcg.com</text>
  <text x="292" y="652" font-family="Inter" font-size="18" font-weight="500" fill="${C.mint}">Free Calculators</text>

  ${card(582, 68, 636, 584, { rx: 28, fill: C.bgAlt, stroke: C.lineStrong, strokeWidth: 2 })}
  <g transform="translate(600, 218) scale(0.625)">
    ${sceneSvg(item.slug, p)}
  </g>
</svg>`;
}

// ============================================================================
// 2. YOUTUBE CHANNEL BANNER (2560x1440, safe area 1546x423 centered at y=508)
// ============================================================================
function buildYoutubeBannerSvg() {
  const p = "ytb";
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="2560" height="1440" viewBox="0 0 2560 1440">
  <title>Cambridge TCG YouTube Channel Banner</title>
  ${sharedDefs(p)}
  <rect width="2560" height="1440" fill="${C.bg}"/>
  ${dotGrid(2560, 1440, 64)}
  <ellipse cx="1280" cy="720" rx="900" ry="380" fill="url(#${p}-glow-cyan)"/>
  <ellipse cx="1700" cy="720" rx="540" ry="260" fill="url(#${p}-glow-brass)"/>

  <!-- Safe-area framing band (y=508..931, x=507..2053) -->
  <rect x="0" y="508" width="2560" height="4" fill="url(#${p}-top-bar)"/>
  <rect x="0" y="932" width="2560" height="2" fill="${C.line}"/>

  <!-- Centered Safe-Area Content (x: 560..2000, y: 540..900) -->
  <g transform="translate(580, 580) scale(0.76)">
    ${lockupReversedInner}
  </g>
  <text x="580" y="726" font-family="Inter" font-size="56" font-weight="600" fill="${C.ink}">Trading card intelligence,</text>
  <text x="580" y="794" font-family="Inter" font-size="56" font-weight="600" fill="${C.cyan}">built in the open.</text>
  <text x="580" y="856" font-family="Inter" font-size="25" fill="${C.muted}">Prices · 13-Game Odds · Japan VAT · Seller Tools</text>

  <!-- Right KPI card inside safe area (x: 1470..1990) -->
  ${card(1476, 560, 514, 316, { rx: 26, fill: C.surface, stroke: C.lineStrong, strokeWidth: 2 })}
  ${pill(1512, 594, 212, 38, "CAMBRIDGETCG.COM", { fill: C.brassWash, stroke: C.brassStroke, color: C.brass, fontSize: 15 })}
  <text x="1512" y="692" font-family="Inter" font-size="34" font-weight="600" fill="${C.ink}">5 Free Calculators</text>
  <text x="1512" y="738" font-family="Inter" font-size="24" fill="${C.muted}">Live ECB FX · 16:9 PNG Exports</text>
  ${pill(1512, 786, 134, 44, "CC0 Specs", { fill: C.violetWash, stroke: C.violetStroke, color: C.violet, fontSize: 16 })}
  ${pill(1660, 786, 146, 44, "Data MCP", { fill: C.cyanWash, stroke: C.cyanStroke, color: C.cyan, fontSize: 16 })}
  ${pill(1820, 786, 134, 44, "UK / EU", { fill: C.mintWash, stroke: C.mintStroke, color: C.mint, fontSize: 16 })}
</svg>`;
}

// ============================================================================
// 3. INSTAGRAM / LINKEDIN 4:5 CAROUSELS (2 × 5 = 10 SLIDES, 1080x1350)
// ============================================================================
const CAROUSELS = [
  {
    prefix: "ig-carousel-import",
    campaign: "ig_japan_import_carousel",
    url: "https://cambridgetcg.com/tools/import-calculator?utm_source=instagram&utm_medium=carousel&utm_campaign=japan_import_vat",
    slides: [
      {
        eyebrow: "SWIPE · JAPAN TO UK MATH",
        title: ["Importing Cards", "From Japan?"],
        body: "Why a ¥4,000 single can cost double alone — and how the £135 rule works in 2026.",
        slug: "blog-japan-import-vat",
        footer: "Slide 1 of 5 · Cambridge TCG",
      },
      {
        eyebrow: "01 · THE CONSOLIDATION EFFECT",
        title: ["Never Ship", "One Card Alone"],
        body: "Batch 10–20 CardRush singles inside a 45-day proxy warehouse window to slash EMS overhead.",
        slug: "guide-from-japan",
        footer: "Slide 2 of 5 · Proxy Consolidation",
      },
      {
        eyebrow: "02 · THE £135 HMRC LINE",
        title: ["≤ £135 Means", "£0 Customs Duty"],
        body: "Test intrinsic card value before shipping. Check whether your proxy pre-collects 20% UK VAT.",
        slug: "tool-import-calculator",
        footer: "Slide 3 of 5 · UK Customs Rules",
      },
      {
        eyebrow: "03 · WATCH CARRIER FEES",
        title: ["Hidden £8–£18", "Handling Bills"],
        body: "If VAT is unpaid at dispatch or goods pass £135, Royal Mail, Parcelforce or DHL bill clearance fees.",
        slug: "blog-cross-market-fx-lag",
        footer: "Slide 4 of 5 · Border Clearance",
      },
      {
        eyebrow: "04 · MODEL BEFORE CHECKOUT",
        title: ["Free Live-FX", "Import Calculator"],
        body: "Check live ECB GBP/JPY, Remambo fees, and UK £135 / EU €150 alerts at cambridgetcg.com/tools.",
        slug: "guide-buying-cards",
        footer: "Save & Share · cambridgetcg.com/tools",
      },
    ],
  },
  {
    prefix: "ig-carousel-fees",
    campaign: "ig_seller_fees_carousel",
    url: "https://cambridgetcg.com/tools/seller-margin?utm_source=instagram&utm_medium=carousel&utm_campaign=seller_fees_2026",
    slides: [
      {
        eyebrow: "SWIPE · UK SELLER MARGINS",
        title: ["Where Do TCG", "Seller Fees Go?"],
        body: "Cardmarket vs eBay UK vs Whatnot on the exact same £200 trading card.",
        slug: "blog-seller-fees-margin",
        footer: "Slide 1 of 5 · Cambridge TCG",
      },
      {
        eyebrow: "01 · CARDMARKET EUROPE",
        title: ["5% Flat +", "€100 Item Cap"],
        body: "Lowest online overhead for raw singles — and massive savings on £2,000+ grails.",
        slug: "tool-seller-margin",
        footer: "Slide 2 of 5 · Cardmarket Math",
      },
      {
        eyebrow: "02 · EBAY UK SPLIT",
        title: ["0% Hobbyist vs", "~13% Business"],
        body: "Commercial sellers pay category FVF, £0.30–£0.40/order, 0.35% reg fee, plus optional ads.",
        slug: "blog-psa-cgc-uk-grading",
        footer: "Slide 3 of 5 · eBay UK Reality",
      },
      {
        eyebrow: "03 · WHATNOT UK VAT",
        title: ["20% VAT On", "Platform Fees"],
        body: "Non-VAT-registered UK sellers add 20% VAT onto 6.67% commission + 2.42% processing.",
        slug: "tool-grading-roi",
        footer: "Slide 4 of 5 · Live Auctions",
      },
      {
        eyebrow: "04 · 7-CHANNEL WORKBENCH",
        title: ["Compare Fees +", "Card-Show Desk"],
        body: "Run 7 channels and build instant cash/trade buylists offline at cambridgetcg.com/tools/seller-margin.",
        slug: "guide-condition-grading",
        footer: "Save & Share · cambridgetcg.com/tools",
      },
    ],
  },
];

function buildPortraitCardSvg(item, p, { slideIdx = null, slideTotal = null } = {}) {
  const [l1, l2] = item.title;
  const pillW = Math.max(210, Math.round(item.eyebrow.length * 10.6 + 38));
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
  <title>${esc(item.title.join(" "))} — Cambridge TCG</title>
  ${sharedDefs(p)}
  <rect width="1080" height="1350" fill="${C.bg}"/>
  ${dotGrid(1080, 1350, 44)}
  <ellipse cx="540" cy="860" rx="460" ry="300" fill="url(#${p}-glow-cyan)"/>
  <rect x="0" y="0" width="1080" height="8" fill="url(#${p}-top-bar)"/>

  <!-- Header lockup -->
  <g transform="translate(72, 62) scale(0.46)">
    ${lockupReversedInner}
  </g>
  ${pill(72, 152, pillW, 38, item.eyebrow, { fill: C.cyanWash, stroke: C.cyanStroke, color: C.cyan, fontSize: 14 })}

  <!-- Display Headline -->
  <text x="72" y="274" font-family="Inter" font-size="64" font-weight="600" fill="${C.ink}">${esc(l1)}</text>
  <text x="72" y="352" font-family="Inter" font-size="64" font-weight="600" fill="${C.cyan}">${esc(l2)}</text>

  <!-- Concise body copy -->
  ${wrapLines(item.body, 40)
    .slice(0, 3)
    .map(
      (ln, i) =>
        `<text x="72" y="${424 + i * 38}" font-family="Inter" font-size="26" font-weight="400" fill="${C.muted}">${esc(ln)}</text>`,
    )
    .join("\n  ")}

  <!-- Central ArtCraft Stage -->
  ${card(72, 576, 936, 560, { rx: 28, fill: C.bgAlt, stroke: C.lineStrong, strokeWidth: 2 })}
  <g transform="translate(96, 636) scale(0.925)">
    ${sceneSvg(item.slug, p)}
  </g>

  <!-- Footer Strip + optional carousel progress dots -->
  <line x1="72" y1="1208" x2="1008" y2="1208" stroke="${C.line}" stroke-width="1.5"/>
  <text x="72" y="1266" font-family="Inter" font-size="22" font-weight="600" fill="${C.parchment}">${esc(item.footer)}</text>
  ${
    slideIdx !== null && slideTotal !== null
      ? progressDots(844, 1258, slideTotal, slideIdx)
      : `<text x="1008" y="1266" text-anchor="end" font-family="Inter" font-size="20" font-weight="500" fill="${C.mint}">cambridgetcg.com</text>`
  }
</svg>`;
}

// ============================================================================
// 4. STANDALONE INSTAGRAM / LINKEDIN 4:5 PLAYBOOK CARDS (4, 1080x1350)
// ============================================================================
const IG_STANDALONES = [
  {
    id: "ig-card-01-grading-ev",
    slug: "tool-grading-roi",
    eyebrow: "GRADING CHEAT SHEET",
    title: ["Should You Grade", "Or Sell Raw?"],
    body: "Modern Grade 9 slabs often trade near raw NM. Solve your exact Gem-10 breakeven hit rate first.",
    footer: "Free Tool · cambridgetcg.com/tools/grading-roi",
    url: "https://cambridgetcg.com/tools/grading-roi?utm_source=instagram&utm_medium=post&utm_campaign=grading_ev",
    alt: "Cambridge TCG 4:5 playbook card explaining grading breakeven expected value vs selling raw today.",
  },
  {
    id: "ig-card-02-pull-odds",
    slug: "tool-pull-odds",
    eyebrow: "BOX ODDS REALITY",
    title: ["1 in 12 Boxes", "Isn't 100% Odds"],
    body: "12 loose boxes of a 1-in-12 chase only gives a 64.8% hit chance. Check binomial 50%/90% milestones.",
    footer: "13 Audited Games · cambridgetcg.com/tools/pull-odds",
    url: "https://cambridgetcg.com/tools/pull-odds?utm_source=instagram&utm_medium=post&utm_campaign=pull_odds",
    alt: "Cambridge TCG 4:5 card illustrating binomial booster box probability across 13 audited trading card games.",
  },
  {
    id: "ig-card-03-fake-check",
    slug: "blog-counterfeit-resealed",
    eyebrow: "4-POINT CHECKLIST",
    title: ["Spot Fake Cards", "& Reseals Fast"],
    body: "Check factory shrink vents, 10x directional foil texture, digital scale weight, and rosette print.",
    footer: "Field Checklist · cambridgetcg.com/blog",
    url: "https://cambridgetcg.com/blog/spot-resealed-booster-boxes-fake-tcg-cards?utm_source=instagram&utm_medium=post&utm_campaign=authenticity_check",
    alt: "Cambridge TCG 4:5 authenticity checklist card covering shrink wrap, directional foil texture, weight, and print rosette.",
  },
  {
    id: "ig-card-04-mulligan-math",
    slug: "tool-play-odds",
    eyebrow: "COMPETITIVE DECKS",
    title: ["Stop Guessing", "Copy Counts"],
    body: "Going from 1 copy to 2 cuts Pokémon 6-prize lockout from 10.0% to 0.85%. Model exact mulligans.",
    footer: "Deck Odds · cambridgetcg.com/play/odds",
    url: "https://cambridgetcg.com/play/odds?utm_source=instagram&utm_medium=post&utm_campaign=deck_mulligan_math",
    alt: "Cambridge TCG 4:5 card showing hypergeometric opening-hand, combo, and Pokémon 6-prize probabilities.",
  },
];

// ============================================================================
// 5. X & BLUESKY 1600x900 FEED CARDS (8) + 1500x500 HEADER BANNER (1)
// ============================================================================
const X_BSKY_CARDS = [
  {
    id: "xb-01-japan-vat",
    slug: "blog-japan-import-vat",
    eyebrow: "IMPORT PLAYBOOK",
    title: ["UK £135 Import VAT", "For Japanese Cards"],
    sub: "How proxy consolidation and pre-paid VAT keep CardRush hauls predictable.",
    url: "https://cambridgetcg.com/blog/uk-135-import-vat-japan-tcg-proxy-guide?utm_source=social&utm_medium=post&utm_campaign=japan_vat",
    alt: "Cambridge TCG 16:9 card on UK £135 import VAT rules and Japanese proxy card consolidation.",
  },
  {
    id: "xb-02-psa-cgc",
    slug: "blog-psa-cgc-uk-grading",
    eyebrow: "GRADING ROI",
    title: ["PSA vs CGC UK", "2026 Cost & EV"],
    sub: "London Bloomsbury bulk drop-off vs US middleman liquidity and breakeven math.",
    url: "https://cambridgetcg.com/blog/psa-vs-cgc-uk-grading-breakeven-2026?utm_source=social&utm_medium=post&utm_campaign=psa_cgc_uk",
    alt: "Cambridge TCG 16:9 card comparing CGC UK London and PSA UK dealer grading fees and breakeven EV.",
  },
  {
    id: "xb-03-seller-fees",
    slug: "blog-seller-fees-margin",
    eyebrow: "SELLER MARGINS",
    title: ["Cardmarket vs eBay", "vs Whatnot UK"],
    sub: "7-channel net payout comparison including the €100 Cardmarket cap and VAT on fees.",
    url: "https://cambridgetcg.com/blog/cardmarket-vs-ebay-uk-vs-whatnot-seller-fees-2026?utm_source=social&utm_medium=post&utm_campaign=seller_margins",
    alt: "Cambridge TCG 16:9 card comparing UK trading card seller fees across Cardmarket, Whatnot, and eBay.",
  },
  {
    id: "xb-04-pull-odds",
    slug: "tool-pull-odds",
    eyebrow: "FREE TOOL",
    title: ["13-Game Pull-Rate", "& Box-Odds Tool"],
    sub: "Honest conservative-to-optimistic bands with 50% and 90% milestones.",
    url: "https://cambridgetcg.com/tools/pull-odds?utm_source=social&utm_medium=post&utm_campaign=pull_odds_tool",
    alt: "Cambridge TCG 16:9 card showcasing the 13-game binomial pull-rate and box-odds calculator.",
  },
  {
    id: "xb-05-counterfeit",
    slug: "blog-counterfeit-resealed",
    eyebrow: "AUTHENTICITY",
    title: ["4-Point Reseal &", "Counterfeit Check"],
    sub: "Non-destructive optical checks for shrink vents, foil texture, mass, and print dots.",
    url: "https://cambridgetcg.com/blog/spot-resealed-booster-boxes-fake-tcg-cards?utm_source=social&utm_medium=post&utm_campaign=fake_check",
    alt: "Cambridge TCG 16:9 card summarizing the 4-point physical check for resealed boxes and fake singles.",
  },
  {
    id: "xb-06-mulligan",
    slug: "tool-play-odds",
    eyebrow: "COMPETITIVE TOOL",
    title: ["Game-Exact Mulligan", "& 6-Prize Odds"],
    sub: "Model One Piece, Pokémon, MTG London, and Lorcana selective alter probabilities.",
    url: "https://cambridgetcg.com/play/odds?utm_source=social&utm_medium=post&utm_campaign=mulligan_tool",
    alt: "Cambridge TCG 16:9 card showcasing the game-aware hypergeometric mulligan and prize calculator.",
  },
  {
    id: "xb-07-fx-corridor",
    slug: "blog-cross-market-fx-lag",
    eyebrow: "TELEMETRY",
    title: ["JP · EU · UK Card", "Price Corridor"],
    sub: "Live ECB FX normalization from Tokyo CardRush to European Cardmarket and UK GBP.",
    url: "https://cambridgetcg.com/blog/jp-eu-uk-cross-market-tcg-price-corridor?utm_source=social&utm_medium=post&utm_campaign=fx_corridor",
    alt: "Cambridge TCG 16:9 card mapping the Tokyo, European, and UK cross-market trading card price corridor.",
  },
  {
    id: "xb-08-open-sku-mcp",
    slug: "blog-open-sku-agentic-catalog",
    eyebrow: "OPEN STANDARDS",
    title: ["CTCG-SKU-v1 &", "Standard Data MCP"],
    sub: "CC0 canonical card identity and rights-tagged JSON endpoints for shops and AI agents.",
    url: "https://cambridgetcg.com/blog/canonical-tcg-sku-standard-agentic-data-mcp?utm_source=social&utm_medium=post&utm_campaign=open_sku_mcp",
    alt: "Cambridge TCG 16:9 card detailing the CC0 CTCG-SKU-v1 identifier standard and Data MCP endpoints.",
  },
];

function buildFeedCardSvg(item, idx) {
  const p = `xb${idx}`;
  const [l1, l2] = item.title;
  const pillW = Math.max(196, Math.round(item.eyebrow.length * 11 + 40));
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" viewBox="0 0 1600 900">
  <title>${esc(item.title.join(" "))} — Cambridge TCG</title>
  ${sharedDefs(p)}
  <rect width="1600" height="900" fill="${C.bg}"/>
  ${dotGrid(1600, 900, 48)}
  <ellipse cx="1140" cy="450" rx="540" ry="340" fill="url(#${p}-glow-cyan)"/>
  <rect x="0" y="0" width="1600" height="8" fill="url(#${p}-top-bar)"/>

  <g transform="translate(80, 68) scale(0.56)">
    ${lockupReversedInner}
  </g>

  ${pill(80, 186, pillW, 42, item.eyebrow, { fill: C.cyanWash, stroke: C.cyanStroke, color: C.cyan, fontSize: 15 })}

  <text x="80" y="328" font-family="Inter" font-size="60" font-weight="600" fill="${C.ink}">${esc(l1)}</text>
  <text x="80" y="402" font-family="Inter" font-size="60" font-weight="600" fill="${C.cyan}">${esc(l2)}</text>

  ${wrapLines(item.sub, 36)
    .slice(0, 3)
    .map(
      (ln, i) =>
        `<text x="80" y="${486 + i * 38}" font-family="Inter" font-size="25" font-weight="400" fill="${C.muted}">${esc(ln)}</text>`,
    )
    .join("\n  ")}

  <line x1="80" y1="756" x2="670" y2="756" stroke="${C.line}" stroke-width="1.5"/>
  <text x="80" y="814" font-family="Inter" font-size="24" font-weight="600" fill="${C.parchment}">cambridgetcg.com</text>
  <text x="330" y="814" font-family="Inter" font-size="21" font-weight="500" fill="${C.mint}">Open TCG Intelligence</text>

  ${card(728, 84, 796, 732, { rx: 32, fill: C.bgAlt, stroke: C.lineStrong, strokeWidth: 2 })}
  <g transform="translate(752, 272) scale(0.78)">
    ${sceneSvg(item.slug, p)}
  </g>
</svg>`;
}

function buildProfileBannerSvg() {
  const p = "xbb";
  // 1500x500; keep bottom-left x:0..340 y:270..500 uncluttered for circular avatar overlap
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1500" height="500" viewBox="0 0 1500 500">
  <title>Cambridge TCG X and Bluesky Profile Header Banner</title>
  ${sharedDefs(p)}
  <rect width="1500" height="500" fill="${C.bg}"/>
  ${dotGrid(1500, 500, 44)}
  <ellipse cx="960" cy="250" rx="580" ry="230" fill="url(#${p}-glow-cyan)"/>
  <ellipse cx="1220" cy="240" rx="340" ry="180" fill="url(#${p}-glow-brass)"/>
  <rect x="0" y="0" width="1500" height="6" fill="url(#${p}-top-bar)"/>

  <!-- Right-shifted main copy clears left profile avatar zone -->
  <g transform="translate(380, 68) scale(0.56)">
    ${lockupReversedInner}
  </g>
  <text x="380" y="218" font-family="Inter" font-size="48" font-weight="600" fill="${C.ink}">Trading card intelligence,</text>
  <text x="380" y="278" font-family="Inter" font-size="48" font-weight="600" fill="${C.cyan}">built in the open.</text>
  <text x="380" y="334" font-family="Inter" font-size="22" fill="${C.muted}">Prices · 13-Game Pull Odds · Japan Import VAT · Seller Tools · CC0 Specs</text>

  ${pill(380, 382, 198, 42, "cambridgetcg.com", { fill: C.brassWash, stroke: C.brassStroke, color: C.brass, fontSize: 16 })}
  ${pill(594, 382, 168, 42, "5 Free Tools", { fill: C.cyanWash, stroke: C.cyanStroke, color: C.cyan, fontSize: 16 })}
  ${pill(778, 382, 156, 42, "Data MCP", { fill: C.violetWash, stroke: C.violetStroke, color: C.violet, fontSize: 16 })}
  ${pill(950, 382, 184, 42, "Cambridge, UK", { fill: C.mintWash, stroke: C.mintStroke, color: C.mint, fontSize: 16 })}
</svg>`;
}

function buildAssetList() {
  const assets = [];

  YOUTUBE_THUMBS.forEach((item, idx) => {
    assets.push({
      id: item.id,
      channel: "youtube",
      kind: "thumbnail",
      width: 1280,
      height: 720,
      url: item.url,
      alt: item.alt,
      svg: buildYoutubeThumbSvg(item, idx),
    });
  });

  assets.push({
    id: "yt-banner-channel",
    channel: "youtube",
    kind: "channel-banner",
    width: 2560,
    height: 1440,
    url: "https://cambridgetcg.com/?utm_source=youtube&utm_medium=profile&utm_campaign=channel_banner",
    alt: "Cambridge TCG YouTube channel banner featuring the reversed brass lockup and safe-area tagline Trading card intelligence, built in the open.",
    svg: buildYoutubeBannerSvg(),
  });

  CAROUSELS.forEach((c, ci) => {
    c.slides.forEach((slide, si) => {
      const num = String(si + 1).padStart(2, "0");
      assets.push({
        id: `${c.prefix}-${num}`,
        channel: "instagram",
        kind: "carousel-slide",
        width: 1080,
        height: 1350,
        url: c.url,
        alt: `Cambridge TCG 4:5 carousel slide ${si + 1} of ${c.slides.length}: ${slide.title.join(" ")} — ${slide.body}`,
        svg: buildPortraitCardSvg(slide, `igc${ci}s${si}`, {
          slideIdx: si,
          slideTotal: c.slides.length,
        }),
      });
    });
  });

  IG_STANDALONES.forEach((item, idx) => {
    assets.push({
      id: item.id,
      channel: "instagram",
      kind: "standalone-card",
      width: 1080,
      height: 1350,
      url: item.url,
      alt: item.alt,
      svg: buildPortraitCardSvg(item, `igs${idx}`),
    });
  });

  X_BSKY_CARDS.forEach((item, idx) => {
    assets.push({
      id: item.id,
      channel: "x-bluesky",
      kind: "feed-card",
      width: 1600,
      height: 900,
      url: item.url,
      alt: item.alt,
      svg: buildFeedCardSvg(item, idx),
    });
  });

  assets.push({
    id: "xb-banner-profile",
    channel: "x-bluesky",
    kind: "profile-banner",
    width: 1500,
    height: 500,
    url: "https://cambridgetcg.com/?utm_source=social&utm_medium=profile&utm_campaign=header_banner",
    alt: "Cambridge TCG X and Bluesky profile header banner with avatar-safe layout and tagline Trading card intelligence, built in the open.",
    svg: buildProfileBannerSvg(),
  });

  return assets;
}

function main() {
  mkdirSync(MASTERS_DIR, { recursive: true });
  mkdirSync(join(EXPORTS_DIR, "youtube"), { recursive: true });
  mkdirSync(join(EXPORTS_DIR, "instagram"), { recursive: true });
  mkdirSync(join(EXPORTS_DIR, "x-bluesky"), { recursive: true });
  mkdirSync(TMP_DIR, { recursive: true });

  const assets = buildAssetList();
  const manifestEntries = [];
  let totalMasterBytes = 0;
  let totalPngBytes = 0;
  let totalWarnings = 0;

  try {
    for (const asset of assets) {
      const svgPath = join(TMP_DIR, `${asset.id}.svg`);
      const masterRel = `masters/${asset.id}.vectorcraft`;
      const exportRel = `exports/${asset.channel}/${asset.id}.png`;
      const masterPath = join(__dirname, masterRel);
      const exportPath = join(__dirname, exportRel);

      writeFileSync(svgPath, asset.svg, "utf8");
      const vcRes = JSON.parse(run(VECTORCRAFT, ["convert", svgPath, masterPath]));
      const pngRes = JSON.parse(run(VECTORCRAFT, ["convert", masterPath, exportPath, "--scale", "1"]));

      const warnings = [...(vcRes.warnings || []), ...(pngRes.warnings || [])];
      totalWarnings += warnings.length;

      const mSize = statSync(masterPath).size;
      const pSize = statSync(exportPath).size;
      totalMasterBytes += mSize;
      totalPngBytes += pSize;

      manifestEntries.push({
        id: asset.id,
        channel: asset.channel,
        kind: asset.kind,
        width: asset.width,
        height: asset.height,
        master: masterRel,
        export: exportRel,
        bytes: pSize,
        url: asset.url,
        alt: asset.alt,
      });

      console.log(
        `✓ ${asset.id.padEnd(28)} ${String(asset.width).padStart(4)}x${String(asset.height).padEnd(4)}  master=${(mSize / 1024).toFixed(1).padStart(5)}KB  png=${(pSize / 1024).toFixed(1).padStart(5)}KB` +
          (warnings.length ? `  WARNINGS=${warnings.length}: ${warnings.join("; ")}` : ""),
      );
    }

    const manifest = {
      schemaVersion: "cambridgetcg.social-pack/1",
      generatedAt: "2026-12-11",
      count: manifestEntries.length,
      assets: manifestEntries,
    };
    writeFileSync(join(__dirname, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n", "utf8");

    console.log(
      `\nBuilt ${assets.length} Cambridge TCG ArtCraft social assets | masters=${(totalMasterBytes / 1024).toFixed(0)}KB | png=${(totalPngBytes / 1024).toFixed(0)}KB | warnings=${totalWarnings}`,
    );
    if (totalWarnings > 0) process.exitCode = 1;
  } finally {
    rmSync(TMP_DIR, { recursive: true, force: true });
  }
}

if (resolve(process.argv[1] || "") === fileURLToPath(import.meta.url)) {
  main();
}
