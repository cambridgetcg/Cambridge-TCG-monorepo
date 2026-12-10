/**
 * Server-side PNG infographic renderer via Next.js 16 ImageResponse (next/og).
 *
 * Uses strict Satori-compatible flexbox layout so every infographic slug can
 * be exported directly as a binary PNG at 16:9 (1600×900), 4:5 (1080×1350),
 * or 9:16 (1080×1920) without client Canvas or external rendering services.
 */

import { ImageResponse } from "next/og";
import {
  INFOGRAPHIC_ASPECTS,
  type InfographicAspect,
  type InfographicLiveContext,
  type InfographicSlug,
  type InfographicTheme,
} from "./types";
import { disclosureBreakdown, getInfographicBySlug, registeredGameTotal } from "./catalog";

interface PngHighlight {
  label: string;
  value: string;
  color: string;
}

interface PngMetricRow {
  label: string;
  value: string;
  detail: string;
  ratio: number;
  color: string;
}

export function renderInfographicPng(
  slug: InfographicSlug,
  aspect: InfographicAspect,
  theme: InfographicTheme,
  ctx: InfographicLiveContext,
): ImageResponse {
  const def = getInfographicBySlug(slug)!;
  const spec = INFOGRAPHIC_ASPECTS[aspect];
  const dark = theme === "dark";

  const bg = dark ? "#080c12" : "#f4f7fb";
  const surface = dark ? "#0f1622" : "#ffffff";
  const subtle = dark ? "#151f2e" : "#e7eef6";
  const border = dark ? "#27374d" : "#c8d5e5";
  const ink = dark ? "#eef4fb" : "#0f172a";
  const muted = dark ? "#b6c5d8" : "#334155";
  const faint = dark ? "#8fa5be" : "#475569";
  const accent = dark ? def.accentHex : "#0369a1";
  const emerald = dark ? "#5eead4" : "#047857";
  const amber = dark ? "#ffd166" : "#b45309";
  const rose = dark ? "#ff99ac" : "#be123c";
  const violet = dark ? "#bda6ff" : "#5b21b6";

  const palette = { accent, emerald, amber, rose, violet };
  const highlights = buildPngHighlights(slug, ctx, palette);
  const rows = buildPngMetricRows(slug, ctx, palette);
  const isLandscape = aspect === "16x9";
  const isTall = aspect === "9x16";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: bg,
          color: ink,
          padding: isLandscape ? 50 : 56,
          fontFamily: "sans-serif",
          border: `2px solid ${border}`,
        }}
      >
        {/* Top Kicker & Brand */}
        <div style={{ display: "flex", flexDirection: "column", gap: isTall ? 18 : 14 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ width: 8, height: 28, backgroundColor: accent, borderRadius: 2 }} />
              <div style={{ display: "flex", fontSize: 16, fontWeight: 700, letterSpacing: 2, color: accent }}>
                {def.kicker}
              </div>
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                backgroundColor: surface,
                border: `1px solid ${border}`,
                borderRadius: 8,
                padding: "8px 16px",
                fontSize: 14,
                fontWeight: 700,
                color: muted,
              }}
            >
              <div style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: emerald }} />
              <span>CAMBRIDGETCG.COM</span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              fontSize: isLandscape ? 46 : isTall ? 56 : 50,
              fontWeight: 700,
              letterSpacing: -1.2,
              color: ink,
              lineHeight: 1.08,
            }}
          >
            {def.title}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: isLandscape ? 19 : isTall ? 24 : 21,
              color: muted,
              lineHeight: 1.45,
            }}
          >
            {def.subtitle}
          </div>
        </div>

        {/* Highlight KPI Strip */}
        <div
          style={{
            display: "flex",
            gap: 16,
            marginTop: isLandscape ? 20 : 28,
          }}
        >
          {highlights.map((item) => (
            <div
              key={item.label}
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                backgroundColor: surface,
                border: `1px solid ${border}`,
                borderTop: `4px solid ${item.color}`,
                borderRadius: 10,
                padding: isTall ? "24px 22px" : "16px 20px",
                gap: 8,
              }}
            >
              <div style={{ display: "flex", fontSize: 13, fontWeight: 700, letterSpacing: 1.4, color: item.color }}>
                {item.label}
              </div>
              <div style={{ display: "flex", fontSize: isTall ? 36 : 28, fontWeight: 700, color: ink }}>
                {item.value}
              </div>
            </div>
          ))}
        </div>

        {/* Primary Metric Cards */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: isLandscape ? 12 : isTall ? 26 : 18,
            marginTop: isLandscape ? 18 : 28,
            marginBottom: isLandscape ? 18 : 28,
            flex: 1,
            justifyContent: "space-between",
          }}
        >
          {rows.map((row) => (
            <div
              key={row.label}
              style={{
                display: "flex",
                flexDirection: "column",
                ...(isLandscape ? {} : { flex: 1 }),
                justifyContent: "center",
                backgroundColor: surface,
                border: `1px solid ${border}`,
                borderLeft: `6px solid ${row.color}`,
                borderRadius: 10,
                padding: isLandscape ? "14px 22px" : isTall ? "28px 28px" : "20px 24px",
                gap: isTall ? 14 : 9,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16 }}>
                <div style={{ display: "flex", fontSize: isLandscape ? 19 : isTall ? 26 : 22, fontWeight: 700, color: ink }}>
                  {row.label}
                </div>
                <div style={{ display: "flex", fontSize: isLandscape ? 19 : isTall ? 25 : 21, fontWeight: 700, color: row.color }}>
                  {row.value}
                </div>
              </div>
              <div
                style={{
                  display: "flex",
                  width: "100%",
                  height: isTall ? 14 : 10,
                  backgroundColor: subtle,
                  borderRadius: 7,
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    width: `${Math.max(8, Math.min(100, Math.round(row.ratio * 100)))}%`,
                    height: "100%",
                    backgroundColor: row.color,
                    borderRadius: 7,
                  }}
                />
              </div>
              <div style={{ display: "flex", fontSize: isLandscape ? 14 : isTall ? 19 : 16, color: muted, lineHeight: 1.4 }}>
                {row.detail}
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: `1px solid ${border}`,
            paddingTop: 18,
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <div style={{ display: "flex", fontSize: 18, fontWeight: 700, color: ink }}>Cambridge TCG</div>
            <div style={{ display: "flex", fontSize: 13, color: faint }}>{`SOURCE: ${def.dataBasis}`}</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4 }}>
            <div style={{ display: "flex", fontSize: 14, fontWeight: 700, color: muted }}>
              {`${ctx.generatedOn} · ${aspect.toUpperCase()}`}
            </div>
            <div style={{ display: "flex", fontSize: 13, color: faint }}>cambridgetcg.com/infographics</div>
          </div>
        </div>
      </div>
    ),
    { width: spec.width, height: spec.height },
  );
}

function buildPngHighlights(
  slug: InfographicSlug,
  ctx: InfographicLiveContext,
  c: { accent: string; emerald: string; amber: string; rose: string; violet: string },
): PngHighlight[] {
  const fxDay = ctx.fxRates.as_of.slice(0, 10);
  switch (slug) {
    case "pull-rate-transparency": {
      const d = disclosureBreakdown();
      return [
        { label: "OFFICIAL TABLES", value: `${d.full.length} / ${d.totalPublishers}`, color: c.emerald },
        { label: "PARTIAL DISCLOSURE", value: `${d.partial.length} / ${d.totalPublishers}`, color: c.amber },
        { label: "ZERO OFFICIAL ODDS", value: `${d.none.length} / ${d.totalPublishers}`, color: c.rose },
      ];
    }
    case "cross-market-fx-corridor":
      return [
        { label: "£1 GBP → JPY", value: `¥${Math.round(ctx.fxRates.rates.JPY)}`, color: c.amber },
        { label: "£1 GBP → USD", value: `$${ctx.fxRates.rates.USD.toFixed(2)}`, color: c.emerald },
        { label: `ECB AS OF ${fxDay}`, value: `€${ctx.fxRates.rates.EUR.toFixed(2)}`, color: c.accent },
      ];
    case "one-piece-box-anatomy":
      return [
        { label: "JP BOOSTER BOX", value: "144 cards", color: c.amber },
        { label: "EN BOOSTER BOX", value: "288 cards", color: c.accent },
        { label: "SEALED CASE", value: "12 boxes", color: c.rose },
      ];
    case "pokemon-jp-vs-en-odds":
      return [
        { label: "EN FOILS / PACK", value: "≥3 guaranteed", color: c.amber },
        { label: "EN DISPLAY", value: "36 packs", color: c.accent },
        { label: "JP HIGH-CLASS", value: "10 packs", color: c.violet },
      ];
    case "tcg-catalog-atlas":
      return [
        { label: "REGISTERED GAMES", value: `${registeredGameTotal()}`, color: c.violet },
        { label: "SKU GRAMMAR", value: "5 segments", color: c.accent },
        { label: "SPEC LICENSE", value: "CC0-1.0", color: c.emerald },
      ];
    case "woodblock-to-holofoil":
      return [
        { label: "FIRST MICA PRINT", value: "1794 Edo", color: c.amber },
        { label: "KEYBLOCK ERA", value: "1835 Hiroshige", color: c.accent },
        { label: "MODERN PARALLELS", value: "2026 Alt-Art", color: c.violet },
      ];
  }
}

function buildPngMetricRows(
  slug: InfographicSlug,
  ctx: InfographicLiveContext,
  c: { accent: string; emerald: string; amber: string; rose: string; violet: string },
): PngMetricRow[] {
  const fxDay = ctx.fxRates.as_of.slice(0, 10);
  switch (slug) {
    case "pull-rate-transparency": {
      const d = disclosureBreakdown();
      return [
        {
          label: "Full Official Pull-Rate Tables",
          value: `${d.full.length} / ${d.totalPublishers} publishers`,
          detail: d.full.map((r) => `${r.publisher} (${r.games})`).join(" · "),
          ratio: d.full.length / d.totalPublishers,
          color: c.emerald,
        },
        {
          label: "Partial / Special-Set Disclosure",
          value: `${d.partial.length} / ${d.totalPublishers} publishers`,
          detail: d.partial.map((r) => `${r.publisher} (${r.games})`).join(" · "),
          ratio: d.partial.length / d.totalPublishers,
          color: c.amber,
        },
        {
          label: "Zero Official Pull Rates Published",
          value: `${d.none.length} / ${d.totalPublishers} publishers (8 games)`,
          detail: d.none.map((r) => r.publisher).join(" · "),
          ratio: d.none.length / d.totalPublishers,
          color: c.rose,
        },
      ];
    }
    case "cross-market-fx-corridor": {
      const r = ctx.fxRates.rates;
      return [
        {
          label: "Tokyo Desk · CardRush JP",
          value: `£1 = ¥${Math.round(r.JPY).toLocaleString("en-GB")}`,
          detail: `ECB FX as of ${fxDay} · Display-only JP retail observations`,
          ratio: 0.9,
          color: c.amber,
        },
        {
          label: "US Desk · TCGplayer",
          value: `£1 = $${r.USD.toFixed(2)}`,
          detail: "North American price guides · Display-only & derived multi-source input",
          ratio: 0.78,
          color: c.emerald,
        },
        {
          label: "EU Desk · Cardmarket",
          value: `£1 = €${r.EUR.toFixed(2)}`,
          detail: "European market benchmarks · Member display (bulk export paused)",
          ratio: 0.72,
          color: c.accent,
        },
        {
          label: "Cambridge Derived Telemetry (ctcg.market-derived/v1)",
          value: ctx.derivedStatus === "live" ? `${ctx.derivedIndices.length} LIVE INDICES` : "STAGED (NO FAKE DATA)",
          detail: "GBP reference prices, Base-100 set indices & JP/EU/US spread ratios",
          ratio: ctx.derivedStatus === "live" ? 1 : 0.35,
          color: c.violet,
        },
      ];
    }
    case "one-piece-box-anatomy":
      return [
        {
          label: "Pack & Box Volume (JP vs EN)",
          value: "144 JP vs 288 EN cards/box",
          detail: "24 packs/box both regions · JP 6 cards (¥220) vs EN 12 cards ($4.99 MSRP) · 12 boxes/case",
          ratio: 1,
          color: c.accent,
        },
        {
          label: "Super Rare (SR) & Alt-Art Parallels",
          value: "~7–9 SR · ~2 Alt-Art / EN box",
          detail: "Community-observed OP-16 era pattern (Bandai publishes no official guarantees)",
          ratio: 0.72,
          color: c.emerald,
        },
        {
          label: "Secret Rare (SEC) & Leader Parallel",
          value: "~0.5–1 SEC / box · ~1 Leader / 6 JP boxes",
          detail: "~5–8 base SECs per 12-box EN case",
          ratio: 0.42,
          color: c.violet,
        },
        {
          label: "SP & Manga Rare (Comic Parallel)",
          value: "SP ~1–2 / case · Manga ~1 / 2–6 cases",
          detail: "JP OP-16 Manga Rare ~1 per 100 boxes (~1 per 8 cartons) — high variance",
          ratio: 0.14,
          color: c.rose,
        },
      ];
    case "pokemon-jp-vs-en-odds":
      return [
        {
          label: "EN Standard Booster Pack (SV / Mega Era)",
          value: "10 cards · ≥3 Foils / Pack",
          detail: "4 Commons · 3 Uncommons · 2 Reverse Holo slots · 1 Holo Rare or better",
          ratio: 0.95,
          color: c.amber,
        },
        {
          label: "EN 36-Pack Booster Display",
          value: "360 cards · 6 boxes / case",
          detail: "No official printed per-box hit guarantee; IR/SIR/UR replace reverse or rare slots",
          ratio: 0.75,
          color: c.accent,
        },
        {
          label: "JP Standard & High-Class Boxes",
          value: "30×5 Standard · 10×10 High-Class",
          detail: "Structured Japanese box collation with dense High-Class foil slots & rare God Packs",
          ratio: 0.58,
          color: c.violet,
        },
        {
          label: "Official Chase Odds Disclosure",
          value: "Not Published by TPCi",
          detail: "All SIR / SAR / Hyper Rare probabilities are community break estimates",
          ratio: 0.16,
          color: c.rose,
        },
      ];
    case "tcg-catalog-atlas": {
      const top = [...ctx.catalogGames]
        .sort((a, b) => (b.cardCount ?? -1) - (a.cardCount ?? -1))
        .slice(0, 4);
      const max = Math.max(1, ...top.map((g) => g.cardCount ?? 0));
      return [
        {
          label: "Universal Card SKU Spec (CTCG-SKU-v1)",
          value: `${registeredGameTotal()} Registered Games`,
          detail: "GAME-SET-NUM-LANG-VAR canonical grammar (CC0 open specification)",
          ratio: 1,
          color: c.violet,
        },
        ...top.slice(0, 3).map((g, i) => ({
          label: `${g.name} [${g.code}]`,
          value: g.cardCount !== null ? `${g.cardCount.toLocaleString("en-GB")} catalog rows` : g.observed ? "Observed" : "Anticipated",
          detail: `Route: cambridgetcg.com/prices/${g.slug}`,
          ratio: g.cardCount && g.cardCount > 0 ? Math.max(0.12, g.cardCount / max) : 0.12,
          color: i === 0 ? c.accent : i === 1 ? c.emerald : c.amber,
        })),
      ];
    }
    case "woodblock-to-holofoil":
      return [
        {
          label: "1794 · Edo Mica-Ground Portraits",
          value: "Tōshūsai Sharaku",
          detail: "Crushed white mica on woodblock prints pioneered light-reactive collector sheen (Met Open Access)",
          ratio: 0.4,
          color: c.amber,
        },
        {
          label: "1835 · Multi-Block Prussian Blue Editions",
          value: "Utagawa Hiroshige",
          detail: "Keyblock registration + layered mineral pigments shaped Japanese serialized print craft (ArtIC)",
          ratio: 0.62,
          color: c.accent,
        },
        {
          label: "1996 · First-Gen Metallic Card Foils",
          value: "Selective Ink Over Foil",
          detail: "Opaque white masks over metallic laminate turned rarity tiers into physical optics",
          ratio: 0.82,
          color: c.emerald,
        },
        {
          label: "2026 · Parallel Alt-Arts & Named Hands",
          value: "Cambridge TCG Media Archive",
          detail: "Diffraction micro-etching paired with verified illustrator credits at /artists & /media",
          ratio: 1,
          color: c.violet,
        },
      ];
  }
}
