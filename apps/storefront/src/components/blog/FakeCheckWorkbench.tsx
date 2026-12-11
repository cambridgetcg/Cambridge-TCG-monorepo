"use client";

import { useMemo, useState } from "react";
import { AUTHENTICATION_MANUALS } from "@/lib/blog/authentication";

type TriageMode = "raw-card" | "graded-slab" | "sealed-product";
type CheckVerdict = "unchecked" | "pass" | "flag";

interface TriageItem {
  id: string;
  title: string;
  tool: string;
  severity: "decisive" | "strong" | "supporting";
  prompt: string;
  flagDetail: string;
  caveat: string;
}

const SLAB_CHECKS: readonly TriageItem[] = [
  {
    id: "slab-manual-domain",
    title: "Manual Canonical Cert Lookup (No Untrusted QR Tap)",
    tool: "Official cert / scan database",
    severity: "decisive",
    prompt: "Typed the cert number directly into psacard.com / cgccards.com / beckett.com / my.taggrading.com — cert is active and matches card name + grade.",
    flagDetail: "Cert does not exist, shows a 'Deactivated / Compromised' warning, mismatches the card, or QR redirects to a non-official domain.",
    caveat: "A clean text lookup alone NEVER proves authenticity because scammers clone real cert numbers.",
  },
  {
    id: "slab-scan-match",
    title: "Pixel-for-Pixel Cert Scan Landmark Comparison",
    tool: "Official cert / scan database",
    severity: "decisive",
    prompt: "Matched at least 3 physical landmarks (centering ratio, corner speck, holo swirl/star coordinates) against the archived grader Cert Scan.",
    flagDetail: "Centering, whitening spots, or holo swirl coordinates differ from the official archived photograph (cloned cert or cracked-and-swapped slab).",
    caveat: "Very old PSA certs (low 20M/40M era) may lack archived scans — rely more heavily on physical UV, hologram, seam, and raw-card texture checks.",
  },
  {
    id: "slab-uv-hologram",
    title: "365nm UV Fugitive Ink & Lighthouse / Metallic Label Security",
    tool: "365nm UV torch",
    severity: "decisive",
    prompt: "PSA: hidden UV logos illuminate on red strip + reverse, Lighthouse hologram alternates light/dark on tilt, 10x loupe shows micro-printed border. BGS: true metallic foil + inner Mylar sleeve.",
    flagDetail: "Zero UV response on modern PSA Lighthouse slab, dead grey hologram, wrong 'G'/'2' font geometry, solid red line without micro-print, or missing BGS inner sleeve.",
    caveat: "Pre-2017 vintage PSA flip labels predate modern Lighthouse security — verify generation era against PSA's flip timeline.",
  },
  {
    id: "slab-ultrasonic-seam",
    title: "Perimeter Ultrasonic Weld Seam Inspection",
    tool: "Naked eye & raking light",
    severity: "decisive",
    prompt: "Shone a bright LED diagonally along all four acrylic edges — continuous clear factory ultrasonic weld with zero chalky frosting, glue residue, or corner pry notches.",
    flagDetail: "Cloudy white crazing/frosting along seams, liquid glue overflow, uneven lip step between halves, or loose card rattle.",
    caveat: "Minor superficial external case scuffs happen from storage; look INSIDE the seam bond line for frosty whitening.",
  },
  {
    id: "slab-card-through-case",
    title: "Card Texture & Typography Through the Acrylic",
    tool: "10x-30x jeweler's loupe",
    severity: "strong",
    prompt: "Inspected the encapsulated card itself at an angle — genuine contour-matched foil etching and sharp black-plate ink visible cleanly inside.",
    flagDetail: "Card inside appears flat-glossy, shows vertical rainbow glare, or displays blurry dot-matrix black text.",
    caveat: "Thick acrylic slightly softens contrast — tilt to eliminate overhead glare before judging.",
  },
];

const SEALED_CHECKS: readonly TriageItem[] = [
  {
    id: "sealed-format-exists",
    title: "Official Product Format Sanity Check",
    tool: "Naked eye & raking light",
    severity: "decisive",
    prompt: "Confirmed this exact product format was officially manufactured (e.g., Pokémon 151 / Paldean Fates / Prismatic Evolutions NEVER had 36-pack EN booster boxes).",
    flagDetail: "Listing advertises a box count, language edition, or shrink-wrap configuration that the publisher never produced.",
    caveat: "Check regional differences: Japanese regular boxes are 30 packs, High-Class are 10 packs, One Piece cases are 12 boxes, MTG 2025+ Play boxes are 30 packs.",
  },
  {
    id: "sealed-wrap-seams",
    title: "Shrink-Wrap Film, Seam Line & Logo Quality",
    tool: "Naked eye & raking light",
    severity: "decisive",
    prompt: "Soft tight factory polyolefin wrap, clean straight factory heat seam, crisp correct-size logos (with `®` on Pokémon Poké Balls), and clean untouched bottom cardboard glue flaps.",
    flagDetail: "Thick puckered melted seams, baggy loose plastic, brittle crunchy PVC film, wrong logo proportions, or shiny hot-glue beads under bottom tabs.",
    caveat: "Early Lorcana First Chapter boxes shipped with no exterior plastic wrap (perforated glued flaps only); inspect cardboard glue seams closely instead.",
  },
  {
    id: "sealed-crimp-pack",
    title: "Booster Pack Crimp Geometry & Glue Inspection",
    tool: "Naked eye & raking light",
    severity: "strong",
    prompt: "Uniform factory crimp ridges matching era orientation, zero glue traces inside the flap lip, no tiny pinholes or heat blisters.",
    flagDetail: "Misaligned double crimps, glossy adhesive inside the foil seam, melted wrinkle marks, or wrong crimp direction.",
    caveat: "Slight ink smudging on crimps can happen on authentic factory runs; check adhesive and seal tension.",
  },
  {
    id: "sealed-dead-box-risk",
    title: "Dead-Pack / Dead-Case Provenance Check",
    tool: "0.01g digital scale",
    severity: "strong",
    prompt: "Sealed box sourced from a reputable store/sealed case — NOT loose JP Pokémon packs, NOT loose unverified WOTC packs, and NOT discounted leftover loose One Piece boxes from a case breaker.",
    flagDetail: "Loose Japanese booster packs, 'unweighed' loose vintage packs with no box-break provenance, or suspiciously cheap loose boxes from heavy case rippers.",
    caveat: "Factory seals cannot protect you from non-invasive weighing, CT scanning, or post-hit case dumping.",
  },
];

interface Props {
  initialMode?: TriageMode;
  initialGameSlug?: string;
}

export function FakeCheckWorkbench({
  initialMode = "raw-card",
  initialGameSlug = "pokemon",
}: Props) {
  const [mode, setMode] = useState<TriageMode>(initialMode);
  const [gameSlug, setGameSlug] = useState<string>(initialGameSlug);
  const [verdicts, setVerdicts] = useState<Record<string, CheckVerdict>>({});
  const [copied, setCopied] = useState(false);

  const items: readonly TriageItem[] = useMemo(() => {
    if (mode === "graded-slab") return SLAB_CHECKS;
    if (mode === "sealed-product") return SEALED_CHECKS;
    const manual =
      AUTHENTICATION_MANUALS.find((m) => m.gameSlug === gameSlug) ?? AUTHENTICATION_MANUALS[0];
    return manual.checks.map((c) => ({
      id: c.id,
      title: c.title,
      tool: c.tool,
      severity: c.severity,
      prompt: `${c.howToInspect} Genuine: ${c.genuineSignature}`,
      flagDetail: c.counterfeitTell,
      caveat: c.falsePositiveCaveat,
    }));
  }, [mode, gameSlug]);

  const stats = useMemo(() => {
    let passed = 0;
    let flagged = 0;
    let decisiveFlagged = 0;
    for (const item of items) {
      const v = verdicts[item.id] ?? "unchecked";
      if (v === "pass") passed += 1;
      if (v === "flag") {
        flagged += 1;
        if (item.severity === "decisive") decisiveFlagged += 1;
      }
    }
    return {
      total: items.length,
      passed,
      flagged,
      decisiveFlagged,
      unchecked: items.length - passed - flagged,
    };
  }, [items, verdicts]);

  const setItemVerdict = (id: string, next: CheckVerdict) => {
    setVerdicts((prev) => ({ ...prev, [id]: next }));
  };

  const resetCurrent = () => {
    setVerdicts((prev) => {
      const copy = { ...prev };
      for (const item of items) delete copy[item.id];
      return copy;
    });
  };

  const copySummary = async () => {
    const label =
      mode === "raw-card"
        ? `Raw Card (${AUTHENTICATION_MANUALS.find((m) => m.gameSlug === gameSlug)?.gameName ?? gameSlug})`
        : mode === "graded-slab"
          ? "Graded Slab"
          : "Sealed Booster Box / Pack";
    const lines = [
      `Cambridge TCG Non-Destructive Inspection Log — ${label}`,
      `Result: ${stats.passed}/${stats.total} passed · ${stats.flagged} red flag(s) · ${stats.unchecked} unchecked`,
      "",
      ...items.map((item) => {
        const v = verdicts[item.id] ?? "unchecked";
        const icon = v === "pass" ? "[PASS]" : v === "flag" ? "[RED FLAG]" : "[UNCHECKED]";
        return `${icon} ${item.title} (${item.tool})`;
      }),
      "",
      "Honesty boundary: Browser-local manual checklist only — passing surface checks never substitutes for side-by-side comparison with a known authentic copy or formal authentication on high-value items.",
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Clipboard unavailable in restricted context
    }
  };

  return (
    <section
      id="triage-workbench"
      aria-labelledby="triage-heading"
      className="rounded-xl border border-border-strong bg-surface p-5 sm:p-7 space-y-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-accent">
            INTERACTIVE BROWSER-LOCAL WORKBENCH · ZERO UPLOAD
          </p>
          <h2 id="triage-heading" className="brand-editorial mt-1 text-2xl text-ink">
            Non-Destructive Fake &amp; Scam Triage Checklist
          </h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-ink-muted">
            Walk through each forensic test in hand. Entries stay in your browser memory — nothing
            is uploaded, and no automated authenticity verdict is claimed.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={copySummary}
            className="min-h-11 rounded-lg border border-accent bg-accent-wash px-3.5 py-2 font-mono text-xs font-semibold text-accent hover:text-accent-strong"
          >
            {copied ? "Inspection log copied ✓" : "Copy inspection log"}
          </button>
          <button
            type="button"
            onClick={resetCurrent}
            className="min-h-11 rounded-lg border border-border-subtle bg-page px-3.5 py-2 font-mono text-xs text-ink-muted hover:text-ink"
          >
            Reset
          </button>
        </div>
      </div>

      {/* Mode + Game selectors */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Inspection subject">
          {(
            [
              ["raw-card", "Raw Card"],
              ["graded-slab", "Graded Slab"],
              ["sealed-product", "Sealed Box / Pack"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setMode(id)}
              className={`min-h-11 rounded-lg border px-4 py-2 text-sm font-semibold transition ${
                mode === id
                  ? "border-accent bg-highlight text-ink-on-highlight"
                  : "border-border-subtle bg-page text-ink-muted hover:border-border-strong hover:text-ink"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {mode === "raw-card" && (
          <div className="flex items-center gap-2">
            <label htmlFor="triage-game" className="font-mono text-xs uppercase text-ink-faint">
              Game:
            </label>
            <select
              id="triage-game"
              value={gameSlug}
              onChange={(e) => setGameSlug(e.target.value)}
              className="min-h-11 rounded-lg border border-border-strong bg-page px-3 py-2 text-base text-ink focus:border-accent focus:outline-none"
            >
              {AUTHENTICATION_MANUALS.map((m) => (
                <option key={m.gameSlug} value={m.gameSlug}>
                  {m.gameName}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Live summary strip */}
      <div className="grid gap-3 rounded-lg border border-border-subtle bg-page p-4 sm:grid-cols-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-wider text-ink-faint">Passed</p>
          <p className="tech-tabular mt-1 text-2xl font-bold text-ok">
            {stats.passed} / {stats.total}
          </p>
        </div>
        <div>
          <p className="font-mono text-[10px] uppercase tracking-wider text-ink-faint">Red Flags</p>
          <p className="tech-tabular mt-1 text-2xl font-bold text-warning">{stats.flagged}</p>
        </div>
        <div>
          <p className="font-mono text-[10px] uppercase tracking-wider text-ink-faint">Unchecked</p>
          <p className="tech-tabular mt-1 text-2xl font-bold text-ink-muted">{stats.unchecked}</p>
        </div>
        <div className="flex items-center">
          <p className="text-xs leading-5 text-ink-muted">
            {stats.decisiveFlagged > 0 ? (
              <strong className="text-warning">
                Stop — {stats.decisiveFlagged} decisive red flag(s) triggered. Do not buy without
                independent verification.
              </strong>
            ) : stats.flagged > 0 ? (
              <strong className="text-warning">
                Caution — supporting red flag(s) noted. Cross-check regional caveats and decisive
                tests.
              </strong>
            ) : stats.passed === stats.total && stats.total > 0 ? (
              <strong className="text-ok">
                No surface red flags tripped across all {stats.total} checks. High-value items still
                warrant a known-real side-by-side comparison.
              </strong>
            ) : (
              "Mark each physical test Pass or Red Flag as you inspect."
            )}
          </p>
        </div>
      </div>

      {/* Checklist cards */}
      <ol className="space-y-3">
        {items.map((item, idx) => {
          const verdict = verdicts[item.id] ?? "unchecked";
          return (
            <li
              key={item.id}
              className={`rounded-lg border p-4 transition ${
                verdict === "flag"
                  ? "border-warning bg-surface-subtle"
                  : verdict === "pass"
                    ? "border-ok/60 bg-page"
                    : "border-border-subtle bg-page"
              }`}
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-wider">
                    <span className="text-ink-faint">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className="rounded border border-border-subtle bg-surface px-2 py-0.5 text-accent">
                      {item.tool}
                    </span>
                    <span
                      className={
                        item.severity === "decisive" ? "text-warning font-bold" : "text-ink-faint"
                      }
                    >
                      {item.severity}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-ink">{item.title}</h3>
                  <p className="text-sm leading-6 text-ink-muted">{item.prompt}</p>
                  <p className="text-xs leading-5 text-warning">
                    <strong>Red flag tell:</strong> {item.flagDetail}
                  </p>
                  <p className="text-xs leading-5 text-ink-faint">
                    <strong>Caveat:</strong> {item.caveat}
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap gap-2 sm:flex-col">
                  <button
                    type="button"
                    onClick={() => setItemVerdict(item.id, verdict === "pass" ? "unchecked" : "pass")}
                    className={`min-h-11 min-w-24 rounded-lg border px-3 py-1.5 font-mono text-xs font-semibold transition ${
                      verdict === "pass"
                        ? "border-ok bg-ok/20 text-ok"
                        : "border-border-subtle bg-surface text-ink-muted hover:border-ok hover:text-ok"
                    }`}
                  >
                    {verdict === "pass" ? "Passed ✓" : "Mark Pass"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setItemVerdict(item.id, verdict === "flag" ? "unchecked" : "flag")}
                    className={`min-h-11 min-w-24 rounded-lg border px-3 py-1.5 font-mono text-xs font-semibold transition ${
                      verdict === "flag"
                        ? "border-warning bg-warning/20 text-warning"
                        : "border-border-subtle bg-surface text-ink-muted hover:border-warning hover:text-warning"
                    }`}
                  >
                    {verdict === "flag" ? "Flagged !" : "Red Flag"}
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
