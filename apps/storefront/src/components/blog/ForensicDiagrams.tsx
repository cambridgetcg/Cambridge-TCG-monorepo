/**
 * Pure Cambridge-authored inline SVG technical diagrams for card forensics.
 *
 * Uses semantic theme CSS variables (`var(--color-*)`) so every diagram stays
 * sharp and legible across Obsidian Dark, Precision Swiss Light, Carbon Terminal,
 * and High Contrast modes.
 */

export type ForensicDiagramKind =
  | "cardstock-core"
  | "mtg-green-dot"
  | "slab-seam"
  | "modified-edge";

interface Props {
  kind: ForensicDiagramKind;
}

export function ForensicDiagram({ kind }: Props) {
  if (kind === "cardstock-core") {
    return (
      <figure className="my-6 overflow-hidden rounded-xl border border-border-subtle bg-surface p-4 sm:p-6">
        <figcaption className="mb-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-accent">
          <span>FORENSIC DIAGRAM 01 · NON-DESTRUCTIVE EDGE CORE ANATOMY (30× LOUPE)</span>
          <span className="text-ink-faint">NEVER RIP OR BEND</span>
        </figcaption>
        <svg
          viewBox="0 0 820 270"
          className="h-auto w-full"
          role="img"
          aria-label="Cross-section comparison of English black core cardstock, Japanese light-blue core cardstock, and counterfeit solid white core paper"
        >
          <rect width="820" height="270" rx="10" fill="var(--color-page)" />

          {/* Column 1: Genuine EN */}
          <g transform="translate(24, 24)">
            <rect width="242" height="222" rx="10" fill="var(--color-surface)" stroke="var(--color-ok)" strokeWidth="1.5" />
            <text x="16" y="28" fill="var(--color-ok)" fontFamily="monospace" fontSize="11" fontWeight="700">GENUINE EN (PKM / MTG)</text>
            <text x="16" y="47" fill="var(--color-ink)" fontFamily="sans-serif" fontSize="14" fontWeight="700">Opaque Dark Core Layer</text>
            {/* Card layers */}
            <rect x="24" y="74" width="194" height="22" rx="3" fill="#e2e8f0" stroke="#94a3b8" />
            <rect x="24" y="96" width="194" height="10" fill="#0f172a" />
            <rect x="24" y="106" width="194" height="22" rx="3" fill="#e2e8f0" stroke="#94a3b8" />
            <text x="121" y="89" textAnchor="middle" fill="#0f172a" fontFamily="monospace" fontSize="10">Front Ply + Ink</text>
            <text x="121" y="121" textAnchor="middle" fill="#0f172a" fontFamily="monospace" fontSize="10">Back Ply + Ink</text>
            <line x1="218" y1="101" x2="230" y2="101" stroke="var(--color-ok)" strokeWidth="2" />
            <text x="16" y="156" fill="var(--color-ink-muted)" fontFamily="sans-serif" fontSize="11.5">Crisp thin black (PKM) or</text>
            <text x="16" y="172" fill="var(--color-ink-muted)" fontFamily="sans-serif" fontSize="11.5">dark-blue (MTG) middle line</text>
            <text x="16" y="188" fill="var(--color-ink-muted)" fontFamily="sans-serif" fontSize="11.5">visible cleanly on intact edge.</text>
            <text x="16" y="210" fill="var(--color-ok)" fontFamily="monospace" fontSize="10">PASS · 30× EDGE VIEW</text>
          </g>

          {/* Column 2: Genuine JP */}
          <g transform="translate(289, 24)">
            <rect width="242" height="222" rx="10" fill="var(--color-surface)" stroke="var(--color-accent)" strokeWidth="1.5" />
            <text x="16" y="28" fill="var(--color-accent)" fontFamily="monospace" fontSize="11" fontWeight="700">GENUINE JP (PKM / BANDAI)</text>
            <text x="16" y="47" fill="var(--color-ink)" fontFamily="sans-serif" fontSize="14" fontWeight="700">Light-Blue / Dense JP Stock</text>
            <rect x="24" y="77" width="194" height="19" rx="3" fill="#f1f5f9" stroke="#94a3b8" />
            <rect x="24" y="96" width="194" height="8" fill="#60a5fa" />
            <rect x="24" y="104" width="194" height="19" rx="3" fill="#f1f5f9" stroke="#94a3b8" />
            <text x="121" y="90" textAnchor="middle" fill="#0f172a" fontFamily="monospace" fontSize="10">Fine Satin Front</text>
            <text x="121" y="117" textAnchor="middle" fill="#0f172a" fontFamily="monospace" fontSize="10">Fine Satin Back</text>
            <text x="16" y="156" fill="var(--color-ink-muted)" fontFamily="sans-serif" fontSize="11.5">JP PKM stock is thinner with</text>
            <text x="16" y="172" fill="var(--color-ink-muted)" fontFamily="sans-serif" fontSize="11.5">light-blue core (transmits light!).</text>
            <text x="16" y="188" fill="var(--color-ink-muted)" fontFamily="sans-serif" fontSize="11.5">Bandai OP/DB is rigid ~2.0g.</text>
            <text x="16" y="210" fill="var(--color-accent)" fontFamily="monospace" fontSize="10">CAVEAT · DO NOT LIGHT-TEST JP</text>
          </g>

          {/* Column 3: Counterfeit */}
          <g transform="translate(554, 24)">
            <rect width="242" height="222" rx="10" fill="var(--color-surface)" stroke="var(--color-warning)" strokeWidth="1.5" />
            <text x="16" y="28" fill="var(--color-warning)" fontFamily="monospace" fontSize="11" fontWeight="700">COMMON COUNTERFEIT</text>
            <text x="16" y="47" fill="var(--color-ink)" fontFamily="sans-serif" fontSize="14" fontWeight="700">Solid White / Glued Proxy</text>
            <rect x="24" y="76" width="194" height="48" rx="3" fill="#f8fafc" stroke="#cbd5e1" strokeDasharray="5 3" />
            <text x="121" y="104" textAnchor="middle" fill="#475569" fontFamily="monospace" fontSize="10.5">NO CORE LAYER (WHITE PULP)</text>
            <text x="16" y="156" fill="var(--color-ink-muted)" fontFamily="sans-serif" fontSize="11.5">Pure white paperboard, spongy</text>
            <text x="16" y="172" fill="var(--color-ink-muted)" fontFamily="sans-serif" fontSize="11.5">grey cardboard, or peeling</text>
            <text x="16" y="188" fill="var(--color-ink-muted)" fontFamily="sans-serif" fontSize="11.5">laminated foil sticker edge.</text>
            <text x="16" y="210" fill="var(--color-warning)" fontFamily="monospace" fontSize="10">RED FLAG · INSPECT ROSETTE</text>
          </g>
        </svg>
      </figure>
    );
  }

  if (kind === "mtg-green-dot") {
    return (
      <figure className="my-6 overflow-hidden rounded-xl border border-border-subtle bg-surface p-4 sm:p-6">
        <figcaption className="mb-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-accent">
          <span>FORENSIC DIAGRAM 02 · MTG 30×–60× LOUPE GREEN DOT &amp; &ldquo;T&rdquo; TEST</span>
          <span className="text-ink-faint">CARD BACK MASTER PLATES</span>
        </figcaption>
        <svg
          viewBox="0 0 820 280"
          className="h-auto w-full"
          role="img"
          aria-label="Diagram of the Magic: The Gathering Green Dot test showing 4 red dots in an L shape and 4 left edge bumps, alongside the T test showing straight left edge and bottom sawtooth teeth"
        >
          <rect width="820" height="280" rx="10" fill="var(--color-page)" />

          {/* Left panel: Green Dot */}
          <g transform="translate(24, 22)">
            <rect width="376" height="236" rx="10" fill="var(--color-surface)" stroke="var(--color-border-strong)" />
            <text x="18" y="28" fill="var(--color-ok)" fontFamily="monospace" fontSize="11" fontWeight="700">CHECK A · GREEN MANA ORB (30×–60×)</text>
            {/* Outer green dot with solid black ring and 4 left bumps */}
            <circle cx="110" cy="128" r="62" fill="#22c55e" stroke="#020617" strokeWidth="7" />
            {/* 4 left bumps */}
            <circle cx="48" cy="108" r="4" fill="#020617" />
            <circle cx="46" cy="121" r="4" fill="#020617" />
            <circle cx="46" cy="135" r="4" fill="#020617" />
            <circle cx="48" cy="148" r="4" fill="#020617" />
            {/* Yellow highlight crescent */}
            <ellipse cx="94" cy="112" rx="28" ry="22" fill="#fde047" opacity="0.92" />
            {/* 4 red dots in L shape */}
            <circle cx="84" cy="102" r="3.4" fill="#ef4444" />
            <circle cx="84" cy="113" r="3.4" fill="#ef4444" />
            <circle cx="84" cy="124" r="3.4" fill="#ef4444" />
            <circle cx="96" cy="124" r="3.4" fill="#ef4444" />
            {/* Callout lines */}
            <line x1="96" y1="124" x2="195" y2="86" stroke="#ef4444" strokeWidth="1.4" strokeDasharray="3 3" />
            <text x="200" y="82" fill="var(--color-ink)" fontFamily="sans-serif" fontSize="12" fontWeight="700">4 Red Dots (&ldquo;L&rdquo;)</text>
            <text x="200" y="98" fill="var(--color-ink-muted)" fontFamily="sans-serif" fontSize="11">Inside yellow highlight</text>
            <text x="200" y="113" fill="var(--color-ink-muted)" fontFamily="sans-serif" fontSize="11">(fakes spray pink noise)</text>

            <line x1="46" y1="135" x2="26" y2="206" stroke="var(--color-accent)" strokeWidth="1.4" strokeDasharray="3 3" />
            <text x="200" y="152" fill="var(--color-ink)" fontFamily="sans-serif" fontSize="12" fontWeight="700">4 Left Ring Bumps</text>
            <text x="200" y="168" fill="var(--color-ink-muted)" fontFamily="sans-serif" fontSize="11">Flat top, right &amp; bottom</text>
            <text x="200" y="183" fill="var(--color-ink-muted)" fontFamily="sans-serif" fontSize="11">Solid black ink pass</text>
            <text x="18" y="220" fill="var(--color-ink-faint)" fontFamily="monospace" fontSize="10">CAVEAT: RARE AUTHENTIC PRINTS HAVE FAINT RED DOTS</text>
          </g>

          {/* Right panel: T Test */}
          <g transform="translate(420, 22)">
            <rect width="376" height="236" rx="10" fill="var(--color-surface)" stroke="var(--color-border-strong)" />
            <text x="18" y="28" fill="var(--color-accent)" fontFamily="monospace" fontSize="11" fontWeight="700">CHECK B · THE &ldquo;T&rdquo; IN &ldquo;THE&rdquo; (30×–60×)</text>
            {/* Genuine T silhouette with straight left edge & serrated bottom */}
            <path
              d="M 48 64 L 154 64 L 154 88 L 146 84 L 138 90 L 130 84 L 122 90 L 116 86 L 116 178 L 108 172 L 100 180 L 92 172 L 86 178 L 86 88 L 78 84 L 70 90 L 62 84 L 54 90 L 48 86 Z"
              fill="var(--color-ink)"
            />
            {/* Highlight straight left stem */}
            <line x1="44" y1="64" x2="44" y2="88" stroke="var(--color-ok)" strokeWidth="3" />
            <line x1="82" y1="90" x2="82" y2="178" stroke="var(--color-ok)" strokeWidth="3" />
            {/* Highlight sawtooth bottom */}
            <line x1="86" y1="184" x2="118" y2="184" stroke="var(--color-accent)" strokeWidth="3" />

            <text x="178" y="86" fill="var(--color-ok)" fontFamily="sans-serif" fontSize="12" fontWeight="700">Dead-Straight Left Edge</text>
            <text x="178" y="102" fill="var(--color-ink-muted)" fontFamily="sans-serif" fontSize="11">Solid black ink with zero</text>
            <text x="178" y="117" fill="var(--color-ink-muted)" fontFamily="sans-serif" fontSize="11">rosette dot breakup.</text>

            <text x="178" y="152" fill="var(--color-accent)" fontFamily="sans-serif" fontSize="12" fontWeight="700">Bottom Sawtooth Teeth</text>
            <text x="178" y="168" fill="var(--color-ink-muted)" fontFamily="sans-serif" fontSize="11">Distinct serrated teeth</text>
            <text x="178" y="183" fill="var(--color-ink-muted)" fontFamily="sans-serif" fontSize="11">under bar &amp; stem base.</text>
            <text x="18" y="220" fill="var(--color-warning)" fontFamily="monospace" fontSize="10">REBACK GUARD: ALWAYS WEIGH VINTAGE (&lt;1.85g)</text>
          </g>
        </svg>
      </figure>
    );
  }

  if (kind === "slab-seam") {
    return (
      <figure className="my-6 overflow-hidden rounded-xl border border-border-subtle bg-surface p-4 sm:p-6">
        <figcaption className="mb-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-accent">
          <span>FORENSIC DIAGRAM 03 · GRADED SLAB SECURITY &amp; CRACKED-SEAM COMPARISON</span>
          <span className="text-ink-faint">CERT LOOKUP ALONE IS NEVER ENOUGH</span>
        </figcaption>
        <svg
          viewBox="0 0 820 270"
          className="h-auto w-full"
          role="img"
          aria-label="Comparison between a factory ultrasonically welded graded card slab with UV fugitive ink and a cracked-and-swapped slab with cloudy frosting and mismatched card scan"
        >
          <rect width="820" height="270" rx="10" fill="var(--color-page)" />

          {/* Left: Genuine Factory Slab */}
          <g transform="translate(24, 20)">
            <rect width="376" height="230" rx="10" fill="var(--color-surface)" stroke="var(--color-ok)" strokeWidth="1.5" />
            <text x="18" y="26" fill="var(--color-ok)" fontFamily="monospace" fontSize="11" fontWeight="700">GENUINE FACTORY-SEALED SLAB</text>
            {/* Slab outline */}
            <rect x="22" y="42" width="128" height="170" rx="8" fill="none" stroke="var(--color-ok)" strokeWidth="3" />
            <rect x="32" y="52" width="108" height="28" rx="3" fill="var(--color-surface-subtle)" stroke="var(--color-accent)" strokeWidth="1.5" />
            <text x="86" y="70" textAnchor="middle" fill="var(--color-accent)" fontFamily="monospace" fontSize="9">UV + HOLOGRAM</text>
            <rect x="36" y="90" width="100" height="110" rx="4" fill="var(--color-page)" stroke="var(--color-border-strong)" />
            <text x="86" y="148" textAnchor="middle" fill="var(--color-ink-muted)" fontFamily="monospace" fontSize="9">EXACT SCAN MATCH</text>

            <text x="168" y="64" fill="var(--color-ink)" fontFamily="sans-serif" fontSize="12" fontWeight="700">1. Clear Ultrasonic Weld</text>
            <text x="168" y="80" fill="var(--color-ink-muted)" fontFamily="sans-serif" fontSize="11">Smooth transparent perimeter</text>
            <text x="168" y="106" fill="var(--color-ink)" fontFamily="sans-serif" fontSize="12" fontWeight="700">2. 365nm UV + Tilt Holo</text>
            <text x="168" y="122" fill="var(--color-ink-muted)" fontFamily="sans-serif" fontSize="11">Fugitive logos + micro-print</text>
            <text x="168" y="148" fill="var(--color-ink)" fontFamily="sans-serif" fontSize="12" fontWeight="700">3. Pixel Cert Scan Match</text>
            <text x="168" y="164" fill="var(--color-ink-muted)" fontFamily="sans-serif" fontSize="11">Centering, dots &amp; holo swirl</text>
            <text x="168" y="179" fill="var(--color-ink-muted)" fontFamily="sans-serif" fontSize="11">match archived grader scan.</text>
            <text x="168" y="206" fill="var(--color-ok)" fontFamily="monospace" fontSize="10">ALL 3 LAYERS CONSISTENT</text>
          </g>

          {/* Right: Cracked/Swapped or Fake Slab */}
          <g transform="translate(420, 20)">
            <rect width="376" height="230" rx="10" fill="var(--color-surface)" stroke="var(--color-warning)" strokeWidth="1.5" />
            <text x="18" y="26" fill="var(--color-warning)" fontFamily="monospace" fontSize="11" fontWeight="700">CRACKED-SWAPPED / CLONED SLAB</text>
            {/* Slab outline with cloudy frosted seam */}
            <rect x="22" y="42" width="128" height="170" rx="8" fill="none" stroke="#f59e0b" strokeWidth="4" strokeDasharray="8 4" />
            <rect x="32" y="52" width="108" height="28" rx="3" fill="var(--color-surface-subtle)" stroke="var(--color-warning)" strokeWidth="1.2" />
            <text x="86" y="70" textAnchor="middle" fill="var(--color-warning)" fontFamily="monospace" fontSize="9">CLONED / REAL CERT</text>
            <rect x="38" y="92" width="96" height="106" rx="4" fill="var(--color-page)" stroke="var(--color-warning)" strokeDasharray="4 2" />
            <text x="86" y="140" textAnchor="middle" fill="var(--color-warning)" fontFamily="monospace" fontSize="9">SWAPPED / PROXY</text>
            <text x="86" y="155" textAnchor="middle" fill="var(--color-ink-faint)" fontFamily="monospace" fontSize="8.5">DIFFERENT CENTERING</text>

            <text x="168" y="64" fill="var(--color-warning)" fontFamily="sans-serif" fontSize="12" fontWeight="700">1. Chalky Seam Frosting</text>
            <text x="168" y="80" fill="var(--color-ink-muted)" fontFamily="sans-serif" fontSize="11">White crazing or glue beads</text>
            <text x="168" y="106" fill="var(--color-warning)" fontFamily="sans-serif" fontSize="12" fontWeight="700">2. Fake Label / Spoof QR</text>
            <text x="168" y="122" fill="var(--color-ink-muted)" fontFamily="sans-serif" fontSize="11">Wrong font, no UV, bad domain</text>
            <text x="168" y="148" fill="var(--color-warning)" fontFamily="sans-serif" fontSize="12" fontWeight="700">3. Scan Landmark Mismatch</text>
            <text x="168" y="164" fill="var(--color-ink-muted)" fontFamily="sans-serif" fontSize="11">Card inside does not match</text>
            <text x="168" y="179" fill="var(--color-ink-muted)" fontFamily="sans-serif" fontSize="11">archived Cert Scan defects.</text>
            <text x="168" y="206" fill="var(--color-warning)" fontFamily="monospace" fontSize="10">STOP · DO NOT BUY</text>
          </g>
        </svg>
      </figure>
    );
  }

  // kind === "modified-edge"
  return (
    <figure className="my-6 overflow-hidden rounded-xl border border-border-subtle bg-surface p-4 sm:p-6">
      <figcaption className="mb-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-accent">
        <span>FORENSIC DIAGRAM 04 · TRIMMED DIMENSIONS &amp; INKED-BORDER WICKING</span>
        <span className="text-ink-faint">ALTERED GENUINE CARDSTOCK</span>
      </figcaption>
      <svg
        viewBox="0 0 820 260"
        className="h-auto w-full"
        role="img"
        aria-label="Diagram comparing stacked flush card dimensions to spot 0.5mm edge trimming and edge-on loupe view showing Sharpie marker ink bleeding sideways into white paper fibers"
      >
        <rect width="820" height="260" rx="10" fill="var(--color-page)" />

        {/* Left: Trimming Stack Comparison */}
        <g transform="translate(24, 22)">
          <rect width="376" height="216" rx="10" fill="var(--color-surface)" stroke="var(--color-border-strong)" />
          <text x="18" y="28" fill="var(--color-accent)" fontFamily="monospace" fontSize="11" fontWeight="700">A · FLUSH STACK TRIM CHECK</text>
          {/* Reference card bottom */}
          <rect x="24" y="54" width="166" height="114" rx="8" fill="var(--color-surface-subtle)" stroke="var(--color-ok)" strokeWidth="2" />
          {/* Trimmed suspect card on top — visibly narrower on right */}
          <rect x="24" y="54" width="150" height="114" rx="6" fill="var(--color-page)" stroke="var(--color-warning)" strokeWidth="2" />
          {/* Gap highlight */}
          <rect x="174" y="56" width="14" height="110" fill="var(--color-warning)" opacity="0.28" />
          <text x="98" y="108" textAnchor="middle" fill="var(--color-ink)" fontFamily="monospace" fontSize="10.5">SUSPECT CARD</text>
          <text x="98" y="124" textAnchor="middle" fill="var(--color-warning)" fontFamily="monospace" fontSize="9.5">-0.3 to -1.0mm</text>

          <text x="206" y="76" fill="var(--color-ink)" fontFamily="sans-serif" fontSize="12" fontWeight="700">Stack Over Real Bulk</text>
          <text x="206" y="94" fill="var(--color-ink-muted)" fontFamily="sans-serif" fontSize="11">Use an authentic card</text>
          <text x="206" y="109" fill="var(--color-ink-muted)" fontFamily="sans-serif" fontSize="11">from the exact same era.</text>
          <text x="206" y="133" fill="var(--color-ink-muted)" fontFamily="sans-serif" fontSize="11">Check top/mid/bottom</text>
          <text x="206" y="148" fill="var(--color-ink-muted)" fontFamily="sans-serif" fontSize="11">width for taper cut.</text>
          <text x="18" y="198" fill="var(--color-warning)" fontFamily="monospace" fontSize="10">GRADER RESULT: N1 EVIDENCE OF TRIMMING</text>
        </g>

        {/* Right: Inked Border Wick Bleed */}
        <g transform="translate(420, 22)">
          <rect width="376" height="216" rx="10" fill="var(--color-surface)" stroke="var(--color-border-strong)" />
          <text x="18" y="28" fill="var(--color-warning)" fontFamily="monospace" fontSize="11" fontWeight="700">B · INKED BORDER EDGE-ON (30×)</text>
          {/* Genuine edge */}
          <text x="24" y="58" fill="var(--color-ok)" fontFamily="monospace" fontSize="10">FACTORY PRINTED EDGE (CLEAN WHITE PLIES)</text>
          <rect x="24" y="66" width="328" height="10" fill="#0f172a" />
          <rect x="24" y="76" width="328" height="12" fill="#f1f5f9" />
          <rect x="24" y="88" width="328" height="6" fill="#334155" />
          <rect x="24" y="94" width="328" height="12" fill="#f1f5f9" />

          {/* Inked edge with dark blotches bleeding into white ply */}
          <text x="24" y="132" fill="var(--color-warning)" fontFamily="monospace" fontSize="10">SHARPIE / MARKER TOUCH-UP (WICK BLEED)</text>
          <rect x="24" y="140" width="328" height="10" fill="#1e1b4b" />
          <rect x="24" y="150" width="328" height="12" fill="#f1f5f9" />
          <ellipse cx="95" cy="153" rx="22" ry="6" fill="#312e81" opacity="0.85" />
          <ellipse cx="195" cy="154" rx="34" ry="7" fill="#312e81" opacity="0.88" />
          <ellipse cx="290" cy="153" rx="18" ry="5" fill="#312e81" opacity="0.85" />
          <rect x="24" y="162" width="328" height="6" fill="#334155" />
          <rect x="24" y="168" width="328" height="12" fill="#f1f5f9" />
          <text x="18" y="200" fill="var(--color-accent)" fontFamily="monospace" fontSize="10">365nm UV + RAKING LIGHT SHOW PURPLE SHEEN</text>
        </g>
      </svg>
    </figure>
  );
}
