/**
 * Theme-aware inline editorial SVG diagrams for Cambridge TCG guides and blog
 * playbooks. Uses semantic CSS variables from `src/app/themes.css` so every
 * diagram stays crisp and WCAG-AA legible across Obsidian Dark, Precision Light,
 * Carbon Terminal, and High Contrast without duplicating image bytes.
 */

export type EditorialDiagramId =
  | "japan-import-vat-flow"
  | "grading-ev-curve"
  | "seller-fee-waterfall"
  | "jp-vs-en-box-distribution"
  | "counterfeit-four-layer-check"
  | "cross-market-price-corridor";

export function EditorialDiagram({
  id,
  caption,
}: {
  id: EditorialDiagramId;
  caption?: string;
}) {
  return (
    <figure className="my-8 overflow-hidden rounded-xl border border-border-subtle bg-surface">
      <div className="p-4 sm:p-6">
        <DiagramSvg id={id} />
      </div>
      {caption && (
        <figcaption className="border-t border-border-subtle bg-surface-subtle px-4 py-2.5 font-mono text-xs text-ink-muted">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

function DiagramSvg({ id }: { id: EditorialDiagramId }) {
  switch (id) {
    case "japan-import-vat-flow":
      return (
        <svg
          role="img"
          viewBox="0 0 840 248"
          className="h-auto w-full"
          aria-labelledby="diag-import-title diag-import-desc"
        >
          <title id="diag-import-title">Japan to UK £135 Import VAT &amp; Consolidation Decision Flow</title>
          <desc id="diag-import-desc">
            Flowchart comparing UK parcels valued at £135 or less (zero customs duty, 20 percent VAT ideally collected at checkout) against parcels over £135 (20 percent import VAT on CIF value plus courier handling fee at UK border).
          </desc>
          <rect width="840" height="248" rx="12" fill="var(--color-page)" />

          {/* Step 1 */}
          <rect x="20" y="64" width="186" height="120" rx="10" fill="var(--color-surface)" stroke="var(--color-accent)" strokeWidth="1.5" />
          <text x="36" y="92" fontSize="11" fontWeight="600" fill="var(--color-accent)">01 · CONSOLIDATE</text>
          <text x="36" y="118" fontSize="15" fontWeight="600" fill="var(--color-ink)">CardRush + Proxy</text>
          <text x="36" y="140" fontSize="12" fill="var(--color-ink-muted)">Merge 10–20 singles</text>
          <text x="36" y="158" fontSize="12" fill="var(--color-ink-muted)">Check intrinsic £ goods</text>

          <path d="M206 124 L250 124" stroke="var(--color-accent)" strokeWidth="2" />
          <polygon points="256,124 246,118 246,130" fill="var(--color-accent)" />

          {/* Decision diamond / box */}
          <rect x="260" y="72" width="176" height="104" rx="10" fill="var(--color-surface-elevated)" stroke="var(--color-warning)" strokeWidth="1.5" />
          <text x="348" y="104" textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--color-warning)">HMRC THRESHOLD</text>
          <text x="348" y="130" textAnchor="middle" fontSize="18" fontWeight="700" fill="var(--color-ink)">Goods ≤ £135?</text>
          <text x="348" y="152" textAnchor="middle" fontSize="11" fill="var(--color-ink-faint)">Excludes postage for test</text>

          {/* Upper branch: YES */}
          <path d="M436 102 L494 64" stroke="var(--color-ok)" strokeWidth="2" />
          <rect x="498" y="20" width="322" height="94" rx="10" fill="var(--color-surface)" stroke="var(--color-ok)" strokeWidth="1.5" />
          <text x="516" y="46" fontSize="12" fontWeight="700" fill="var(--color-ok)">YES · ≤ £135 CONSIGNMENT</text>
          <text x="516" y="70" fontSize="13" fill="var(--color-ink)">Customs Duty: £0 · UK VAT: 20%</text>
          <text x="516" y="92" fontSize="12" fill="var(--color-ink-muted)">Pre-paid VAT avoids £8–£12 courier clearance fee</text>

          {/* Lower branch: NO */}
          <path d="M436 146 L494 184" stroke="var(--color-danger)" strokeWidth="2" />
          <rect x="498" y="134" width="322" height="94" rx="10" fill="var(--color-surface)" stroke="var(--color-danger)" strokeWidth="1.5" />
          <text x="516" y="160" fontSize="12" fontWeight="700" fill="var(--color-danger)">NO · &gt; £135 CONSIGNMENT</text>
          <text x="516" y="184" fontSize="13" fill="var(--color-ink)">20% VAT on (Goods + Shipping) at UK border</text>
          <text x="516" y="206" fontSize="12" fill="var(--color-ink-muted)">Plus £8–£18 Parcelforce / DHL handling charge</text>
        </svg>
      );

    case "grading-ev-curve":
      return (
        <svg
          role="img"
          viewBox="0 0 840 250"
          className="h-auto w-full"
          aria-labelledby="diag-grade-title diag-grade-desc"
        >
          <title id="diag-grade-title">Grading Expected Value vs Raw Sale Breakeven Curve</title>
          <desc id="diag-grade-desc">
            Chart plotting expected net payout against Gem-10 probability from 0 to 100 percent, showing the flat raw-sale baseline intersecting the grading line at the breakeven Gem-10 rate.
          </desc>
          <rect width="840" height="250" rx="12" fill="var(--color-page)" />
          <line x1="76" y1="200" x2="540" y2="200" stroke="var(--color-border-strong)" strokeWidth="1.5" />
          <line x1="76" y1="36" x2="76" y2="200" stroke="var(--color-border-strong)" strokeWidth="1.5" />

          {/* Flat Raw baseline */}
          <line x1="76" y1="132" x2="540" y2="132" stroke="var(--color-ink-faint)" strokeWidth="2" strokeDasharray="6 5" />
          <text x="536" y="124" textAnchor="end" fontSize="11" fontWeight="600" fill="var(--color-ink-muted)">SELL RAW TODAY (NET £110)</text>

          {/* Upward EV slope */}
          <line x1="76" y1="188" x2="532" y2="48" stroke="var(--color-warning)" strokeWidth="3.5" strokeLinecap="round" />

          {/* Breakeven dot */}
          <circle cx="258" cy="132" r="7" fill="var(--color-ok)" stroke="var(--color-page)" strokeWidth="2" />
          <line x1="258" y1="132" x2="258" y2="200" stroke="var(--color-ok)" strokeWidth="1.5" strokeDasharray="4 4" />
          <text x="258" y="220" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--color-ok)">Breakeven 10% Rate</text>
          <text x="76" y="220" fontSize="11" fill="var(--color-ink-faint)">0% Gem-10</text>
          <text x="532" y="220" textAnchor="end" fontSize="11" fill="var(--color-warning)">100% Gem-10</text>

          {/* Summary callout box */}
          <rect x="572" y="36" width="244" height="176" rx="10" fill="var(--color-surface)" stroke="var(--color-border-subtle)" />
          <text x="592" y="66" fontSize="11" fontWeight="700" fill="var(--color-accent)">UK SUBMISSION REALITY</text>
          <text x="592" y="96" fontSize="13" fontWeight="600" fill="var(--color-ink)">CGC UK London Bulk: ~£16.80</text>
          <text x="592" y="118" fontSize="12" fill="var(--color-ink-muted)">Domestic UK drop · 25+ card min</text>
          <line x1="592" y1="134" x2="796" y2="134" stroke="var(--color-border-subtle)" />
          <text x="592" y="158" fontSize="13" fontWeight="600" fill="var(--color-ink)">PSA UK Dealer: £35–£65+</text>
          <text x="592" y="180" fontSize="12" fill="var(--color-ink-muted)">Highest resale liquidity · 4–5 mo</text>
        </svg>
      );

    case "seller-fee-waterfall":
      return (
        <svg
          role="img"
          viewBox="0 0 840 250"
          className="h-auto w-full"
          aria-labelledby="diag-fee-title diag-fee-desc"
        >
          <title id="diag-fee-title">UK Trading Card Marketplace Effective Fee Waterfall</title>
          <desc id="diag-fee-desc">
            Horizontal bar comparison of net seller payout on a £200 card across Card Show Cash (100 percent), Cardmarket (95 percent, capped at €100 per item), Whatnot UK (around 88.5 percent including VAT on fees), and eBay UK Business (around 86.5 percent before optional promoted ads).
          </desc>
          <rect width="840" height="250" rx="12" fill="var(--color-page)" />
          <text x="28" y="34" fontSize="12" fontWeight="700" fill="var(--color-ink-faint)">EFFECTIVE NET TAKE ON A £200 SINGLE CARD (BEFORE POSTAGE)</text>

          {[
            { label: "Card Show Cash", sub: "0% marketplace fee", w: 500, val: "£200.00", color: "var(--color-ok)" },
            { label: "Cardmarket", sub: "5% (€100 item cap)", w: 474, val: "£189.68", color: "var(--color-accent)" },
            { label: "Whatnot UK", sub: "6.67% + 2.42% + VAT", w: 442, val: "£177.80", color: "var(--color-secondary)" },
            { label: "eBay UK Business", sub: "~12.8% + £0.40 + reg", w: 430, val: "£172.90", color: "var(--color-danger)" },
          ].map((row, i) => {
            const y = 56 + i * 46;
            return (
              <g key={row.label}>
                <text x="28" y={y + 16} fontSize="13" fontWeight="600" fill="var(--color-ink)">{row.label}</text>
                <text x="28" y={y + 32} fontSize="11" fill="var(--color-ink-faint)">{row.sub}</text>
                <rect x="216" y={y + 6} width="500" height="24" rx="6" fill="var(--color-surface-subtle)" />
                <rect x="216" y={y + 6} width={row.w} height="24" rx="6" fill={row.color} />
                <text x="812" y={y + 23} textAnchor="end" fontSize="14" fontWeight="700" fill={row.color}>{row.val}</text>
              </g>
            );
          })}
        </svg>
      );

    case "jp-vs-en-box-distribution":
      return (
        <svg
          role="img"
          viewBox="0 0 840 242"
          className="h-auto w-full"
          aria-labelledby="diag-box-title diag-box-desc"
        >
          <title id="diag-box-title">Japanese Structured Box Collation vs English Variance Distribution</title>
          <desc id="diag-box-desc">
            Side-by-side schematic contrasting Japanese booster boxes (predictable per-box hit floor, smaller pack counts, not tournament legal in Western regions) with English booster boxes (higher card counts, wider variance from dead boxes to double-hit boxes, tournament legal).
          </desc>
          <rect width="840" height="242" rx="12" fill="var(--color-page)" />

          <rect x="22" y="22" width="386" height="198" rx="10" fill="var(--color-surface)" stroke="var(--color-ok)" strokeWidth="1.5" />
          <text x="42" y="50" fontSize="12" fontWeight="700" fill="var(--color-ok)">JAPANESE BOOSTER BOXES</text>
          <text x="42" y="76" fontSize="14" fontWeight="600" fill="var(--color-ink)">Tight, structured per-box floor</text>
          <text x="42" y="104" fontSize="12" fill="var(--color-ink-muted)">• One Piece JP: 24 packs × 6 cards (~4–5 SR + mapped AA/SEC)</text>
          <text x="42" y="128" fontSize="12" fill="var(--color-ink-muted)">• Pokémon JP: 30 packs × 5 cards (guaranteed baseline AR/SR)</text>
          <text x="42" y="152" fontSize="12" fill="var(--color-ink-muted)">• Lower box entry cost; crisp foil texture &amp; print QA</text>
          <text x="42" y="186" fontSize="12" fontWeight="600" fill="var(--color-warning)">Limit: Not legal in UK / EU / US official events</text>

          <rect x="432" y="22" width="386" height="198" rx="10" fill="var(--color-surface)" stroke="var(--color-secondary)" strokeWidth="1.5" />
          <text x="452" y="50" fontSize="12" fontWeight="700" fill="var(--color-secondary)">ENGLISH BOOSTER BOXES</text>
          <text x="452" y="76" fontSize="14" fontWeight="600" fill="var(--color-ink)">Wider hit variance · Tournament legal</text>
          <text x="452" y="104" fontSize="12" fill="var(--color-ink-muted)">• One Piece EN: 24 packs × 12 cards (2–3 mapped AA/SEC slots)</text>
          <text x="452" y="128" fontSize="12" fill="var(--color-ink-muted)">• Pokémon EN: 36 packs × 10 cards (no guaranteed SIR floor)</text>
          <text x="452" y="152" fontSize="12" fill="var(--color-ink-muted)">• Higher Western resale liquidity on playable staples</text>
          <text x="452" y="186" fontSize="12" fontWeight="600" fill="var(--color-accent)">Tip: Buy singles unless box EV matches your budget</text>
        </svg>
      );

    case "counterfeit-four-layer-check":
      return (
        <svg
          role="img"
          viewBox="0 0 840 230"
          className="h-auto w-full"
          aria-labelledby="diag-fake-title diag-fake-desc"
        >
          <title id="diag-fake-title">Four-Stage Counterfeit and Resealed Box Inspection Sequence</title>
          <desc id="diag-fake-desc">
            Four sequential physical verification checkpoints: shrink-wrap seams and air vents, precision box scale mass, directional foil micro-texture under 10x loupe, and inner black-core card stock rigidity.
          </desc>
          <rect width="840" height="230" rx="12" fill="var(--color-page)" />
          {[
            { num: "01", title: "Shrink Wrap", a: "Factory-tight seams", b: "Check logo & air vents", color: "var(--color-ok)" },
            { num: "02", title: "Scale Mass", a: "Weigh sealed box", b: "Spot missing hit packs", color: "var(--color-accent)" },
            { num: "03", title: "Foil Relief", a: "10× directional texture", b: "Smooth SIR = fake", color: "var(--color-warning)" },
            { num: "04", title: "Core & Rosette", a: "Crisp back print dots", b: "Authentic inner core", color: "var(--color-secondary)" },
          ].map((step, idx) => {
            const x = 22 + idx * 202;
            return (
              <g key={step.num}>
                <rect x={x} y="30" width="188" height="170" rx="10" fill="var(--color-surface)" stroke={step.color} strokeWidth="1.5" />
                <text x={x + 16} y="60" fontSize="12" fontWeight="700" fill={step.color}>CHECK {step.num}</text>
                <text x={x + 16} y="92" fontSize="16" fontWeight="700" fill="var(--color-ink)">{step.title}</text>
                <text x={x + 16} y="126" fontSize="12" fill="var(--color-ink-muted)">{step.a}</text>
                <text x={x + 16} y="148" fontSize="12" fill="var(--color-ink-muted)">{step.b}</text>
                {idx < 3 && (
                  <polygon
                    points={`${x + 199},115 ${x + 191},109 ${x + 191},121`}
                    fill="var(--color-ink-faint)"
                  />
                )}
              </g>
            );
          })}
        </svg>
      );

    case "cross-market-price-corridor":
    default:
      return (
        <svg
          role="img"
          viewBox="0 0 840 232"
          className="h-auto w-full"
          aria-labelledby="diag-corridor-title diag-corridor-desc"
        >
          <title id="diag-corridor-title">JP to EU to UK Cross-Market TCG Price Normalization Pipeline</title>
          <desc id="diag-corridor-desc">
            Diagram showing Tokyo CardRush JPY observations (collected until 27 December 2026), EU Cardmarket EUR listings, and US TCGplayer USD guides normalized through live ECB exchange rates and canonical CTCG-SKU-v1 identifiers into derived GBP market telemetry.
          </desc>
          <rect width="840" height="232" rx="12" fill="var(--color-page)" />

          <rect x="20" y="28" width="188" height="176" rx="10" fill="var(--color-surface)" stroke="var(--color-warning)" strokeWidth="1.5" />
          <text x="36" y="56" fontSize="11" fontWeight="700" fill="var(--color-warning)">JP · TOKYO (JPY)</text>
          <text x="36" y="84" fontSize="15" fontWeight="700" fill="var(--color-ink)">CardRush</text>
          <text x="36" y="110" fontSize="12" fill="var(--color-ink-muted)">First meta reaction</text>
          <text x="36" y="132" fontSize="12" fill="var(--color-ink-muted)">on new JP sets</text>
          <text x="36" y="178" fontSize="11" fill="var(--color-ink-faint)">Collected to 27 Dec 2026</text>

          <path d="M208 116 L246 116" stroke="var(--color-warning)" strokeWidth="2" />
          <polygon points="252,116 242,110 242,122" fill="var(--color-warning)" />

          <rect x="256" y="28" width="224" height="176" rx="10" fill="var(--color-surface-elevated)" stroke="var(--color-accent)" strokeWidth="1.5" />
          <text x="274" y="56" fontSize="11" fontWeight="700" fill="var(--color-accent)">NORMALIZATION ENGINE</text>
          <text x="274" y="84" fontSize="15" fontWeight="700" fill="var(--color-ink)">CTCG-SKU-v1 + ECB FX</text>
          <text x="274" y="112" fontSize="12" fill="var(--color-ink-muted)">• Exact game/set/variant match</text>
          <text x="274" y="134" fontSize="12" fill="var(--color-ink-muted)">• Daily ECB EUR cross rates</text>
          <text x="274" y="156" fontSize="12" fill="var(--color-ink-muted)">• Separates raw vs derived rights</text>

          <path d="M480 116 L518 116" stroke="var(--color-ok)" strokeWidth="2" />
          <polygon points="524,116 514,110 514,122" fill="var(--color-ok)" />

          <rect x="528" y="28" width="292" height="176" rx="10" fill="var(--color-surface)" stroke="var(--color-ok)" strokeWidth="1.5" />
          <text x="546" y="56" fontSize="11" fontWeight="700" fill="var(--color-ok)">DERIVED GBP TELEMETRY</text>
          <text x="546" y="84" fontSize="15" fontWeight="700" fill="var(--color-ink)">UK / EU Collector Decisions</text>
          <text x="546" y="112" fontSize="12" fill="var(--color-ink-muted)">• Compare landed JP import vs Cardmarket</text>
          <text x="546" y="134" fontSize="12" fill="var(--color-ink-muted)">• Compare US and EU set indices</text>
          <text x="546" y="156" fontSize="12" fill="var(--color-ink-muted)">• Read on /market/pulse, API &amp; MCP</text>
        </svg>
      );
  }
}
