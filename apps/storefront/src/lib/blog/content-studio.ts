/**
 * Cambridge TCG Content Creation Studio Engine.
 *
 * Pure browser-safe generator that converts audited Cambridge TCG modules
 * (Booster Set Hit Dossiers, Multi-Game Authentication Field Manuals,
 * Scam Forensics Vectors, and the 13-Game Pulls Snapshot) into:
 *   1. Publication-ready Blog Article Markdown (with YAML frontmatter,
 *      pull-rate tables, honesty disclosures, and citations)
 *   2. X / Threads Social Thread Draft (character-counted multi-post series)
 *   3. Short-Form Video Script (45–60s Reels / Shorts / TikTok with shot cues)
 *   4. Newsletter / Discord Community Digest Block
 *   5. Crisp Vector SVG Editorial Cards (16:9 · 4:5 · 9:16, Dark & Light themes)
 *      authored 100% in Cambridge vector geometry — NEVER embedding third-party
 *      publisher card images inside exportable graphics.
 */

import { PULLS_SNAPSHOT } from "@/lib/pulls/pull-rates";
import { AUTHENTICATION_MANUALS } from "./authentication";
import { BOOSTER_SET_DOSSIERS } from "./booster-sets";
import { SCAM_VECTORS } from "./scams";

export type StudioMode = "set-hits" | "fake-check" | "scam-alert" | "pull-reality";
export type StudioAspect = "16x9" | "4x5" | "9x16";
export type StudioTheme = "dark" | "light";
export type StudioChannel = "markdown" | "thread" | "video" | "digest";

export interface StudioTargetOption {
  id: string;
  label: string;
  sublabel: string;
}

export interface StudioGraphicSpec {
  kicker: string;
  title: string;
  subtitle: string;
  badge: string;
  accentHex: string;
  stats: readonly { label: string; value: string; note?: string }[];
  bullets: readonly string[];
  footerNote: string;
  sourceUrlPath: string;
}

export interface StudioBundle {
  mode: StudioMode;
  targetId: string;
  title: string;
  summary: string;
  markdown: string;
  threadPosts: readonly string[];
  videoScript: string;
  digest: string;
  graphic: StudioGraphicSpec;
}

export const STUDIO_ASPECT_DIMS: Readonly<
  Record<StudioAspect, { width: number; height: number; label: string }>
> = {
  "16x9": { width: 1200, height: 675, label: "16:9 Landscape (X · Blog · YouTube)" },
  "4x5": { width: 1080, height: 1350, label: "4:5 Portrait (Instagram · LinkedIn)" },
  "9x16": { width: 1080, height: 1920, label: "9:16 Vertical (Shorts · Reels · TikTok)" },
};

export function listStudioTargets(mode: StudioMode): StudioTargetOption[] {
  switch (mode) {
    case "set-hits":
      return BOOSTER_SET_DOSSIERS.map((s) => ({
        id: s.slug,
        label: `${s.gameName} · ${s.setCode}`,
        sublabel: s.title,
      }));
    case "fake-check":
      return AUTHENTICATION_MANUALS.map((m) => ({
        id: m.gameSlug,
        label: m.gameName,
        sublabel: `${m.checks.length} non-destructive forensic checks`,
      }));
    case "scam-alert":
      return SCAM_VECTORS.map((scam) => ({
        id: scam.id,
        label: scam.title,
        sublabel: `${scam.familyLabel} · ${scam.severity.toUpperCase()}`,
      }));
    case "pull-reality":
      return PULLS_SNAPSHOT.games.map((g) => ({
        id: g.slug,
        label: g.displayName,
        sublabel: `${g.sections.reduce((acc, sec) => acc + sec.rates.length, 0)} audited rate rows (${PULLS_SNAPSHOT.asOf})`,
      }));
  }
}

export function generateStudioBundle(mode: StudioMode, requestedTargetId?: string): StudioBundle {
  if (mode === "set-hits") {
    const dossier =
      BOOSTER_SET_DOSSIERS.find((s) => s.slug === requestedTargetId) ?? BOOSTER_SET_DOSSIERS[0];
    const topHits = dossier.hitCards.slice(0, 4);
    const topRates = dossier.pullRates.slice(0, 4);

    const markdown = [
      "---",
      `title: "${dossier.title}"`,
      `date: "${dossier.reviewedOn}"`,
      `game: "${dossier.gameName}"`,
      `set_code: "${dossier.setCode}"`,
      `source: "https://cambridgetcg.com/blog/sets/${dossier.slug}"`,
      "---",
      "",
      `# ${dossier.title}`,
      "",
      `> ${dossier.summary}`,
      "",
      "## Pack & Box Anatomy",
      `- **Cards per pack:** ${dossier.packAnatomy.cardsPerPack}`,
      `- **Packs per box:** ${dossier.packAnatomy.packsPerBox}`,
      `- **Boxes per case:** ${dossier.packAnatomy.boxesPerCase}`,
      `- **Guaranteed slots:** ${dossier.packAnatomy.guaranteedSlots}`,
      `- **Publisher disclosure:** ${dossier.packAnatomy.publisherDisclosure}`,
      "",
      "## Headline Chase Hits",
      ...topHits.map(
        (h) =>
          `- **${h.name}** (${h.cardNumber} · ${h.rarityTier}${h.artist ? ` · Illust: ${h.artist}` : ""}): ${h.pullNote} ${h.expertNote}`,
      ),
      "",
      "## Audited Pull Rates (Basis & Confidence)",
      "| Tier | Rate | Confidence | Basis |",
      "| --- | --- | --- | --- |",
      ...dossier.pullRates.map(
        (r) => `| ${r.tier} | ${r.rate} | ${r.confidence} | ${r.basis} |`,
      ),
      "",
      "## Expert Collector Takeaways",
      ...dossier.expertKnowledge.flatMap((k) => [`### ${k.heading}`, k.body, ""]),
      "## Counterfeit & Sealed Advisory",
      dossier.scamAndFakeAdvisory,
      "",
      `_Provenance: Audited ${dossier.reviewedOn} via Cambridge TCG (https://cambridgetcg.com/blog/sets/${dossier.slug}). Rates drift across print waves; treat community figures as dated snapshots, never publisher promises._`,
    ].join("\n");

    const threadPosts: string[] = [
      `1/5 ${dossier.gameName} (${dossier.setCode}) Booster Hit Breakdown — what is ACTUALLY inside the box before you rip:\n\n${dossier.subtitle}`,
      `2/5 Pack & Box Math:\n• Cards/pack: ${dossier.packAnatomy.cardsPerPack.slice(0, 95)}\n• Packs/box: ${dossier.packAnatomy.packsPerBox.slice(0, 80)}\n• Boxes/case: ${dossier.packAnatomy.boxesPerCase.slice(0, 70)}`,
      `3/5 Real Pull Odds (labelled by confidence):\n${topRates.slice(0, 3).map((r) => `• ${r.tier}: ${r.rate.slice(0, 65)} [${r.confidence}]`).join("\n")}`,
      `4/5 Top Chase & QC Watch:\n${topHits.slice(0, 2).map((h) => `• ${h.name} (${h.cardNumber}): ${h.pullNote.slice(0, 90)}`).join("\n")}`,
      `5/5 Scam & Fake Watch:\n${dossier.scamAndFakeAdvisory.slice(0, 210)}\n\nFull dossier + pull calculator: cambridgetcg.com/blog/sets/${dossier.slug}`,
    ];

    const videoScript = [
      `[0:00-0:05 | HOOK — Hold up sealed box / graphic card]`,
      `"Before you buy a box of ${dossier.gameName} (${dossier.setCode}), here is the real pull math nobody puts on the wrapper."`,
      "",
      `[0:05-0:20 | B-ROLL — Show pack anatomy & hit card gallery]`,
      `"Each display packs ${dossier.packAnatomy.packsPerBox}. ${dossier.packAnatomy.publisherDisclosure.slice(0, 150)}"`,
      "",
      `[0:20-0:38 | ON-SCREEN TABLE — Pull rates with confidence tags]`,
      ...topRates.slice(0, 3).map((r) => `- "${r.tier}: ${r.rate} (${r.confidence} confidence)."`),
      "",
      `[0:38-0:52 | MACRO SHOT — Counterfeit & collector warning]`,
      `"One thing to watch before buying raw or loose packs: ${dossier.scamAndFakeAdvisory.slice(0, 220)}"`,
      "",
      `[0:52-0:60 | OUTRO — Point to calculator]`,
      `"Run your own pack count in the free Pull-Odds Calculator at cambridgetcg.com/tools/pull-odds."`,
    ].join("\n");

    const digest = [
      `**${dossier.gameName} · ${dossier.setCode} Collector Brief (${dossier.reviewedOn})**`,
      dossier.summary,
      "",
      "**Key Ratios:**",
      ...topRates.map((r) => `• **${r.tier}:** ${r.rate} _(${r.confidence} confidence)_`),
      "",
      `**Counterfeit / Sealed Watch:** ${dossier.scamAndFakeAdvisory}`,
      `Read full set dossier: https://cambridgetcg.com/blog/sets/${dossier.slug}`,
    ].join("\n");

    return {
      mode,
      targetId: dossier.slug,
      title: dossier.title,
      summary: dossier.summary,
      markdown,
      threadPosts,
      videoScript,
      digest,
      graphic: {
        kicker: `BOOSTER SET DOSSIER · ${dossier.gameName.toUpperCase()} · ${dossier.setCode}`,
        title: `${dossier.gameName} (${dossier.setCode})`,
        subtitle: dossier.subtitle,
        badge: `AUDITED ${dossier.reviewedOn}`,
        accentHex: "#5cd1ff",
        stats: topRates.slice(0, 3).map((r) => ({
          label: r.tier,
          value: shortenStat(r.rate, 36),
          note: `${r.confidence.toUpperCase()} CONFIDENCE`,
        })),
        bullets: [
          `Headline hits: ${topHits.map((h) => `${h.name} (${h.cardNumber})`).join(" · ")}`,
          `Box anatomy: ${shortenStat(dossier.packAnatomy.packsPerBox, 96)}`,
          `Fake / sealed watch: ${shortenStat(dossier.scamAndFakeAdvisory, 115)}`,
        ],
        footerNote: `Reviewed ${dossier.reviewedOn} · Estimates carry explicit basis; not investment advice`,
        sourceUrlPath: `/blog/sets/${dossier.slug}`,
      },
    };
  }

  if (mode === "fake-check") {
    const manual =
      AUTHENTICATION_MANUALS.find((m) => m.gameSlug === requestedTargetId) ??
      AUTHENTICATION_MANUALS[0];
    const decisive = manual.checks.filter((c) => c.severity === "decisive");

    const markdown = [
      "---",
      `title: "${manual.headline}"`,
      `date: "${manual.reviewedOn}"`,
      `game: "${manual.gameName}"`,
      `source: "https://cambridgetcg.com/blog/authentication/${manual.gameSlug}"`,
      "---",
      "",
      `# ${manual.headline}`,
      "",
      manual.summary,
      "",
      "## Physical Baseline",
      `- **Dimensions:** ${manual.cardDimensions}`,
      `- **Typical Weight:** ${manual.typicalWeight}`,
      `- **Cardstock Core:** ${manual.coreLayer}`,
      "",
      "## Non-Destructive Forensic Checks",
      ...manual.checks.flatMap((c, idx) => [
        `### ${idx + 1}. ${c.title} (${c.tool} · ${c.severity})`,
        `- **Genuine:** ${c.genuineSignature}`,
        `- **Counterfeit tell:** ${c.counterfeitTell}`,
        `- **False-positive caveat:** ${c.falsePositiveCaveat}`,
        "",
      ]),
      "## Top Counterfeit Targets",
      ...manual.topCounterfeitTargets.map((t) => `- ${t}`),
      "",
      `_Non-destructive collector guide — never rip or forcefully bend a card. Full checklist at https://cambridgetcg.com/blog/authentication/${manual.gameSlug}._`,
    ].join("\n");

    const threadPosts: string[] = [
      `1/4 How to authenticate ${manual.gameName} cards WITHOUT damaging them (never rip or bend!):\n\nBaseline: ${manual.cardDimensions} · ${manual.typicalWeight}`,
      ...manual.checks.slice(0, 2).map(
        (c, i) =>
          `${i + 2}/4 Check #${i + 1}: ${c.title} (${c.tool})\n✅ Real: ${shortenStat(c.genuineSignature, 105)}\n❌ Fake: ${shortenStat(c.counterfeitTell, 100)}`,
      ),
      `4/4 Watch out for false positives:\n${shortenStat(manual.eraAndRegionalNotes[0] ?? manual.checks[0].falsePositiveCaveat, 190)}\n\nInteractive checklist: cambridgetcg.com/blog/authentication/${manual.gameSlug}`,
    ];

    const videoScript = [
      `[0:00-0:05 | HOOK — Hold 30x triplet loupe to camera]`,
      `"Stop doing the flashlight or rip test on ${manual.gameName} cards. Here are ${decisive.length} non-destructive checks that actually catch superfakes."`,
      "",
      ...manual.checks.slice(0, 3).flatMap((c, i) => [
        `[0:${String(5 + i * 15).padStart(2, "0")}-0:${String(20 + i * 15).padStart(2, "0")} | MACRO SHOT — ${c.tool}]`,
        `"Check ${i + 1}: ${c.title}. Real cards show: ${shortenStat(c.genuineSignature, 130)} Fakes show: ${shortenStat(c.counterfeitTell, 110)}"`,
        "",
      ]),
      `[0:50-0:60 | CAVEAT + CTA]`,
      `"Remember: ${shortenStat(manual.checks[0].falsePositiveCaveat, 140)} Full interactive fake-check workbench at cambridgetcg.com/blog/authentication/${manual.gameSlug}."`,
    ].join("\n");

    const digest = [
      `**${manual.gameName} Quick Authentication Card (${manual.reviewedOn})**`,
      `• **Dimensions:** ${manual.cardDimensions}`,
      `• **Weight:** ${manual.typicalWeight}`,
      `• **Core:** ${manual.coreLayer}`,
      "",
      "**Decisive Checks:**",
      ...decisive.map((c) => `• **${c.title}** (${c.tool}): ${shortenStat(c.genuineSignature, 110)}`),
      "",
      `Interactive checklist: https://cambridgetcg.com/blog/authentication/${manual.gameSlug}`,
    ].join("\n");

    return {
      mode,
      targetId: manual.gameSlug,
      title: manual.headline,
      summary: manual.summary,
      markdown,
      threadPosts,
      videoScript,
      digest,
      graphic: {
        kicker: `FAKE DETECTION MANUAL · ${manual.gameName.toUpperCase()}`,
        title: `Authenticate ${manual.gameName}`,
        subtitle: `${manual.checks.length} non-destructive optical & physical checks — zero rip tests`,
        badge: `${decisive.length} DECISIVE CHECKS`,
        accentHex: "#5eead4",
        stats: [
          { label: "Dimensions", value: shortenStat(manual.cardDimensions, 28) },
          { label: "Typical Weight", value: shortenStat(manual.typicalWeight, 30) },
          { label: "Cardstock Core", value: shortenStat(manual.coreLayer, 32) },
        ],
        bullets: manual.checks.slice(0, 4).map((c) => `${c.title} (${c.tool}): ${shortenStat(c.counterfeitTell, 78)}`),
        footerNote: `Non-destructive forensic reference · Check regional print caveats before rejecting`,
        sourceUrlPath: `/blog/authentication/${manual.gameSlug}`,
      },
    };
  }

  if (mode === "scam-alert") {
    const scam = SCAM_VECTORS.find((v) => v.id === requestedTargetId) ?? SCAM_VECTORS[0];

    const markdown = [
      "---",
      `title: "TCG Scam Alert: ${scam.title}"`,
      `family: "${scam.familyLabel}"`,
      `severity: "${scam.severity}"`,
      `date: "2026-12-11"`,
      `source: "https://cambridgetcg.com/blog/scams#${scam.id}"`,
      "---",
      "",
      `# TCG Scam Alert: ${scam.title}`,
      "",
      `**Severity:** ${scam.severity.toUpperCase()} · **Affected Games:** ${scam.affectedGames}`,
      "",
      "## How This Scam Works",
      scam.howItWorks,
      "",
      "## Physical & Listing Red Flags",
      ...scam.redFlags.map((f) => `- ${f}`),
      "",
      "## Step-by-Step Verification",
      ...scam.verificationSteps.map((s, i) => `${i + 1}. ${s}`),
      "",
      "## Collector & Seller Defense",
      scam.buyerAndSellerDefense,
    ].join("\n");

    const threadPosts: string[] = [
      `1/4 ⚠️ TCG SCAM BRIEF: ${scam.title}\n\nAffected: ${scam.affectedGames}\n\nHow it works: ${shortenStat(scam.howItWorks, 170)}`,
      `2/4 Red flags to catch immediately:\n${scam.redFlags.slice(0, 2).map((f) => `🚩 ${shortenStat(f, 110)}`).join("\n")}`,
      `3/4 How to verify before you pay:\n${scam.verificationSteps.slice(0, 2).map((s, i) => `${i + 1}. ${shortenStat(s, 110)}`).join("\n")}`,
      `4/4 Protection rule:\n${shortenStat(scam.buyerAndSellerDefense, 210)}\n\nFull 12-vector TCG Scam Encyclopedia: cambridgetcg.com/blog/scams`,
    ];

    const videoScript = [
      `[0:00-0:05 | HOOK — Red alert banner]`,
      `"Do NOT get caught by this ${scam.familyLabel.toLowerCase()} scam: ${scam.title}."`,
      "",
      `[0:05-0:22 | EXPLAIN MECHANIC]`,
      `"${scam.howItWorks}"`,
      "",
      `[0:22-0:42 | SHOW 3 RED FLAGS]`,
      ...scam.redFlags.slice(0, 3).map((f, i) => `- "Red flag ${i + 1}: ${shortenStat(f, 115)}"`),
      "",
      `[0:42-0:60 | HOW TO PROTECT YOURSELF]`,
      `"Before sending money: ${shortenStat(scam.verificationSteps[0], 140)} Full scam guide & slab matrix at cambridgetcg.com/blog/scams."`,
    ].join("\n");

    const digest = [
      `**⚠️ ${scam.familyLabel.toUpperCase()} ALERT: ${scam.title}**`,
      `Affected: ${scam.affectedGames}`,
      "",
      scam.howItWorks,
      "",
      "**Top Red Flags:**",
      ...scam.redFlags.slice(0, 3).map((f) => `• ${f}`),
      "",
      `**Defense:** ${scam.buyerAndSellerDefense}`,
      `Full forensics handbook: https://cambridgetcg.com/blog/scams#${scam.id}`,
    ].join("\n");

    return {
      mode,
      targetId: scam.id,
      title: scam.title,
      summary: scam.howItWorks,
      markdown,
      threadPosts,
      videoScript,
      digest,
      graphic: {
        kicker: `SCAM FORENSICS · ${scam.familyLabel.toUpperCase()}`,
        title: scam.title,
        subtitle: `Affected: ${scam.affectedGames}`,
        badge: `${scam.severity.toUpperCase()} RISK`,
        accentHex: "#ffd166",
        stats: [
          { label: "Scam Family", value: scam.familyLabel },
          { label: "Risk Level", value: scam.severity.toUpperCase() },
          { label: "Verification Checks", value: `${scam.verificationSteps.length} Steps` },
        ],
        bullets: [
          ...scam.redFlags.slice(0, 3).map((f) => `RED FLAG: ${shortenStat(f, 95)}`),
          `VERIFY: ${shortenStat(scam.verificationSteps[0], 95)}`,
        ],
        footerNote: `Cambridge TCG Collector Defense · Verify physically, never trust lookup text alone`,
        sourceUrlPath: `/blog/scams`,
      },
    };
  }

  // mode === "pull-reality"
  const game =
    PULLS_SNAPSHOT.games.find((g) => g.slug === requestedTargetId) ?? PULLS_SNAPSHOT.games[0];
  const primarySection = game.sections[0];
  const rates = primarySection?.rates.slice(0, 5) ?? [];

  const markdown = [
    "---",
    `title: "${game.displayName} Pull-Rate Reality Check"`,
    `snapshot_date: "${PULLS_SNAPSHOT.asOf}"`,
    `source: "https://cambridgetcg.com/pulls/${game.slug}"`,
    "---",
    "",
    `# ${game.displayName} — What Is Actually in the Box?`,
    "",
    `**Publisher Disclosure:** ${game.officialOdds}`,
    "",
    "## Pack & Box Structure",
    `- **Era:** ${primarySection?.era ?? "Current"}`,
    `- **Cards/Pack:** ${primarySection?.packStructure.cardsPerPack ?? "Varies"}`,
    `- **Packs/Box:** ${primarySection?.packStructure.packsPerBox ?? "Varies"}`,
    `- **Boxes/Case:** ${primarySection?.packStructure.boxesPerCase ?? "Varies"}`,
    "",
    "## Audited Rates (Basis & Confidence)",
    "| Tier | Observed / Published Rate | Confidence | Basis |",
    "| --- | --- | --- | --- |",
    ...rates.map((r) => `| ${r.tier} | ${r.rate} | ${r.confidence} | ${r.basis} |`),
    "",
    `_Audited snapshot as of ${PULLS_SNAPSHOT.asOf} via https://cambridgetcg.com/pulls/${game.slug}._`,
  ].join("\n");

  const threadPosts: string[] = [
    `1/3 ${game.displayName} Pull-Rate Reality Check (Snapshot ${PULLS_SNAPSHOT.asOf}):\n\nDoes the publisher tell you the odds?\n${shortenStat(game.officialOdds, 185)}`,
    `2/3 Observed / Published Tiers:\n${rates.slice(0, 3).map((r) => `• ${r.tier}: ${shortenStat(r.rate, 70)} [${r.confidence}]`).join("\n")}`,
    `3/3 Box structure: ${shortenStat(primarySection?.packStructure.packsPerBox ?? "Varies", 90)} · ${shortenStat(primarySection?.packStructure.boxesPerCase ?? "", 80)}\n\nFull dossier + binomial calculator: cambridgetcg.com/pulls/${game.slug}`,
  ];

  const videoScript = [
    `[0:00-0:06 | HOOK]`,
    `"Does ${game.displayName}'s publisher actually tell you pack pull odds? Here's the truth."`,
    "",
    `[0:06-0:25 | DISCLOSURE]`,
    `"${shortenStat(game.officialOdds, 200)}"`,
    "",
    `[0:25-0:48 | RATE LADDER]`,
    ...rates.slice(0, 3).map((r) => `- "${r.tier}: ${shortenStat(r.rate, 90)} (${r.confidence} confidence)."`),
    "",
    `[0:48-0:60 | CTA]`,
    `"Test your exact box count before buying at cambridgetcg.com/pulls/${game.slug}."`,
  ].join("\n");

  const digest = [
    `**${game.displayName} Pull-Rate Snapshot (${PULLS_SNAPSHOT.asOf})**`,
    `${shortenStat(game.officialOdds, 220)}`,
    "",
    ...rates.slice(0, 4).map((r) => `• **${r.tier}:** ${r.rate} _(${r.confidence})_`),
    "",
    `Full room: https://cambridgetcg.com/pulls/${game.slug}`,
  ].join("\n");

  return {
    mode,
    targetId: game.slug,
    title: `${game.displayName} Pull-Rate Reality Check`,
    summary: game.officialOdds,
    markdown,
    threadPosts,
    videoScript,
    digest,
    graphic: {
      kicker: `PULL-RATE REALITY · ${game.displayName.toUpperCase()}`,
      title: `${game.displayName} Box Odds`,
      subtitle: primarySection?.era ?? "Audited booster architecture",
      badge: `SNAPSHOT ${PULLS_SNAPSHOT.asOf}`,
      accentHex: "#bda6ff",
      stats: rates.slice(0, 3).map((r) => ({
        label: r.tier,
        value: shortenStat(r.rate, 34),
        note: `${r.confidence.toUpperCase()} CONFIDENCE`,
      })),
      bullets: [
        `Cards / Pack: ${shortenStat(primarySection?.packStructure.cardsPerPack ?? "Varies", 95)}`,
        `Packs / Box: ${shortenStat(primarySection?.packStructure.packsPerBox ?? "Varies", 95)}`,
        `Disclosure: ${shortenStat(game.officialOdds, 110)}`,
      ],
      footerNote: `Audited ${PULLS_SNAPSHOT.asOf} · Rates drift by set & print wave`,
      sourceUrlPath: `/pulls/${game.slug}`,
    },
  };
}

function shortenStat(value: string, maxLen: number): string {
  const clean = value.replace(/\s+/g, " ").trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1).trimEnd()}…`;
}

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function wrapText(text: string, maxChars: number, maxLines: number): string[] {
  const words = text.replace(/\s+/g, " ").trim().split(" ");
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  if (lines.length === maxLines && words.join(" ").length > lines.join(" ").length + 4) {
    lines[maxLines - 1] = `${lines[maxLines - 1].slice(0, Math.max(8, maxChars - 1)).trimEnd()}…`;
  }
  return lines;
}

/**
 * Render a pure Cambridge-authored vector editorial graphic card in 16:9, 4:5,
 * or 9:16 (Dark or Light theme). Contains zero embedded third-party artwork.
 */
export function renderStudioCardSvg(
  graphic: StudioGraphicSpec,
  aspect: StudioAspect,
  theme: StudioTheme,
): string {
  const { width, height } = STUDIO_ASPECT_DIMS[aspect];
  const isVertical = aspect !== "16x9";
  const pad = aspect === "16x9" ? 56 : 64;

  const palette =
    theme === "dark"
      ? {
          bg: "#080c12",
          panel: "#0f1622",
          panelBorder: "#1f2d42",
          grid: "#152033",
          ink: "#f3f6fb",
          muted: "#a9b7cc",
          faint: "#71829b",
          accent: graphic.accentHex,
        }
      : {
          bg: "#f8fafc",
          panel: "#ffffff",
          panelBorder: "#d6dee9",
          grid: "#e6edf6",
          ink: "#0f172a",
          muted: "#475569",
          faint: "#64748b",
          accent: "#0b63ce",
        };

  const titleLines = wrapText(graphic.title, isVertical ? 26 : 38, 2);
  const subtitleLines = wrapText(graphic.subtitle, isVertical ? 48 : 74, 2);

  const headerY = pad + 26;
  const titleY = headerY + 46;
  const titleSize = isVertical ? 48 : 42;
  const subY = titleY + titleLines.length * (titleSize + 8) + 10;

  const statsTopY = subY + subtitleLines.length * 28 + (isVertical ? 34 : 24);
  const statCount = Math.max(1, graphic.stats.length);
  const contentW = width - pad * 2;
  const statGap = 18;
  const statH = isVertical ? 124 : 110;
  const statCols = isVertical && aspect === "9x16" ? 1 : statCount;
  const statW = (contentW - statGap * (statCols - 1)) / statCols;

  const statBlocks = graphic.stats
    .map((stat, idx) => {
      const col = isVertical && aspect === "9x16" ? 0 : idx;
      const row = isVertical && aspect === "9x16" ? idx : 0;
      const x = pad + col * (statW + statGap);
      const y = statsTopY + row * (statH + 16);
      const valLines = wrapText(stat.value, statCols === 1 ? 42 : 22, 2);
      return `
        <g transform="translate(${x}, ${y})">
          <rect width="${statW}" height="${statH}" rx="12" fill="${palette.panel}" stroke="${palette.panelBorder}" stroke-width="1.5"/>
          <rect width="4" height="${statH - 28}" x="0" y="14" rx="2" fill="${palette.accent}"/>
          <text x="20" y="30" fill="${palette.faint}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="13" font-weight="600" letter-spacing="1.2">${escapeXml(shortenStat(stat.label.toUpperCase(), 32))}</text>
          ${valLines
            .map(
              (line, li) =>
                `<text x="20" y="${62 + li * 25}" fill="${palette.ink}" font-family="system-ui, -apple-system, sans-serif" font-size="21" font-weight="700">${escapeXml(line)}</text>`,
            )
            .join("")}
          ${
            stat.note
              ? `<text x="20" y="${statH - 14}" fill="${palette.accent}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11" font-weight="600" letter-spacing="1">${escapeXml(stat.note)}</text>`
              : ""
          }
        </g>`;
    })
    .join("");

  const statsTotalH =
    isVertical && aspect === "9x16" ? statCount * statH + (statCount - 1) * 16 : statH;
  const bulletsTopY = statsTopY + statsTotalH + (isVertical ? 36 : 24);
  const bulletPanelH = height - bulletsTopY - pad - 54;
  const bulletCharLimit = isVertical ? 54 : 84;
  const bulletStep = isVertical ? 110 : 62;

  const bulletItems = graphic.bullets
    .slice(0, isVertical ? 4 : 3)
    .map((bullet, i) => {
      const lines = wrapText(bullet, bulletCharLimit, 2);
      const y = bulletsTopY + 58 + i * bulletStep;
      return `
        <g>
          <circle cx="${pad + 26}" cy="${y - 6}" r="5" fill="${palette.accent}"/>
          ${lines
            .map(
              (line, li) =>
                `<text x="${pad + 46}" y="${y + li * 25}" fill="${li === 0 ? palette.ink : palette.muted}" font-family="system-ui, -apple-system, sans-serif" font-size="${isVertical ? 20 : 17}" font-weight="${li === 0 ? 600 : 400}">${escapeXml(line)}</text>`,
            )
            .join("")}
        </g>`;
    })
    .join("");

  const footerY = height - pad + 10;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(graphic.title)}">
  <defs>
    <pattern id="ctcg-grid" width="40" height="40" patternUnits="userSpaceOnUse">
      <path d="M 40 0 L 0 0 0 40" fill="none" stroke="${palette.grid}" stroke-width="1"/>
    </pattern>
  </defs>
  <rect width="${width}" height="${height}" fill="${palette.bg}"/>
  <rect width="${width}" height="${height}" fill="url(#ctcg-grid)" opacity="0.65"/>
  <rect x="${pad - 16}" y="${pad - 16}" width="${width - (pad - 16) * 2}" height="${height - (pad - 16) * 2}" rx="18" fill="none" stroke="${palette.panelBorder}" stroke-width="1.2"/>

  <!-- Top kicker & badge -->
  <text x="${pad}" y="${headerY}" fill="${palette.accent}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="14" font-weight="700" letter-spacing="2.2">${escapeXml(graphic.kicker)}</text>
  <g transform="translate(${width - pad - 210}, ${headerY - 22})">
    <rect width="210" height="30" rx="6" fill="${palette.panel}" stroke="${palette.accent}" stroke-width="1.2"/>
    <text x="105" y="20" text-anchor="middle" fill="${palette.accent}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="12" font-weight="700" letter-spacing="1.4">${escapeXml(graphic.badge)}</text>
  </g>

  <!-- Title & Subtitle -->
  ${titleLines
    .map(
      (line, idx) =>
        `<text x="${pad}" y="${titleY + idx * (titleSize + 8)}" fill="${palette.ink}" font-family="system-ui, -apple-system, sans-serif" font-size="${titleSize}" font-weight="700" letter-spacing="-0.8">${escapeXml(line)}</text>`,
    )
    .join("")}
  ${subtitleLines
    .map(
      (line, idx) =>
        `<text x="${pad}" y="${subY + idx * 27}" fill="${palette.muted}" font-family="system-ui, -apple-system, sans-serif" font-size="${isVertical ? 21 : 19}">${escapeXml(line)}</text>`,
    )
    .join("")}

  <!-- Metric cards -->
  ${statBlocks}

  <!-- Forensic & Expert Highlights Panel -->
  <rect x="${pad}" y="${bulletsTopY}" width="${contentW}" height="${Math.max(120, bulletPanelH)}" rx="14" fill="${palette.panel}" stroke="${palette.panelBorder}" stroke-width="1.5"/>
  <text x="${pad + 22}" y="${bulletsTopY + 28}" fill="${palette.faint}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="12" font-weight="700" letter-spacing="1.8">KEY INTELLIGENCE &amp; COLLECTOR CHECKS</text>
  ${bulletItems}

  <!-- Footer provenance bar -->
  <line x1="${pad}" y1="${footerY - 30}" x2="${width - pad}" y2="${footerY - 30}" stroke="${palette.panelBorder}" stroke-width="1"/>
  <text x="${pad}" y="${footerY - 6}" fill="${palette.ink}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="14" font-weight="700" letter-spacing="1.5">CAMBRIDGETCG.COM${escapeXml(graphic.sourceUrlPath.toUpperCase())}</text>
  <text x="${width - pad}" y="${footerY - 6}" text-anchor="end" fill="${palette.faint}" font-family="system-ui, -apple-system, sans-serif" font-size="13">${escapeXml(shortenStat(graphic.footerNote, isVertical ? 52 : 76))}</text>
</svg>`;
}
