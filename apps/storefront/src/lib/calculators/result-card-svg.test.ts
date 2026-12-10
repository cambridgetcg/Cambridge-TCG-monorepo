import { describe, expect, it } from "vitest";
import { renderResultCardSvg, resultCardDataUri, type ResultCardSpec } from "./result-card-svg";

const SAMPLE_SPEC: ResultCardSpec = {
  filenameStem: "cambridgetcg-test-card",
  kicker: "Pull Odds · One Piece & <Test>",
  title: "Manga Rare Odds — 24 Packs",
  subtitle: "Conservative to optimistic band across community case breaks",
  accentHex: "#5cd1ff",
  kpis: [
    { label: "Hit chance", value: "1.4% – 4.1%", sublabel: "≥1 hit in 24 packs", accent: true },
    { label: "50% odds", value: "17–50 boxes", sublabel: "400–1,198 packs" },
    { label: "90% odds", value: "56–166 boxes", sublabel: "1,325–3,978 packs" },
  ],
  rows: [
    { label: "1 box (24 packs)", value: "1.4% – 4.1%", barPct: 4.1 },
    { label: "1 case (12 boxes)", value: "15.4% – 39.4%", barPct: 39.4 },
  ],
  basisLine: "Snapshot 2026-07-23 · Estimates, not publisher promises",
  routePath: "/tools/pull-odds",
};

describe("result-card-svg generator", () => {
  it("renders valid, XML-escaped dark and light 16:9 SVGs with Cambridge TCG attribution", () => {
    const dark = renderResultCardSvg(SAMPLE_SPEC, "dark");
    const light = renderResultCardSvg(SAMPLE_SPEC, "light");

    expect(dark).toContain('viewBox="0 0 1200 675"');
    expect(dark).toContain("CAMBRIDGETCG.COM");
    expect(dark).toContain("cambridgetcg.com/tools/pull-odds");
    expect(dark).toContain("&amp; &lt;TEST&gt;");
    expect(dark).toContain("#080c12");
    expect(light).toContain("#f4f7fb");

    const uri = resultCardDataUri(dark);
    expect(uri.startsWith("data:image/svg+xml;charset=utf-8,")).toBe(true);
  });
});
