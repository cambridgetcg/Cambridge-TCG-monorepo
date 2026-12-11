"use client";

import { useMemo, useState } from "react";
import {
  PULL_ODDS_AS_OF,
  PULL_ODDS_PRESETS,
  calculatePullOdds,
  presetsForGame,
  type PullOddsPreset,
} from "@/lib/calculators/pull-odds";
import type { UiLang } from "@/lib/lang-mode";
import type { ResultCardSpec } from "@/lib/calculators/result-card-svg";
import { ResultCardExportBar } from "./ResultCardExportBar";

interface PullOddsCalculatorProps {
  /** Pre-filter and pre-select a specific game (used on /pulls/[game]). */
  initialGameSlug?: string;
  /** Compact heading style when embedded inside /pulls or /pulls/[game]. */
  embedded?: boolean;
  uiLang?: UiLang;
}

const CONFIDENCE_STYLE: Record<PullOddsPreset["confidence"], string> = {
  high: "border-ok/40 bg-ok/10 text-ok",
  medium: "border-warning/40 bg-warning/10 text-warning",
  low: "border-border-strong bg-surface-subtle text-ink-muted",
};

const PUBLISHES_TEXT: Record<PullOddsPreset["publishesOdds"], string> = {
  yes: "Publisher discloses official odds",
  partial: "Publisher discloses partial odds",
  no: "Publisher discloses no odds (community estimate)",
};

function fmtPct(prob: number): string {
  const pct = prob * 100;
  if (pct >= 99.95 && prob < 1) return ">99.9%";
  if (pct > 0 && pct < 0.1) return `${pct.toFixed(2)}%`;
  return `${pct.toFixed(1)}%`;
}

function fmtBand(low: number, high: number, isRange: boolean, fmt: (n: number) => string): string {
  return isRange ? `${fmt(low)} – ${fmt(high)}` : fmt(low);
}

function fmtNum(n: number): string {
  return Number.isFinite(n) ? Math.round(n).toLocaleString("en-GB") : "—";
}

function fmtBoxes(b: number): string {
  if (!Number.isFinite(b)) return "—";
  return b < 10 ? b.toFixed(1) : Math.round(b).toLocaleString("en-GB");
}

const UNIQUE_GAMES = Array.from(
  new Map(PULL_ODDS_PRESETS.map((p) => [p.gameSlug, p.gameName])).entries(),
).map(([slug, name]) => ({ slug, name }));

export function PullOddsCalculator({
  initialGameSlug,
  embedded = false,
  uiLang = "en",
}: PullOddsCalculatorProps) {
  const initialPresets = initialGameSlug ? presetsForGame(initialGameSlug) : [];
  const defaultPreset = initialPresets[0] ?? PULL_ODDS_PRESETS[0];

  const [gameSlug, setGameSlug] = useState<string>(defaultPreset.gameSlug);
  const [presetId, setPresetId] = useState<string>(defaultPreset.id);
  const [customMode, setCustomMode] = useState<boolean>(false);
  const [customOneInLow, setCustomOneInLow] = useState<number>(80);
  const [customOneInHigh, setCustomOneInHigh] = useState<number>(100);
  const [customPacksPerBox, setCustomPacksPerBox] = useState<number>(24);

  const [packsOpened, setPacksOpened] = useState<number>(defaultPreset.packsPerBox);
  const [targetHits, setTargetHits] = useState<number>(1);
  const [specificPoolSize, setSpecificPoolSize] = useState<number>(defaultPreset.defaultPoolSize);
  const [pricePerPackRaw, setPricePerPackRaw] = useState<string>("");

  const gamePresets = useMemo(() => presetsForGame(gameSlug), [gameSlug]);
  const activePreset = useMemo(
    () => gamePresets.find((p) => p.id === presetId) ?? gamePresets[0] ?? PULL_ODDS_PRESETS[0],
    [gamePresets, presetId],
  );

  const handleSelectGame = (nextSlug: string) => {
    setGameSlug(nextSlug);
    setCustomMode(false);
    const list = presetsForGame(nextSlug);
    if (list[0]) {
      setPresetId(list[0].id);
      setPacksOpened(list[0].packsPerBox);
      setSpecificPoolSize(list[0].defaultPoolSize);
    }
  };

  const handleSelectPreset = (nextId: string) => {
    setCustomMode(false);
    setPresetId(nextId);
    const found = PULL_ODDS_PRESETS.find((p) => p.id === nextId);
    if (found) {
      setPacksOpened(found.packsPerBox);
      setSpecificPoolSize(found.defaultPoolSize);
    }
  };

  const packsPerBox = customMode ? Math.max(1, customPacksPerBox) : activePreset.packsPerBox;
  const boxesPerCase = customMode ? 12 : activePreset.boxesPerCase;
  const oneInLow = customMode ? Math.max(1, customOneInLow) : activePreset.oneInPacksLow;
  const oneInHigh = customMode
    ? Math.max(oneInLow, customOneInHigh)
    : activePreset.oneInPacksHigh;

  const parsedPrice = pricePerPackRaw.trim() === "" ? null : Number(pricePerPackRaw);
  const pricePerPack =
    parsedPrice !== null && Number.isFinite(parsedPrice) && parsedPrice > 0 ? parsedPrice : null;

  const result = useMemo(
    () =>
      calculatePullOdds({
        oneInPacksLow: oneInLow,
        oneInPacksHigh: oneInHigh,
        packsOpened,
        packsPerBox,
        targetHits,
        specificPoolSize,
        pricePerPack,
      }),
    [oneInLow, oneInHigh, packsOpened, packsPerBox, targetHits, specificPoolSize, pricePerPack],
  );

  const hitChanceText = fmtBand(
    result.conservative.chanceAtLeastTarget,
    result.optimistic.chanceAtLeastTarget,
    result.isRange,
    fmtPct,
  );
  const packs50Text = fmtBand(
    result.optimistic.packsFor50,
    result.conservative.packsFor50,
    result.isRange,
    fmtNum,
  );
  const boxes50Text = fmtBand(
    result.optimistic.boxesFor50,
    result.conservative.boxesFor50,
    result.isRange,
    fmtBoxes,
  );
  const packs90Text = fmtBand(
    result.optimistic.packsFor90,
    result.conservative.packsFor90,
    result.isRange,
    fmtNum,
  );
  const boxes90Text = fmtBand(
    result.optimistic.boxesFor90,
    result.conservative.boxesFor90,
    result.isRange,
    fmtBoxes,
  );
  const missChanceText = fmtBand(
    result.optimistic.chanceZero,
    result.conservative.chanceZero,
    result.isRange,
    fmtPct,
  );

  const activeTitle = customMode
    ? `Custom 1-in-${oneInLow}${oneInHigh > oneInLow ? `–${oneInHigh}` : ""} Chase Odds`
    : `${activePreset.gameName} · ${activePreset.tierLabel}`;

  const resultCardSpec: ResultCardSpec = useMemo(
    () => ({
      filenameStem: `cambridgetcg-pull-odds-${customMode ? "custom" : activePreset.id}`,
      kicker: `Pull Odds Calculator · ${customMode ? "Custom Rate" : activePreset.gameName}`,
      title: `${activeTitle} (${packsOpened} packs)`,
      subtitle:
        specificPoolSize > 1
          ? `Targeting 1 specific card out of ${specificPoolSize} in tier · ≥${targetHits} hit${targetHits > 1 ? "s" : ""}`
          : `Binomial probability for ≥${targetHits} hit${targetHits > 1 ? "s" : ""} across ${packsOpened} packs (${(packsOpened / packsPerBox).toFixed(1)} boxes)`,
      accentHex: "#5cd1ff",
      kpis: [
        {
          label: `Chance of ≥${targetHits} hit${targetHits > 1 ? "s" : ""}`,
          value: hitChanceText,
          sublabel: `In ${packsOpened} packs`,
          accent: true,
        },
        {
          label: "50% odds mark",
          value: `${boxes50Text} boxes`,
          sublabel: `${packs50Text} packs`,
        },
        {
          label: "90% odds mark",
          value: `${boxes90Text} boxes`,
          sublabel: `${packs90Text} packs`,
        },
        {
          label: "Zero-hit risk",
          value: missChanceText,
          sublabel: `Expected: ${result.conservative.expectedHits.toFixed(2)}${result.isRange ? `–${result.optimistic.expectedHits.toFixed(2)}` : ""} hits`,
        },
      ],
      rows: result.milestones.map((m) => ({
        label: `${m.label} (${m.packs.toLocaleString("en-GB")} packs)`,
        value: result.isRange
          ? `${m.conservativePct.toFixed(1)}% – ${m.optimisticPct.toFixed(1)}%`
          : `${m.conservativePct.toFixed(1)}%`,
        barPct: m.optimisticPct,
      })),
      basisLine: customMode
        ? `User-entered rate · Binomial independent-pack model · Verify live set ratios`
        : `Snapshot ${PULL_ODDS_AS_OF} · ${activePreset.confidence.toUpperCase()} confidence · ${PUBLISHES_TEXT[activePreset.publishesOdds]}`,
      routePath: "/tools/pull-odds",
    }),
    [
      activePreset,
      activeTitle,
      boxes50Text,
      boxes90Text,
      customMode,
      hitChanceText,
      missChanceText,
      packs50Text,
      packs90Text,
      packsOpened,
      packsPerBox,
      result,
      specificPoolSize,
      targetHits,
    ],
  );

  const copySummaryText = [
    `${activeTitle} — Cambridge TCG Pull Odds`,
    `Opened: ${packsOpened} packs (${(packsOpened / packsPerBox).toFixed(1)} boxes) | Target: ≥${targetHits} hit${targetHits > 1 ? "s" : ""}${specificPoolSize > 1 ? ` (specific 1 of ${specificPoolSize})` : ""}`,
    `Hit probability: ${hitChanceText} | Zero-hit risk: ${missChanceText}`,
    `50% odds: ${packs50Text} packs (${boxes50Text} boxes) | 90% odds: ${packs90Text} packs (${boxes90Text} boxes)`,
    `Basis: ${customMode ? "Custom user rate" : `${activePreset.rateSummary} (${activePreset.confidence} confidence, snapshot ${PULL_ODDS_AS_OF})`}`,
    `Calculator: https://cambridgetcg.com/tools/pull-odds`,
  ].join("\n");

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-border-strong bg-surface p-5 sm:p-6 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border-subtle pb-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-accent">
              Interactive binomial odds engine
            </p>
            {embedded ? (
              <h2 className="mt-1 font-display text-xl sm:text-2xl font-semibold text-ink">
                Calculate chase-card pull probability
              </h2>
            ) : (
              <h2 className="mt-1 font-display text-xl font-semibold text-ink">
                Select game, tier &amp; pack volume
              </h2>
            )}
          </div>
          <button
            type="button"
            onClick={() => setCustomMode((v) => !v)}
            className={`rounded-lg border px-3 py-1.5 font-mono text-xs transition-colors ${
              customMode
                ? "border-accent bg-accent-wash text-accent font-semibold"
                : "border-border-subtle bg-surface-subtle text-ink-muted hover:text-ink"
            }`}
          >
            {customMode ? "Using custom rate ✓" : "Enter custom 1-in-X rate"}
          </button>
        </div>

        {/* Game & preset selection */}
        {!customMode ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="pull-game-select"
                className="block font-mono text-[11px] uppercase tracking-wider text-ink-faint mb-1.5"
              >
                Game (13 audited games)
              </label>
              <select
                id="pull-game-select"
                value={gameSlug}
                onChange={(e) => handleSelectGame(e.target.value)}
                className="w-full rounded-lg border border-border-subtle bg-page px-3 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
              >
                {UNIQUE_GAMES.map((g) => (
                  <option key={g.slug} value={g.slug}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="pull-tier-select"
                className="block font-mono text-[11px] uppercase tracking-wider text-ink-faint mb-1.5"
              >
                Rarity tier
              </label>
              <select
                id="pull-tier-select"
                value={activePreset.id}
                onChange={(e) => handleSelectPreset(e.target.value)}
                className="w-full rounded-lg border border-border-subtle bg-page px-3 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
              >
                {gamePresets.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.tierLabel} — {p.rateSummary}
                  </option>
                ))}
              </select>
            </div>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="custom-one-in-low"
                className="block font-mono text-[11px] uppercase tracking-wider text-ink-faint mb-1.5"
              >
                Optimistic 1-in-N packs
              </label>
              <input
                id="custom-one-in-low"
                type="number"
                min={1}
                max={100000}
                value={customOneInLow}
                onChange={(e) => {
                  const v = Math.max(1, Number(e.target.value) || 1);
                  setCustomOneInLow(v);
                  if (customOneInHigh < v) setCustomOneInHigh(v);
                }}
                className="w-full rounded-lg border border-border-subtle bg-page px-3 py-2 font-mono text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="custom-one-in-high"
                className="block font-mono text-[11px] uppercase tracking-wider text-ink-faint mb-1.5"
              >
                Conservative 1-in-N packs
              </label>
              <input
                id="custom-one-in-high"
                type="number"
                min={1}
                max={100000}
                value={customOneInHigh}
                onChange={(e) => setCustomOneInHigh(Math.max(customOneInLow, Number(e.target.value) || customOneInLow))}
                className="w-full rounded-lg border border-border-subtle bg-page px-3 py-2 font-mono text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="custom-packs-per-box"
                className="block font-mono text-[11px] uppercase tracking-wider text-ink-faint mb-1.5"
              >
                Packs per booster box
              </label>
              <input
                id="custom-packs-per-box"
                type="number"
                min={1}
                max={200}
                value={customPacksPerBox}
                onChange={(e) => setCustomPacksPerBox(Math.max(1, Number(e.target.value) || 24))}
                className="w-full rounded-lg border border-border-subtle bg-page px-3 py-2 font-mono text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
              />
            </div>
          </div>
        )}

        {/* Quick volume presets + fine controls */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2 lg:col-span-1">
            <label
              htmlFor="packs-opened"
              className="block font-mono text-[11px] uppercase tracking-wider text-ink-faint mb-1.5"
            >
              Packs opened
            </label>
            <input
              id="packs-opened"
              type="number"
              min={1}
              max={50000}
              value={packsOpened}
              onChange={(e) => setPacksOpened(Math.max(1, Number(e.target.value) || 1))}
              className="w-full rounded-lg border border-border-subtle bg-page px-3 py-2 font-mono text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {[
                { label: "6 pk", n: 6 },
                { label: "1 box", n: packsPerBox },
                { label: "2 boxes", n: packsPerBox * 2 },
                ...(boxesPerCase ? [{ label: "1 case", n: packsPerBox * boxesPerCase }] : []),
              ].map((q) => (
                <button
                  key={q.label}
                  type="button"
                  onClick={() => setPacksOpened(q.n)}
                  className={`rounded border px-2 py-0.5 font-mono text-[11px] transition-colors ${
                    packsOpened === q.n
                      ? "border-accent bg-accent-wash text-accent font-semibold"
                      : "border-border-subtle bg-surface-subtle text-ink-muted hover:text-ink"
                  }`}
                >
                  {q.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="specific-pool-size"
              className="block font-mono text-[11px] uppercase tracking-wider text-ink-faint mb-1.5"
            >
              Distinct cards in tier
            </label>
            <input
              id="specific-pool-size"
              type="number"
              min={1}
              max={500}
              value={specificPoolSize}
              onChange={(e) => setSpecificPoolSize(Math.max(1, Number(e.target.value) || 1))}
              className="w-full rounded-lg border border-border-subtle bg-page px-3 py-2 font-mono text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
            />
            <p className="mt-1 text-[11px] text-ink-faint">
              1 = any hit in tier · e.g. 3 for one specific Manga Rare
            </p>
          </div>

          <div>
            <label
              htmlFor="target-hits"
              className="block font-mono text-[11px] uppercase tracking-wider text-ink-faint mb-1.5"
            >
              Minimum hits wanted
            </label>
            <input
              id="target-hits"
              type="number"
              min={1}
              max={100}
              value={targetHits}
              onChange={(e) => setTargetHits(Math.max(1, Number(e.target.value) || 1))}
              className="w-full rounded-lg border border-border-subtle bg-page px-3 py-2 font-mono text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
            />
            <p className="mt-1 text-[11px] text-ink-faint">
              Computes exact P(X ≥ {targetHits})
            </p>
          </div>

          <div>
            <label
              htmlFor="pack-price-optional"
              className="block font-mono text-[11px] uppercase tracking-wider text-ink-faint mb-1.5"
            >
              Your price / pack (optional)
            </label>
            <input
              id="pack-price-optional"
              type="number"
              min={0}
              step="0.25"
              placeholder="e.g. 4.50"
              value={pricePerPackRaw}
              onChange={(e) => setPricePerPackRaw(e.target.value)}
              className="w-full rounded-lg border border-border-subtle bg-page px-3 py-2 font-mono text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
            />
            <p className="mt-1 text-[11px] text-ink-faint">
              Compare spend vs buying the single directly
            </p>
          </div>
        </div>

        {/* KPI Readouts */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-accent/50 bg-accent-wash/40 p-4">
            <p className="font-mono text-[10px] uppercase tracking-wider text-accent">
              Chance of ≥{targetHits} hit{targetHits > 1 ? "s" : ""}
            </p>
            <p className="mt-1 font-mono text-2xl sm:text-3xl font-bold text-ink tabular-nums">
              {hitChanceText}
            </p>
            <p className="mt-1 font-mono text-xs text-ink-muted tabular-nums">
              {packsOpened.toLocaleString("en-GB")} packs ({(packsOpened / packsPerBox).toFixed(1)} boxes)
            </p>
          </div>

          <div className="rounded-lg border border-border-subtle bg-page p-4">
            <p className="font-mono text-[10px] uppercase tracking-wider text-ink-faint">
              50% odds mark (≥1 hit)
            </p>
            <p className="mt-1 font-mono text-xl sm:text-2xl font-bold text-ink tabular-nums">
              {boxes50Text} boxes
            </p>
            <p className="mt-1 font-mono text-xs text-ink-muted tabular-nums">
              {packs50Text} packs
              {result.conservative.spendFor50 !== null && (
                <>
                  {" · "}
                  {fmtBand(
                    result.optimistic.spendFor50!,
                    result.conservative.spendFor50,
                    result.isRange,
                    (v) => v.toFixed(0),
                  )}
                </>
              )}
            </p>
          </div>

          <div className="rounded-lg border border-border-subtle bg-page p-4">
            <p className="font-mono text-[10px] uppercase tracking-wider text-ink-faint">
              90% odds mark (≥1 hit)
            </p>
            <p className="mt-1 font-mono text-xl sm:text-2xl font-bold text-ink tabular-nums">
              {boxes90Text} boxes
            </p>
            <p className="mt-1 font-mono text-xs text-ink-muted tabular-nums">
              {packs90Text} packs
              {result.conservative.spendFor90 !== null && (
                <>
                  {" · "}
                  {fmtBand(
                    result.optimistic.spendFor90!,
                    result.conservative.spendFor90,
                    result.isRange,
                    (v) => v.toFixed(0),
                  )}
                </>
              )}
            </p>
          </div>

          <div className="rounded-lg border border-border-subtle bg-page p-4">
            <p className="font-mono text-[10px] uppercase tracking-wider text-ink-faint">
              Walk away with zero hits
            </p>
            <p className="mt-1 font-mono text-xl sm:text-2xl font-bold text-ink tabular-nums">
              {missChanceText}
            </p>
            <p className="mt-1 font-mono text-xs text-ink-muted tabular-nums">
              Expected:{" "}
              {result.isRange
                ? `${result.conservative.expectedHits.toFixed(2)}–${result.optimistic.expectedHits.toFixed(2)}`
                : result.conservative.expectedHits.toFixed(2)}{" "}
              hits
            </p>
          </div>
        </div>

        {/* Milestone curve */}
        <div className="rounded-lg border border-border-subtle bg-page p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-mono text-xs uppercase tracking-wider text-ink-faint">
              Hit probability by volume ({packsPerBox} packs / box)
            </h3>
            {result.isRange && (
              <span className="font-mono text-[11px] text-ink-faint">
                Showing conservative – optimistic band
              </span>
            )}
          </div>
          <div className="space-y-2.5">
            {result.milestones.map((m) => (
              <div key={m.packs} className="grid grid-cols-[110px_1fr_115px] items-center gap-3 text-xs">
                <span className="font-mono text-ink-muted truncate">{m.label}</span>
                <div className="relative h-2.5 overflow-hidden rounded-full bg-surface-subtle">
                  {result.isRange && (
                    <div
                      className="absolute inset-y-0 left-0 rounded-full bg-accent/35"
                      style={{ width: `${Math.max(1.5, Math.min(100, m.optimisticPct))}%` }}
                    />
                  )}
                  <div
                    className="absolute inset-y-0 left-0 rounded-full bg-accent"
                    style={{ width: `${Math.max(1.5, Math.min(100, m.conservativePct))}%` }}
                  />
                </div>
                <span className="text-right font-mono font-semibold text-ink tabular-nums">
                  {result.isRange
                    ? `${m.conservativePct.toFixed(1)}–${m.optimisticPct.toFixed(1)}%`
                    : `${m.conservativePct.toFixed(1)}%`}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Substrate honesty provenance bar */}
        {!customMode && (
          <div className="rounded-lg border border-border-subtle bg-surface-subtle px-4 py-3 text-xs text-ink-muted space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex rounded border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider ${CONFIDENCE_STYLE[activePreset.confidence]}`}
              >
                {activePreset.confidence} confidence
              </span>
              <span className="font-mono text-[11px] text-ink">
                {PUBLISHES_TEXT[activePreset.publishesOdds]}
              </span>
              <span className="font-mono text-[11px] text-ink-faint">
                · Snapshot {PULL_ODDS_AS_OF}
              </span>
            </div>
            <p className="leading-relaxed">
              <strong className="text-ink">Basis:</strong> {activePreset.basis}{" "}
              Independent-pack binomial model — sealed box collation floors (e.g. guaranteed JP SR per box) can reduce variance relative to loose packs.
            </p>
          </div>
        )}
      </div>

      <ResultCardExportBar spec={resultCardSpec} copySummaryText={copySummaryText} uiLang={uiLang} />
    </div>
  );
}
