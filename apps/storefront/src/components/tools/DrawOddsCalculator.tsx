"use client";

import { useMemo, useState } from "react";
import {
  DRAW_GAME_PRESETS,
  calculateDrawOdds,
  type DrawGameId,
  type DrawGamePreset,
  type MulliganRule,
} from "@/lib/calculators/draw-odds";
import type { UiLang } from "@/lib/lang-mode";
import type { ResultCardSpec } from "@/lib/calculators/result-card-svg";
import { ResultCardExportBar } from "./ResultCardExportBar";

const MULLIGAN_LABELS: Record<MulliganRule, string> = {
  none: "No mulligan",
  "full-redraw-once": "Full-hand redraw once (One Piece)",
  "london-once": "London Mulligan ×1 (MTG)",
  "london-twice": "London Mulligan ×2 (MTG)",
  "lorcana-alter": "Selective Alter redraw (Lorcana)",
};

function fmtPct(prob: number): string {
  const pct = prob * 100;
  if (pct >= 99.95 && prob < 1) return ">99.9%";
  if (pct > 0 && pct < 0.1) return `${pct.toFixed(2)}%`;
  return `${pct.toFixed(1)}%`;
}

export function DrawOddsCalculator({ uiLang = "en" }: { uiLang?: UiLang } = {}) {
  const [gameId, setGameId] = useState<DrawGameId>("one-piece");
  const activePreset = useMemo<DrawGamePreset>(
    () => DRAW_GAME_PRESETS.find((g) => g.id === gameId) ?? DRAW_GAME_PRESETS[0],
    [gameId],
  );

  const [deckSize, setDeckSize] = useState<number>(activePreset.deckSize);
  const [openingHand, setOpeningHand] = useState<number>(activePreset.openingHand);
  const [copies, setCopies] = useState<number>(activePreset.defaultCopies);
  const [minDesired, setMinDesired] = useState<number>(1);
  const [mulliganRule, setMulliganRule] = useState<MulliganRule>(activePreset.defaultMulligan);
  const [prizeCards, setPrizeCards] = useState<number>(activePreset.prizeCards);

  const [comboEnabled, setComboEnabled] = useState<boolean>(false);
  const [comboCopiesB, setComboCopiesB] = useState<number>(8);
  const [comboMinB, setComboMinB] = useState<number>(1);

  const selectGame = (preset: DrawGamePreset) => {
    setGameId(preset.id);
    setDeckSize(preset.deckSize);
    setOpeningHand(preset.openingHand);
    setCopies(preset.defaultCopies);
    setMinDesired(1);
    setMulliganRule(preset.defaultMulligan);
    setPrizeCards(preset.prizeCards);
  };

  const result = useMemo(
    () =>
      calculateDrawOdds({
        deckSize,
        copies,
        openingHand,
        minDesired,
        mulliganRule,
        prizeCards,
        comboEnabled,
        comboCopiesB,
        comboMinB,
      }),
    [
      deckSize,
      copies,
      openingHand,
      minDesired,
      mulliganRule,
      prizeCards,
      comboEnabled,
      comboCopiesB,
      comboMinB,
    ],
  );

  const resultCardSpec: ResultCardSpec = useMemo(
    () => ({
      filenameStem: `cambridgetcg-draw-odds-${gameId}`,
      kicker: `Hypergeometric Draw Odds · ${activePreset.name}`,
      title: `${copies} Copies in ${deckSize}-Card Deck · Opening Hand ${openingHand}`,
      subtitle: `${MULLIGAN_LABELS[mulliganRule]} · Target ≥${minDesired} cop${minDesired === 1 ? "y" : "ies"}${comboEnabled ? ` + Group B (${comboCopiesB}×, ≥${comboMinB})` : ""}`,
      accentHex: "#5cd1ff",
      kpis: [
        {
          label: "With mulligan",
          value: fmtPct(result.withMulliganProb),
          sublabel:
            mulliganRule === "none"
              ? "No mulligan applied"
              : `+${result.mulliganGainPts.toFixed(1)} pts vs raw hand`,
          accent: true,
        },
        {
          label: "Raw opening hand",
          value: fmtPct(result.openingHandProb),
          sublabel: `Expected ${result.expectedInOpeningHand.toFixed(2)} copies`,
        },
        ...(result.prizes
          ? [
              {
                label: `≥1 Prized (${result.prizes.prizeCards} prizes)`,
                value: fmtPct(result.prizes.probAtLeastOnePrized),
                sublabel: `All prized: ${fmtPct(result.prizes.probAllCopiesPrized)}`,
              },
            ]
          : [
              {
                label: "By Turn 3 draw",
                value: fmtPct(result.byTurn[2]?.probAtLeastDesired ?? result.openingHandProb),
                sublabel: `${result.byTurn[2]?.cardsSeen ?? openingHand + 3} cards seen`,
              },
            ]),
        ...(result.combo
          ? [
              {
                label: "2-group combo odds",
                value: fmtPct(result.combo.withMulliganProb),
                sublabel: `Raw hand ${fmtPct(result.combo.openingHandProb)}`,
              },
            ]
          : [
              {
                label: "Miss completely (0)",
                value: fmtPct(result.distribution[0]?.prob ?? 0),
                sublabel: "Before mulligan",
              },
            ]),
      ],
      rows: result.byTurn.map((t) => ({
        label: `Turn ${t.turn} cumulative (${t.cardsSeen} cards seen)`,
        value: fmtPct(t.probAtLeastDesired),
        barPct: t.probAtLeastDesired * 100,
      })),
      basisLine: `Exact hypergeometric arithmetic (without replacement) · ${activePreset.name}`,
      routePath: "/play/odds",
    }),
    [
      activePreset.name,
      comboCopiesB,
      comboEnabled,
      comboMinB,
      copies,
      deckSize,
      gameId,
      minDesired,
      mulliganRule,
      openingHand,
      result,
    ],
  );

  const copySummaryText = [
    `${activePreset.name} Hypergeometric Draw Odds — Cambridge TCG`,
    `Deck: ${deckSize} | Hand: ${openingHand} | Copies: ${copies} | Target: ≥${minDesired} | Rule: ${MULLIGAN_LABELS[mulliganRule]}`,
    `Raw opening hand: ${fmtPct(result.openingHandProb)} | After mulligan: ${fmtPct(result.withMulliganProb)} (+${result.mulliganGainPts.toFixed(1)} pts)`,
    ...(result.prizes
      ? [
          `Prize risk (${result.prizes.prizeCards} prizes): ≥1 prized ${fmtPct(result.prizes.probAtLeastOnePrized)} | ALL copies prized ${fmtPct(result.prizes.probAllCopiesPrized)}`,
        ]
      : []),
    ...(result.combo
      ? [
          `2-Card Combo (Group A ≥${minDesired} & Group B ${comboCopiesB}× ≥${comboMinB}): Raw ${fmtPct(result.combo.openingHandProb)} | Mulligan ${fmtPct(result.combo.withMulliganProb)}`,
        ]
      : []),
    `Calculator: https://cambridgetcg.com/play/odds`,
  ].join("\n");

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-border-strong bg-surface p-5 sm:p-6 space-y-6">
        {/* Game rule presets */}
        <div className="space-y-2 border-b border-border-subtle pb-4">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Game rules preset">
            {DRAW_GAME_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => selectGame(preset)}
                aria-pressed={gameId === preset.id}
                className={`rounded-lg border px-3 py-1.5 font-mono text-xs transition-colors ${
                  gameId === preset.id
                    ? "border-accent bg-accent-wash text-accent font-semibold"
                    : "border-border-subtle bg-surface-subtle text-ink-muted hover:text-ink"
                }`}
              >
                {preset.name}
              </button>
            ))}
          </div>
          <p className="text-xs text-ink-muted">{activePreset.ruleSummary}</p>
        </div>

        {/* Inputs */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
          <div>
            <label
              htmlFor="draw-deck-size"
              className="block font-mono text-[11px] uppercase tracking-wider text-ink-faint mb-1.5"
            >
              Deck size
            </label>
            <input
              id="draw-deck-size"
              type="number"
              min={5}
              max={250}
              value={deckSize}
              onChange={(e) => setDeckSize(Math.max(5, Math.min(250, Number(e.target.value) || 5)))}
              className="w-full rounded-lg border border-border-subtle bg-page px-3 py-2 font-mono text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="draw-copies"
              className="block font-mono text-[11px] uppercase tracking-wider text-ink-faint mb-1.5"
            >
              Copies in deck
            </label>
            <input
              id="draw-copies"
              type="number"
              min={0}
              max={deckSize}
              value={copies}
              onChange={(e) => setCopies(Math.max(0, Math.min(deckSize, Number(e.target.value) || 0)))}
              className="w-full rounded-lg border border-border-subtle bg-page px-3 py-2 font-mono text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="draw-hand-size"
              className="block font-mono text-[11px] uppercase tracking-wider text-ink-faint mb-1.5"
            >
              Opening hand
            </label>
            <input
              id="draw-hand-size"
              type="number"
              min={1}
              max={deckSize}
              value={openingHand}
              onChange={(e) => setOpeningHand(Math.max(1, Math.min(deckSize, Number(e.target.value) || 1)))}
              className="w-full rounded-lg border border-border-subtle bg-page px-3 py-2 font-mono text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="draw-min-desired"
              className="block font-mono text-[11px] uppercase tracking-wider text-ink-faint mb-1.5"
            >
              Min desired (≥k)
            </label>
            <input
              id="draw-min-desired"
              type="number"
              min={1}
              max={openingHand}
              value={minDesired}
              onChange={(e) => setMinDesired(Math.max(1, Math.min(openingHand, Number(e.target.value) || 1)))}
              className="w-full rounded-lg border border-border-subtle bg-page px-3 py-2 font-mono text-sm text-ink tabular-nums focus:border-accent focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="draw-mulligan"
              className="block font-mono text-[11px] uppercase tracking-wider text-ink-faint mb-1.5"
            >
              Mulligan rule
            </label>
            <select
              id="draw-mulligan"
              value={mulliganRule}
              onChange={(e) => setMulliganRule(e.target.value as MulliganRule)}
              className="w-full rounded-lg border border-border-subtle bg-page px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
            >
              {(Object.keys(MULLIGAN_LABELS) as MulliganRule[]).map((key) => (
                <option key={key} value={key}>
                  {MULLIGAN_LABELS[key]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Optional 2-Group Combo Toggle */}
        <div className="rounded-lg border border-border-subtle bg-page p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={comboEnabled}
                onChange={(e) => setComboEnabled(e.target.checked)}
                className="accent-accent"
              />
              Enable 2-Group Combo Check (exact bivariate hypergeometric: Group A AND Group B)
            </label>
            <div className="flex items-center gap-2 text-xs text-ink-muted">
              <label htmlFor="draw-prizes" className="font-mono text-[11px]">
                Prize / Life cards:
              </label>
              <input
                id="draw-prizes"
                type="number"
                min={0}
                max={20}
                value={prizeCards}
                onChange={(e) => setPrizeCards(Math.max(0, Math.min(20, Number(e.target.value) || 0)))}
                className="w-16 rounded border border-border-subtle bg-surface px-2 py-1 font-mono text-xs text-ink tabular-nums"
              />
            </div>
          </div>

          {comboEnabled && (
            <div className="grid gap-3 sm:grid-cols-3 pt-2 border-t border-border-subtle">
              <div>
                <label htmlFor="combo-copies-b" className="block text-xs text-ink-muted mb-1">
                  Group B copies (disjoint)
                </label>
                <input
                  id="combo-copies-b"
                  type="number"
                  min={1}
                  max={Math.max(1, deckSize - copies)}
                  value={comboCopiesB}
                  onChange={(e) => setComboCopiesB(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full rounded border border-border-subtle bg-surface px-2.5 py-1.5 font-mono text-sm text-ink tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="combo-min-b" className="block text-xs text-ink-muted mb-1">
                  Min Group B copies wanted
                </label>
                <input
                  id="combo-min-b"
                  type="number"
                  min={1}
                  max={openingHand}
                  value={comboMinB}
                  onChange={(e) => setComboMinB(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full rounded border border-border-subtle bg-surface px-2.5 py-1.5 font-mono text-sm text-ink tabular-nums"
                />
              </div>
              <div className="flex flex-col justify-center rounded border border-accent/40 bg-accent-wash/30 px-3 py-2">
                <span className="font-mono text-[10px] uppercase tracking-wider text-accent">
                  Exact 2-group combo odds
                </span>
                <span className="font-mono text-lg font-bold text-ink tabular-nums">
                  {result.combo ? fmtPct(result.combo.withMulliganProb) : "—"}
                  {result.combo && mulliganRule !== "none" && (
                    <span className="ml-2 text-xs font-normal text-ink-muted">
                      (raw {fmtPct(result.combo.openingHandProb)})
                    </span>
                  )}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Hero KPIs */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-accent/50 bg-accent-wash/40 p-4">
            <p className="font-mono text-[10px] uppercase tracking-wider text-accent">
              {mulliganRule === "none" ? "Opening hand odds" : "After mulligan"}
            </p>
            <p className="mt-1 font-mono text-2xl sm:text-3xl font-bold text-ink tabular-nums">
              {fmtPct(result.withMulliganProb)}
            </p>
            <p className="mt-1 font-mono text-xs text-ink-muted tabular-nums">
              {mulliganRule === "none"
                ? `≥${minDesired} in ${openingHand} cards`
                : `+${result.mulliganGainPts.toFixed(1)} pts from mulligan`}
            </p>
          </div>

          <div className="rounded-lg border border-border-subtle bg-page p-4">
            <p className="font-mono text-[10px] uppercase tracking-wider text-ink-faint">
              Raw opening hand
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-ink tabular-nums">
              {fmtPct(result.openingHandProb)}
            </p>
            <p className="mt-1 font-mono text-xs text-ink-muted tabular-nums">
              Expected {result.expectedInOpeningHand.toFixed(2)} copies
            </p>
          </div>

          <div className="rounded-lg border border-border-subtle bg-page p-4">
            <p className="font-mono text-[10px] uppercase tracking-wider text-ink-faint">
              By Turn 3 (no search)
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-ink tabular-nums">
              {fmtPct(result.byTurn[2]?.probAtLeastDesired ?? result.openingHandProb)}
            </p>
            <p className="mt-1 font-mono text-xs text-ink-muted tabular-nums">
              {result.byTurn[2]?.cardsSeen ?? openingHand + 3} cards seen
            </p>
          </div>

          {result.prizes ? (
            <div className="rounded-lg border border-warning/40 bg-warning/10 p-4">
              <p className="font-mono text-[10px] uppercase tracking-wider text-warning">
                Prize / Life risk ({result.prizes.prizeCards} cards)
              </p>
              <p className="mt-1 font-mono text-2xl font-bold text-ink tabular-nums">
                {fmtPct(result.prizes.probAtLeastOnePrized)}
              </p>
              <p className="mt-1 font-mono text-xs text-ink-muted tabular-nums">
                All {copies} prized: {fmtPct(result.prizes.probAllCopiesPrized)}
              </p>
            </div>
          ) : (
            <div className="rounded-lg border border-border-subtle bg-page p-4">
              <p className="font-mono text-[10px] uppercase tracking-wider text-ink-faint">
                Zero copies in raw hand
              </p>
              <p className="mt-1 font-mono text-2xl font-bold text-ink tabular-nums">
                {fmtPct(result.distribution[0]?.prob ?? 0)}
              </p>
              <p className="mt-1 font-mono text-xs text-ink-muted tabular-nums">
                Exactly 1: {fmtPct(result.distribution[1]?.prob ?? 0)}
              </p>
            </div>
          )}
        </div>

        {/* Exact distribution + Turn schedule side by side */}
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-lg border border-border-subtle bg-page p-4 space-y-2.5">
            <h3 className="font-mono text-xs uppercase tracking-wider text-ink-faint">
              Exact opening-hand distribution (before mulligan)
            </h3>
            {result.distribution.map((row) => (
              <div key={row.hits} className="grid grid-cols-[88px_1fr_64px] items-center gap-3 text-xs">
                <span className="font-mono text-ink-muted">
                  Exactly {row.hits}
                </span>
                <div className="h-2.5 overflow-hidden rounded-full bg-surface-subtle">
                  <div
                    className={`h-full rounded-full ${row.hits >= minDesired ? "bg-accent" : "bg-ink-faint/40"}`}
                    style={{ width: `${Math.max(row.prob > 0 ? 1.5 : 0, row.prob * 100)}%` }}
                  />
                </div>
                <span className="text-right font-mono font-semibold text-ink tabular-nums">
                  {fmtPct(row.prob)}
                </span>
              </div>
            ))}
          </div>

          <div className="rounded-lg border border-border-subtle bg-page p-4 space-y-2.5">
            <h3 className="font-mono text-xs uppercase tracking-wider text-ink-faint">
              Turn-by-turn cumulative probability (≥{minDesired})
            </h3>
            {result.byTurn.map((row) => (
              <div key={row.turn} className="grid grid-cols-[120px_1fr_64px] items-center gap-3 text-xs">
                <span className="font-mono text-ink-muted">
                  Turn {row.turn} ({row.cardsSeen} seen)
                </span>
                <div className="h-2.5 overflow-hidden rounded-full bg-surface-subtle">
                  <div
                    className="h-full rounded-full bg-accent/85"
                    style={{ width: `${Math.max(row.probAtLeastDesired > 0 ? 1.5 : 0, row.probAtLeastDesired * 100)}%` }}
                  />
                </div>
                <span className="text-right font-mono font-semibold text-ink tabular-nums">
                  {fmtPct(row.probAtLeastDesired)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <ResultCardExportBar spec={resultCardSpec} copySummaryText={copySummaryText} uiLang={uiLang} />
    </div>
  );
}
