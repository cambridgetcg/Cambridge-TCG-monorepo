/**
 * Long-form editorial blog articles for Cambridge TCG (/blog and /blog/[slug]).
 *
 * Eight authoritative, collector-grade essays covering:
 *  1. Booster set hits, real pull-rate math, and singles vs sealed EV
 *  2. Forensic Pokémon counterfeit detection (modern & vintage)
 *  3. One Piece TCG Manga Rare authentication & Bandai micro-typography
 *  4. Magic: The Gathering Green Dot Test, 'T' Test, rosettes & rebacks
 *  5. Fake graded slabs, cracked-and-swapped cases & cloned certs
 *  6. Modified & altered cards: trimming, inked borders, heat pressing & forged stamps
 *  7. Sealed product scams: resealed boxes, pack weighing, CT scanning & dead-case dumping
 *  8. Cross-game authentication: Yu-Gi-Oh!, Disney Lorcana & Dragon Ball Fusion World
 *
 * Every article links to live Cambridge TCG tools, audited pull-rate rooms,
 * set hit dossiers, and the Content Creation Studio.
 */

import type { BlogArticle, BlogCategory } from "./types";

export const BLOG_CATEGORIES: readonly { id: BlogCategory | "all"; label: string }[] = [
  { id: "all", label: "All articles" },
  { id: "booster-hits", label: "Booster Set Hits" },
  { id: "pull-rates", label: "Pull Rates & EV" },
  { id: "authentication", label: "Fake Detection" },
  { id: "scam-forensics", label: "Scam Forensics" },
  { id: "expert-knowledge", label: "Expert Knowledge" },
];

export const BLOG_ARTICLES: readonly BlogArticle[] = [
  {
    slug: "booster-set-hits-pull-rates-complete-guide",
    title: "Booster Set Hits, Pull Rates & Expected Value: What Is Actually Inside Modern TCG Boxes",
    subtitle: "Separating official collation disclosures from community estimates across Pokémon, One Piece, Magic, Yu-Gi-Oh! and Lorcana.",
    category: "booster-hits",
    categoryLabel: "Booster Set Hits",
    gameSlug: "cross-game",
    gameLabel: "Cross-Game",
    publishedOn: "2026-12-11",
    reviewedOn: "2026-12-11",
    readingMinutes: 9,
    featured: true,
    heroPlateId: "booster-set-hits-vault",
    excerpt:
      "Most TCG publishers publish zero official pull probabilities. Here is how booster architecture, regional box floors, and specific-chase math actually work before you open a box.",
    keyTakeaways: [
      "Only two major publishers (Wizards of the Coast for MTG and Legend Story Studios for Flesh & Blood) publish systematic official pull ratios; Bandai, Pokémon, and Ravensburger publish none.",
      "Never compare per-box rates across regions blindly: an English One Piece box holds 288 cards (24 × 12) versus 144 cards (24 × 6) in Japan; English Pokémon boxes have no SR+ floor while sealed Japanese boxes reliably yield ≥1 SR+.",
      "Always divide tier odds by the number of cards sharing that tier: '1 in 80 packs for any SIR' translates to roughly '1 in 400+ packs' for one specific chase card.",
      "Rigid box/case floors create adverse selection on the secondary market — loose Japanese packs and loose One Piece boxes from heavy breakers carry severe 'dead product' risk.",
    ],
    sections: [
      {
        id: "disclosure-gap",
        heading: "The first rule of pull rates: almost nobody publishes them",
        paragraphs: [
          "Collectors routinely quote crisp-sounding ratios like '1 in 32 packs' or '1 per 4 cases' as though they were printed on the side of the box. In reality, three of the largest publishers in the industry — The Pokémon Company, Bandai (One Piece, Dragon Ball Fusion World, Digimon, Union Arena, Gundam), and Ravensburger (Disney Lorcana) — publish zero physical pack probabilities.",
          "Wizards of the Coast (Magic: The Gathering) and Legend Story Studios (Flesh and Blood) are the rare exceptions, publishing slot-by-slot collation tables in official articles (while still withholding exact denominators on serialized cards like '/500' chases). Everywhere else, every quoted number rests on community box-break tracking — and sample methodology matters enormously.",
        ],
        callout: {
          tone: "honesty",
          title: "Watch out for self-report selection bias",
          body: "Open polls where collectors self-report single packs systematically overstate hit rates — in r/Lorcana tracking, single-pack reports nearly doubled the true ~1% Enchanted rate observed in full sealed box/case breaks, because winners post their pulls while silent dud packs go unlogged.",
        },
      },
      {
        id: "tier-vs-specific",
        heading: "Any-tier odds vs specific chase-card odds",
        paragraphs: [
          "The single most common mistake in pack economics is confusing the probability of hitting ANY card in a rarity tier with the probability of pulling ONE SPECIFIC chase card. In Pokémon's Evolving Skies (SWSH07), any Alternate Art VMAX averages roughly 1 in 280–300 packs — steep enough on its own. Because six Alt-Art VMAX cards share that tier, pulling Umbreon VMAX #215 ('Moonbreon') averages roughly 1 in 1,666+ packs, or more than 45 English booster boxes.",
          "The same multiplier governs every modern set: in One Piece OP-16, carrying 3 Admiral Manga Rares plus 1 event Manga Rare means hitting a specific Admiral is roughly 3× harder than hitting any Manga Rare. In Pokémon's Mega Evolution era, Special Illustration Rares run ~1 in 80–101 packs overall (~1 in 400+ for a specific SIR), while top-tier Mega Hyper Rares sit near ~1 in 1,260 packs (~35 boxes).",
        ],
        bullets: [
          "Pokémon EN (SV → Mega): Double Rare ~1:5 · IR ~1:9 · UR ~1:12 · SIR ~1:80–101 · Mega Hyper Rare ~1:1,260 (TCGplayer 5,000-pack samples).",
          "One Piece TCG: EN 12-card boxes yield ~7–9 SR and ~2–3 major hits (SEC/Parallel/SP); Manga Rares average roughly 1 per 2–6 EN cases (12-box cartons) with wide variance.",
          "Magic Play Boosters (30-pack boxes since Feb 2025): Mythic ~1:7 (~4–6/box incl. wildcards), Special Guests 1.5%, Serialized <1% in Collector Boosters ONLY.",
          "Yu-Gi-Oh! TCG vs OCG: TCG guarantees 1 Super+ per 9-card pack (~2 Secrets/box); Japanese OCG 30-pack boxes run rigid collation (~6 Super / 3 Ultra / 2 Secret / 1 Ultimate).",
          "Disney Lorcana: Legendary ~18–19% per pack (~4–5/box); Enchanted ~1:96–100 packs (~22% of boxes, ~63% of 4-box cases); Set 9+ Iconic roughly ~1 per 15+ cases.",
        ],
      },
      {
        id: "regional-architecture",
        heading: "JP vs EN box architecture: why regional floors distort loose-pack markets",
        paragraphs: [
          "Japanese booster boxes across Pokémon, One Piece, and Yu-Gi-Oh! OCG are engineered around compact card counts and predictable per-box floors (such as ≥1 SR/SAR/UR per 30-pack Japanese Pokémon box, or rigid 6/3/2/1 foil ratios in Yu-Gi-Oh! OCG). English booster boxes typically pack far more cards per display (288 cards in EN One Piece vs 144 in JP; 360 playable cards in EN Pokémon vs 150 in regular JP boxes) with probabilistic variance rather than hard per-box floors.",
          "That structural difference creates an immediate buyer protection rule: in any product line with a hard box floor or predictable case ceiling, NEVER buy loose packs (or unverified loose boxes from high-volume case breakers) expecting clean pull odds. Once the guaranteed hit leaves the box or case, the leftover sealed packs are mathematically dead.",
        ],
      },
      {
        id: "ev-discipline",
        heading: "Singles vs sealed boxes: disciplined collector math",
        paragraphs: [
          "Use binomial odds before you rip. Even at a 1-in-80 SIR rate, opening an entire 36-pack English booster box gives you only a 36.4% chance of hitting ANY SIR — and less than a 9% chance of pulling a specific SIR from a 5-card SIR pool. To reach a 50% shot at a 1-in-400 chase takes 277 packs (~7.7 boxes); reaching 90% takes 920 packs (~25.5 boxes).",
          "Ripping packs is entertainment and shared community experience. Buying verified raw singles or inspected graded slabs is almost always the lower-cost path to owning a specific grail card — while factory-sealed displays appreciate based on long-term sealed scarcity rather than short-term opening EV.",
        ],
      },
    ],
    relatedSetSlugs: [
      "pokemon-evolving-skies",
      "pokemon-sv-and-mega-era-hits",
      "one-piece-booster-architecture",
      "magic-play-collector-boosters",
    ],
    relatedLinks: [
      { label: "Browse all Booster Set Hit Dossiers", href: "/blog/sets" },
      { label: "Run exact math in the Pull-Odds Calculator", href: "/tools/pull-odds" },
      { label: "Read the 13-Game Audited Pulls Room", href: "/pulls" },
      { label: "Create a Pull-Rate brief in Content Studio", href: "/blog/studio" },
    ],
    faqs: [
      {
        question: "Which TCG publishers officially publish pull rates?",
        answer: "Wizards of the Coast (Magic: The Gathering 'Collecting [Set]' articles) and Legend Story Studios (Flesh and Blood Collector's Centre) publish systematic official odds. Fantasy Flight Games (Star Wars Unlimited), Bushiroad, and Konami publish partial or occasional figures; The Pokémon Company, Bandai, and Ravensburger publish no physical pull probabilities.",
      },
      {
        question: "Is it cheaper to pull a chase card or buy it as a single?",
        answer: "Almost always cheaper to buy as a verified single. For a specific 1-in-400 chase card, reaching a 50% pull probability requires ~277 packs (~8 booster boxes) — far exceeding the single's secondary market price in nearly every modern set.",
      },
    ],
  },
  {
    slug: "how-to-spot-fake-pokemon-cards-forensic-guide",
    title: "How to Spot Fake Pokémon Cards: Cardstock Cores, Micro-Texture Fingerprints & Vintage Stamp Forensics",
    subtitle: "Non-destructive optical checks that expose everything from $2 glossy knockoffs to textured Moonbreon superfakes.",
    category: "authentication",
    categoryLabel: "Fake Detection",
    gameSlug: "pokemon",
    gameLabel: "Pokémon TCG",
    publishedOn: "2026-12-11",
    reviewedOn: "2026-12-11",
    readingMinutes: 8,
    featured: true,
    heroPlateId: "card-authentication-microscope",
    excerpt:
      "Stop trusting the phone flashlight test or destructive rip tests. Learn the five non-destructive forensic checks that catch modern textured SIR/VMAX fakes and vintage WOTC counterfeits.",
    keyTakeaways: [
      "Inspect the intact card edge under a 10x–30x loupe: English Pokémon cards show a crisp black ink core layer; Japanese cards show a thinner light-blue core. Never rip a card.",
      "Do NOT rely on a phone flashlight alone — authentic Japanese cards naturally transmit more light than English stock.",
      "Modern VMAX, Full Art, SIR/SAR, and Gold cards carry contour-matched concentric micro-etching — flat glossy prints or vertical rainbow oil-slick sheen are instant red flags.",
      "Vintage English 1st Edition Base Set holos (except Machamp) are ALWAYS Shadowless; static holo star patterns matching TCGplayer scans expose modern scanned proxies instantly.",
    ],
    sections: [
      {
        id: "cardstock-core",
        heading: "1. The non-destructive edge core check (why light & rip tests fail)",
        paragraphs: [
          "Genuine English Pokémon cards are laminated from two bright white paper outer plies bonded around a thin opaque black ink core layer. Hold any suspect raw card flat and inspect the cut side edge under a 10x–30x jeweler's loupe alongside a pack-fresh bulk card: the fine dark center seam is unmistakable and requires zero damage to the card.",
          "Avoid two viral myths: first, NEVER perform the 'rip test' or bend test — destructive checks ruin value and crease brittle vintage stock. Second, stop treating smartphone flashlight translucency as definitive proof on Japanese cards: authentic Japanese Pokémon cardstock uses a thinner light-blue-grey core that transmits noticeably more light than English cards.",
        ],
        diagram: "cardstock-core",
      },
      {
        id: "texture-and-holo",
        heading: "2. Contour-matched micro-etching vs vertical rainbow oil-slick",
        paragraphs: [
          "High-rarity modern Pokémon cards (Full Arts, VMAX, VSTAR, Special Illustration Rares, Hyper/Mega Hyper Rares) feature intricate etched surface relief that follows the artwork's anatomy. On Umbreon VMAX #215 ('Moonbreon'), fine concentric rings radiate smoothly around the full moon while separate linear texture traces the tiled rooftop. On Paldean Fates Mew ex #232 ('Bubble Mew'), shimmering micro-glitter borders frame crisp contour lines around the bubble.",
          "Mass-market counterfeits either omit texture completely (smooth plastic gloss) or emboss a crude uniform geometric grid that ignores the illustration. Watch especially for the classic counterfeit tell: a harsh vertical rainbow oil-slick beam cutting top-to-bottom across the card face.",
        ],
      },
      {
        id: "black-plate-typography",
        heading: "3. Separate black-plate ink, accents & back colour contrast",
        paragraphs: [
          "Official Pokémon presses print crisp black typography (card name, HP, attack rules, copyright) on a dedicated solid black ink plate AFTER the CMYK colour rosette background. Under a 20x–30x loupe, genuine black lettering has clean solid edges. Counterfeits printed from rasterized scans break black letters into fuzzy cyan/magenta/yellow dots.",
          "Check every occurrence of 'Pokémon' for the acute accent over the 'é' — missing accents ('Pokemon'), awkward Arial/Calibri font substitutions, and washed-out pale sky-blue or purple-tinted English card backs remain dead giveaways.",
        ],
      },
      {
        id: "vintage-and-static-scans",
        heading: "4. Vintage WOTC traps: static holo scans, Shadowless & POP 5 Gold Stars",
        paragraphs: [
          "Modern vintage counterfeits frequently print directly from TCGplayer's high-res stock photo onto holo foil. Pull up the card's TCGplayer listing on your phone and tilt the physical card under a lamp: if every cosmos star sits frozen in the exact same coordinates as the online scan, it is a static-scan proxy.",
          "Finally, memorize two golden vintage rules: (1) every genuine English Base Set 1st Edition holo except Machamp is Shadowless — a 1st Edition stamp on a shadowed English Base Set Charizard is either a fake card or a forged stamp; (2) English POP Series 5 Umbreon ★ and Espeon ★ are NON-HOLO cards by design.",
        ],
        callout: {
          tone: "warning",
          title: "Regional feature alert: Simplified Chinese micro-stamp",
          body: "Modern Simplified Chinese (S-CN) Pokémon hits are printed in Japan and legitimately carry a tiny debossed 'Pokémon' anti-counterfeit stamp in the bottom-left border — a real publisher security mark, not a fake tell.",
        },
      },
    ],
    relatedSetSlugs: [
      "pokemon-evolving-skies",
      "pokemon-sv-and-mega-era-hits",
      "pokemon-vintage-origins-grails",
    ],
    relatedAuthGames: ["pokemon"],
    relatedLinks: [
      { label: "Open the Pokémon Interactive Fake-Check Workbench", href: "/blog/authentication/pokemon" },
      { label: "Inspect Evolving Skies & Moonbreon Hit Dossier", href: "/blog/sets/pokemon-evolving-skies" },
      { label: "Read Condition & Grading Standards", href: "/guides/condition" },
    ],
    faqs: [
      {
        question: "Why do fake Pokémon cards often have a vertical rainbow shine?",
        answer: "Cheap counterfeit printers laminate a generic vertical diffraction film across the entire sheet rather than matching official diagonal/prismatic holofoil masking and contour-etched texture.",
      },
    ],
  },
  {
    slug: "how-to-spot-fake-one-piece-cards-manga-rares",
    title: "Authenticating One Piece TCG Cards: Manga Rares, Bandai Micro-Typography & Proxy Laundering",
    subtitle: "How to tell genuine Japanese-printed Bandai hits from convincing Etsy and AliExpress Manga Rare replicas.",
    category: "authentication",
    categoryLabel: "Fake Detection",
    gameSlug: "one-piece",
    gameLabel: "One Piece TCG",
    publishedOn: "2026-12-11",
    reviewedOn: "2026-12-11",
    readingMinutes: 7,
    featured: true,
    heroPlateId: "card-authentication-microscope",
    excerpt:
      "Because Bandai prints both English and Japanese One Piece cards in Japan on heavy rigid cardstock, authentic hits exhibit razor-sharp micro-typography and selective foil etching that proxy printers consistently botch.",
    keyTakeaways: [
      "Magnify `BANDAI MADE IN JAPAN` and `©EIICHIRO ODA/SHUEISHA` at 20x–30x: genuine solid-plate letters stay razor-crisp, while counterfeits blur or merge the `AI` in `BANDAI`.",
      "Check the subtle clear embossed `ONE PIECE CARD GAME` stamp on the bottom-left border of OP-05+ Alt Arts, SPs, and Manga Rares — remembering that OP-01 through OP-04 did NOT carry this stamp.",
      "Weigh raw Manga Rares on a 0.01g scale: authentic Bandai textured cardstock is noticeably rigid (~0.33–0.35mm) and weighs ~2.00–2.15g.",
      "Compare Leader backs (red frame) to Leaders and Character backs (navy compass) to Characters for crisp fine latitude ticks and colour balance.",
    ],
    sections: [
      {
        id: "proxy-laundering",
        heading: "Why One Piece Manga Rares are a prime proxy-laundering target",
        paragraphs: [
          "One Piece TCG's top Comic Parallels — OP-01 Shanks, OP-05 Gear 5 Luffy, OP-09 Four Emperors, and OP-16's three Admiral Manga Rares — carry severe carton scarcity (~1 per 2–6 EN cases) and four-figure prices. That spread fueled an explosion of $10–$30 'custom/proxy' Manga Rares sold openly as art pieces on overseas marketplaces, which bad actors promptly re-list as authentic raw hits or tuck inside counterfeit PSA 10 / BGS Black Label slabs.",
          "Fortunately, Bandai manufactures BOTH English and Japanese One Piece cards in Japan to tight industrial tolerances. Unlike multi-factory US prints where messy registration can pass as 'bad QC', sloppy ink or soft texture on a One Piece hit is an immediate warning sign.",
        ],
      },
      {
        id: "bandai-microtext",
        heading: "The 30x Loupe Micro-Typography Test (`BANDAI MADE IN JAPAN`)",
        paragraphs: [
          "The fastest decisive check sits along the bottom-right margin. Place a guaranteed pack-pulled bulk card directly next to the suspect Manga Rare under a 20x–30x triplet loupe and compare `©EIICHIRO ODA/SHUEISHA ©E.O./S., T.A.` and `BANDAI MADE IN JAPAN` letter by letter.",
          "Authentic Bandai plates render every micro-letter with unbroken crisp white/black edges and clean spacing between every glyph. On high-end proxies printed from digital scans, watch closely for the `AI` in `BANDAI` blurring together, irregular stroke weight on the `©` circles, or colourful CMYK halftone dots bleeding inside the tiny letters.",
        ],
      },
      {
        id: "embossed-stamp-and-panels",
        heading: "OP-05+ Embossed Security Stamp & Multi-Layer Manga Etching",
        paragraphs: [
          "Starting in the OP-05 era, Bandai added a subtle, precision-pressed clear `ONE PIECE CARD GAME` embossed stamp near the bottom-left border of high-rarity parallels and Manga Rares. Tilt the card at 35° under directional light: the authentic stamp snaps cleanly into focus with zero ink halo, whereas counterfeits either omit it, print a blurry white imitation, or press a rough crooked dent.",
          "Across the artwork itself, genuine Manga Rares combine razor-sharp black-and-white halftone comic panels in the background with selective raised relief lining the foreground character, power badge, and speech-bubble framing. Counterfeits lose sharp contrast in the background manga panels and wash the entire surface in uniform metallic rainbow glare.",
        ],
        callout: {
          tone: "insight",
          title: "Era exception: OP-01 through OP-04 have NO bottom-left embossed stamp",
          body: "Do not reject an authentic Romance Dawn (OP-01) Shanks, Paramount War (OP-02) Ace, Pillars of Strength (OP-03) Sogeking, or Kingdoms of Intrigue (OP-04) Sabo for lacking the embossed bottom-left stamp — Bandai introduced that mark in OP-05.",
        },
      },
      {
        id: "weight-and-back",
        heading: "Cardstock weight (~2.0g), pre-errata text & compass back detail",
        paragraphs: [
          "Bandai stock is noticeably thicker (~0.33–0.35mm) and stiffer than Pokémon or MTG stock, weighing ~1.95–2.15g for textured parallels. Thin ~1.7g proxy stock fails a pocket scale test immediately. On the reverse, check the fine golden latitude lines and degree ticks inside the compass rose against a real card of the same card type (Character navy back vs Leader red-framed back).",
        ],
      },
    ],
    relatedSetSlugs: ["one-piece-booster-architecture"],
    relatedAuthGames: ["one-piece"],
    relatedLinks: [
      { label: "Open One Piece Authentication Manual & Checklist", href: "/blog/authentication/one-piece" },
      { label: "Explore One Piece Booster Hit & Carton Architecture", href: "/blog/sets/one-piece-booster-architecture" },
      { label: "Check Fake Slab & Cloned Cert Forensics", href: "/blog/scams" },
    ],
    faqs: [
      {
        question: "How do I tell if a One Piece Gear 5 Luffy Manga Rare (OP05-119) is real?",
        answer: "Verify four things together: (1) razor-sharp `BANDAI MADE IN JAPAN` micro-text under a 30x loupe with clean `A` and `I` separation, (2) the subtle clear embossed `ONE PIECE CARD GAME` stamp on the bottom-left border, (3) crisp comic-panel background detail with selective raised foreground texture, and (4) ~2.0–2.15g rigid Bandai cardstock weight (or pixel-for-pixel Cert Scan matching if slabbed).",
      },
    ],
  },
  {
    slug: "mtg-green-dot-test-t-test-rebacks",
    title: "Magic: The Gathering Authentication: The Green Dot Test, the 'T' Test, Rosette Layers & Rebacks",
    subtitle: "The gold-standard 30x loupe workflow for Reserve List staples, Dual Lands, Modern chases, and multi-factory modern foils.",
    category: "authentication",
    categoryLabel: "Fake Detection",
    gameSlug: "magic",
    gameLabel: "Magic: The Gathering",
    publishedOn: "2026-12-11",
    reviewedOn: "2026-12-11",
    readingMinutes: 8,
    heroPlateId: "card-authentication-microscope",
    excerpt:
      "Why modern US, Belgian, and Japanese WotC print facilities broke old 'feel and UV' myths — and why the Green Dot Test, 'T' Test, black-layer separation, and reback weight checks remain the gold standard.",
    keyTakeaways: [
      "Run BOTH the Green Dot Test (4 red dots in an 'L' inside the yellow highlight + 4 crisp bumps on the left edge of the solid black ring) AND the 'T' Test (dead-straight left stroke + serrated sawtooth bottom edge on the 'T' in 'The').",
      "Never fail a modern Magic card solely on gloss, slipperiness, or UV glow — legitimate US, Belgian, and Japanese WotC print runs look and feel noticeably different.",
      "Always check separate solid black-plate ink on front rules text, borders, and expansion symbols — flattened CMYK rosette black text means a scan fake.",
      "On Alpha/Beta Reserve List cards, a passing back alone isn't enough: weigh (>1.95g) and loupe-check edges for rebacked Collector's Edition cards!",
    ],
    sections: [
      {
        id: "green-dot-and-t",
        heading: "1. The dynamic duo: Green Dot Test + 'T' Test at 30x–60x",
        paragraphs: [
          "Every standard-backed Magic: The Gathering card printed since 1993 shares the same master back-plate screen geometry. Under a 30x–60x triplet loupe, examine two tiny landmarks on the card back: the green mana orb (bottom center-right) and the capital letter 'T' in 'The' ('The Gathering').",
          "Inside the green mana orb, look at two separate details: first, the crisp solid-black outline circle shows four subtle outer 'teeth/bumps' along its left arc while remaining flat along the top, right, and bottom. Second, inside the pale yellow crescent highlight sit four tiny red/magenta ink dots arranged in a subtle 'L' shape. On counterfeits, the yellow zone is either flooded with scattered red/pink confetti dots or completely lacks crisp black-ring edge geometry.",
          "Next, move to the 'T' in 'The': the left vertical edge of the 'T' MUST be razor-straight solid black, while the bottom edge of the crossbar and stem displays regular sawtooth teeth. Because counterfeiters rasterize the whole card back into a single CMYK screen, fake 'T' letters show blurry jagged bleeding along ALL sides — including the left vertical edge.",
        ],
        diagram: "mtg-green-dot",
      },
      {
        id: "front-black-plate-and-holostamp",
        heading: "2. Front black-plate separation & 2015+ holofoil security stamp",
        paragraphs: [
          "Because double-faced cards (DFCs) lack a standard Magic back — and because rebacks glue a fake/CE front onto a genuine back — never stop at back checks. Inspect the card's front title, rules text, mana symbols, and set expansion symbol at 30x: genuine black ink prints on an independent final plate sitting solidly ABOVE the coloured CMYK rosette background.",
          "On post-2015 Rares and Mythics, tilt the bottom-center oval holofoil stamp under magnification: it must sit flush with the cardstock (never a raised peelable sticker) and alternate cleanly between the Planeswalker symbol and tiny mana symbols.",
        ],
      },
      {
        id: "rebacks-and-multi-factory",
        heading: "3. Catching Collector's Edition rebacks & avoiding multi-factory false positives",
        paragraphs: [
          "A 'reback' is one of the nastiest vintage scams in Magic: a fraudster sands down a genuine gold-bordered Collector's Edition (CE/ICE) Dual Land or Power 9 card, trims/rounds its square corners, and glues the authentic face onto the sanded back of a $0.10 Beta common. The back passes the Green Dot and 'T' tests cleanly — until you weigh the card (~1.95–2.20g vs normal ~1.75g), inspect the edge at 30x for a glue seam, and compare corner curvature against a real Beta card.",
          "Conversely, avoid false positives on modern cards: Wizards prints cards across US (Texas), Belgian (Turnhout), and Japanese (Kobe) facilities. Japanese Booster Fun cards feel smoother and satin-coated; Belgian cards run richer blacks. Always let 30x plate forensics overrule subjective 'feel'.",
        ],
        callout: {
          tone: "honesty",
          title: "Rare authentic exceptions to keep in mind",
          body: "Certain authentic 1990s runs (like Alternate 4th Edition and select Urza's Saga prints) can show unusually faint red dots or different UV brightness. Confirm across at least three independent checks (black ring bumps, 'T' test, front black-plate ink, weight) before judging.",
        },
      },
    ],
    relatedSetSlugs: ["magic-play-collector-boosters"],
    relatedAuthGames: ["magic"],
    relatedLinks: [
      { label: "Open MTG Authentication Manual & Checklist", href: "/blog/authentication/magic" },
      { label: "Read Modified & Rebacked Card Forensics", href: "/blog/modified-cards-trimmed-inked-pressed-restored" },
      { label: "Explore MTG Play & Collector Booster Odds", href: "/blog/sets/magic-play-collector-boosters" },
    ],
    faqs: [
      {
        question: "Does a passing Green Dot Test guarantee a Magic card is real?",
        answer: "Almost always on modern cards, but NEVER alone on expensive Alpha/Beta Reserve List cards — a rebacked Collector's Edition card uses a real Beta back and will pass the Green Dot Test while failing weight (>1.95g), edge-seam loupe, and corner-radius checks.",
      },
    ],
  },
  {
    slug: "fake-slabs-cracked-cases-cloned-certs",
    title: "Fake Graded Slabs, Cracked-and-Swapped Cases & Cloned Certs: How Slab Scams Work and How to Catch Them",
    subtitle: "Why typing a cert number into PSA or CGC's database is only step one — and how to inspect ultrasonic welds, UV ink, and Cert Scans.",
    category: "scam-forensics",
    categoryLabel: "Scam Forensics",
    gameSlug: "cross-game",
    gameLabel: "Cross-Game",
    publishedOn: "2026-12-11",
    reviewedOn: "2026-12-11",
    readingMinutes: 9,
    featured: true,
    heroPlateId: "graded-slab-forensics",
    excerpt:
      "A graded plastic case used to mean instant peace of mind. Today, cloned cert numbers, replica acrylic shells, spoofed QR phishing sites, and cracked-and-swapped genuine slabs demand a five-point physical inspection.",
    keyTakeaways: [
      "A passing cert-number lookup NEVER proves a slab is real — counterfeiters scrape real PSA/CGC cert numbers straight from live auctions.",
      "Check PSA physical security first: dual-tone Lighthouse hologram tilt, 365nm UV fugitive-ink logos on the top red strip & reverse, micro-printed 'PSA' border hairlines, and the bottom-right molded 'PSA' corner mark.",
      "To catch 'cracked & swapped' genuine slabs (where the label and UV ink are 100% real!), inspect all four perimeter edges under angled LED light for chalky white glue frosting AND match the card pixel-for-pixel to the official archived Cert Scan.",
      "Never tap a slab QR code blindly — type `psacard.com/cert` or `cgccards.com/certlookup` manually to defeat spoofed phishing domains.",
    ],
    sections: [
      {
        id: "three-slab-scams",
        heading: "The three distinct types of graded slab fraud",
        paragraphs: [
          "Collectors often lump every slab scam under 'fake slab', missing the critical difference between three very different attacks — each of which defeats a different shortcut check:",
        ],
        bullets: [
          "1. Full Counterfeit Slabs: Replica acrylic shell + printed fake label bearing a real cert number copied from online sales + counterfeit card inside. Defeated by UV 365nm fugitive ink, Lighthouse hologram tilt, label typography, micro-printing, and mold marks.",
          "2. Cracked & Swapped Genuine Slabs ('Slab Harvesting'): A real PSA 10 slab is pried open along its ultrasonic weld seam, the real PSA 10 card is removed, and a proxy or damaged raw PSA 6 copy is glued inside the genuine shell. The label, UV ink, and hologram are 100% REAL! Defeated ONLY by inspecting perimeter seam frosting/glue AND matching the physical card against the official archived Cert Scan.",
          "3. Spoofed QR Phishing Labels: A fake slab carries a custom QR code redirecting your phone browser to a lookalike domain (such as `psacard-verify[.]net`) displaying a fake green 'Verified Authentic' screen. Defeated by always typing the grading house's canonical URL manually.",
        ],
        diagram: "slab-seam",
      },
      {
        id: "psa-bgs-cgc-tag-checks",
        heading: "Forensic checks across PSA, BGS, CGC and TAG",
        paragraphs: [
          "On modern PSA Lighthouse slabs, sweep a 365nm UV torch across the red top border and reverse label — crisp hidden `PSA` logos glow unmistakably. Under a 10x loupe, the thin red border lines resolve into continuous micro-printed `PSA` text rather than solid ink. Check the font geometry closely: counterfeit labels frequently botch the shape of the `G` (adding or misplacing the tail), thicken the `2`, or use uneven kerning in `GEM MT 10`.",
          "On BGS (Beckett) slabs — especially ultra-expensive Black Label 10s — confirm the card sits snugly inside Beckett's clear archival inner Mylar sleeve and verify true metallic reflective gold/silver/black label foil rather than flat printed yellow ink. On CGC and TAG slabs, inspect the ultra-clear acrylic perimeter welds and match every border ratio and micro-flaw directly against the high-res archived front/back imaging.",
        ],
      },
      {
        id: "cert-scan-pixel-match",
        heading: "The decisive step: pixel-for-pixel Cert Scan fingerprinting",
        paragraphs: [
          "Every physical trading card has a unique fingerprint even at Gem Mint 10: tiny left/right and top/bottom centering nuances, exact cut corners, vintage holo star/swirl coordinates, or a microscopic white factory speck on the back. Open the grading company's official Cert Scan on your screen and match at least THREE physical landmarks on the card inside the slab to the archived photograph.",
          "If the archived PSA scan shows a holo swirl above Charizard's wing or 52/48 left-right centering, and the card sitting inside the slab shows no swirl or 45/55 centering, STOP IMMEDIATELY — you are looking at either a cloned cert or a cracked-and-swapped slab.",
        ],
        callout: {
          tone: "warning",
          title: "Beware 'covered cert' listings and deactivated certs",
          body: "Always verify whether PSA has flagged a cert number as Deactivated/Compromised due to cloning. If an online seller refuses to share a high-res photo of the slab front, back, and cert number on a £200+ card, walk away.",
        },
      },
    ],
    relatedAuthGames: ["pokemon", "one-piece", "magic"],
    relatedLinks: [
      { label: "Explore Full 12-Vector Scam Forensics & Grader Matrix", href: "/blog/scams" },
      { label: "Run the Interactive Slab Triage Checklist", href: "/blog/scams#triage-workbench" },
      { label: "Calculate Real Grading Breakeven ROI", href: "/tools/grading-roi" },
    ],
    faqs: [
      {
        question: "Can a fake PSA slab pass a cert number lookup on psacard.com?",
        answer: "Yes — almost all modern fake slabs copy a real cert number from an authentic online listing so that a quick text lookup appears clean. Always inspect UV fugitive ink, Lighthouse hologram shift, ultrasonic seam clarity, and pixel-for-pixel Cert Scan matching.",
      },
      {
        question: "What does a cracked-and-resealed slab look like?",
        answer: "Prying an ultrasonic acrylic weld creates chalky white frosting, cloudy crazing lines, uneven seam ledges, or shiny cyanoacrylate glue residue along the perimeter edges — visible immediately when shining a bright LED light diagonally along the slab edge.",
      },
    ],
  },
  {
    slug: "modified-cards-trimmed-inked-pressed-restored",
    title: "Modified & Altered TCG Cards: Detecting Trimmed Edges, Inked Borders, Pressed Creases & Fake Stamps",
    subtitle: "Why real cardboard can still be a scam — and how to spot hidden trimming, Sharpie touch-ups, heat pressing, and forged stamps before buying raw.",
    category: "scam-forensics",
    categoryLabel: "Scam Forensics",
    gameSlug: "cross-game",
    gameLabel: "Cross-Game",
    publishedOn: "2026-12-11",
    reviewedOn: "2026-12-11",
    readingMinutes: 8,
    heroPlateId: "scam-detection-workbench",
    excerpt:
      "Some of the costliest mistakes in collecting involve 100% genuine cards that were secretly trimmed, inked, chemically polished, heat-pressed, or stamped — rendering them ungradable and worth a fraction of Near Mint.",
    keyTakeaways: [
      "Trimmed cards are caught by stacking flush against a guaranteed authentic pack-fresh card from the same set/era and checking width/height taper with a digital caliper.",
      "Inked/re-coloured borders bleed sideways into the cut white paper edge (visible edge-on at 10x–30x) and react distinctly under 365nm UV light and low-angle raking light.",
      "Heat-pressed creases and chemical 'card cleaner' polishes leave telltale flat gloss halos, crushed foil texture, and faint fiber-break lines at a 15° pinpoint LED angle.",
      "Forged 1st Edition / Staff / Prerelease stamps sit glossy on top of the clear coat or violate print-run rules (e.g. a 1st Edition stamp on a shadowed English Base Set card).",
    ],
    sections: [
      {
        id: "trimming-mechanics",
        heading: "1. Trimmed cards: micro-shaving borders to fake Mint corners",
        paragraphs: [
          "Grading multipliers between a PSA 7 and a PSA 10 create a perverse incentive to shave 0.2mm–1.0mm off frayed vintage borders using rotary cutters. To the casual eye, a trimmed card looks astonishingly sharp — bright clean edges, zero whitening, razor-crisp corners.",
          "To catch trimming, NEVER inspect a vintage raw card in isolation. Stack it directly flush on top of a guaranteed pack-fresh bulk card from the exact same set and era: even a 0.3mm slice exposes an unmistakable step along the edge. Measure top, middle, and bottom width with a Vernier caliper (detecting slight wedge taper) and check the cut profile under a 30x loupe for missing factory die-cut micro-bevel.",
        ],
        diagram: "modified-edge",
      },
      {
        id: "inked-borders",
        heading: "2. Inked borders: Sharpie & marker hiding edgewear",
        paragraphs: [
          "Black-bordered Magic Alpha/Beta/Revised cards, One Piece black borders, and dark-navy Pokémon backs are frequently 'touched up' with black or blue permanent marker to mask white edgewear in flat listing photos.",
          "Inspecting the card EDGE-ON under a 10x–30x loupe exposes inking instantly: factory ink sits strictly on the printed top sheet, leaving the exposed white outer paper plies clean and distinct from the dark core. Liquid marker wicks sideways into the porous cut paper edge, leaving dark blotches along the white edge fiber. Sweep a 365nm UV torch and tilt under raking light — permanent marker shows a telltale purplish/bronze glossy sheen against matte factory ink.",
        ],
      },
      {
        id: "pressing-and-polishing",
        heading: "3. Heat-pressing, humidifying & chemical 'card restoration kits'",
        paragraphs: [
          "Viral 'card restoration' tutorials market waxes, acrylic polishes, humidifiers, and heat presses claiming to erase binder dents and holo scratches before grading submission. In practice, every major grading house screens for chemical surface residues, unnatural gloss uniformity, and crushed paper fibers — returning treated cards ungraded as 'Altered / Evidence of Restoration'.",
          "Inspect raw grading candidates outside their sleeves at a sharp 15° angle under a single bright pinpoint LED bulb. Pressed-out creases leave a subtle ghost line where the underlying paper fibers snapped even though the card now sits flat; chemical polishes leave an unnaturally slick sheen or softened micro-etching texture.",
        ],
      },
      {
        id: "forged-stamps-and-rebacks",
        heading: "4. Counterfeit stamps & rebacks",
        paragraphs: [
          "Adding a forged '1st Edition', 'Prerelease', or 'STAFF' stamp onto an authentic Unlimited card creates a card whose cardstock, rosette, and back pass every standard authentication test. Always verify stamp era consistency (e.g., English Base Set 1st Edition MUST be Shadowless except Machamp), check stamp alignment against archived PSA scans, and inspect whether the stamp ink sits unnaturally glossy ON TOP of the factory clear coat.",
        ],
      },
    ],
    relatedSetSlugs: ["pokemon-vintage-origins-grails"],
    relatedAuthGames: ["pokemon", "magic"],
    relatedLinks: [
      { label: "Read the Full Scam Forensics Encyclopedia", href: "/blog/scams" },
      { label: "Use the Printable Condition & Border Ratio Checklist", href: "/guides/condition/checklist" },
      { label: "Open the Condition & Grading Standards Guide", href: "/guides/condition" },
    ],
    faqs: [
      {
        question: "Will PSA, BGS, or CGC grade a card cleaned with polish or wax?",
        answer: "No. Major grading companies treat chemical polishes, waxes, ink touch-ups, edge trimming, and undisclosed surface alterations as restoration/alteration and reject the card ungraded (e.g., PSA N1–N9 codes) while retaining the grading fee.",
      },
    ],
  },
  {
    slug: "sealed-tcg-scams-resealed-boxes-dead-packs-ct-scanning",
    title: "Sealed Product Scams: Resealed Booster Boxes, Weighed & CT-Scanned Packs, and Dead-Case Dumping",
    subtitle: "How modern sealed fraud operates both by breaking seals and without ever opening a single wrapper.",
    category: "scam-forensics",
    categoryLabel: "Scam Forensics",
    gameSlug: "cross-game",
    gameLabel: "Cross-Game",
    publishedOn: "2026-12-11",
    reviewedOn: "2026-12-11",
    readingMinutes: 8,
    heroPlateId: "scam-detection-workbench",
    excerpt:
      "Shrink wrap alone does not mean safe. From heat-gun resealed boxes and fake specialty displays to pack weighing, metal detection, industrial CT scanning, and dead-box dumping, here is how to buy sealed TCG product intelligently.",
    keyTakeaways: [
      "Verify that the sealed product format actually exists — English Pokémon specialty sets (151, Paldean Fates, Prismatic Evolutions) NEVER shipped in 36-pack booster boxes.",
      "Inspect shrink-wrap seams, logo size/ink, tear strips, and cardboard bottom glue seams before opening — and film an uncut unboxing video for expensive online orders.",
      "Even 100% factory-sealed packs can be 'dead': vintage WOTC packs can be weighed to 0.01g (or CT-scanned), loose Japanese Pokémon packs are routinely leftovers after a box's guaranteed SR/SAR was pulled, and loose One Piece boxes can be dead leftovers from a 12-box case.",
      "Treat unverified online 'mystery bags' and off-camera live breaks with extreme skepticism — inflated PSA-10 comp claims routinely disguise near-zero expected value.",
    ],
    sections: [
      {
        id: "resealed-boxes-and-packs",
        heading: "1. Breaking the seal: resealed boxes & tampered foil packs",
        paragraphs: [
          "Classic sealed tampering slices open factory booster boxes along the bottom flap or unwraps them cleanly, swaps out the booster packs (or extracts the holos and fills the packs with bulk), and re-applies heat-gun shrink wrap. Telltale signs include thick puckered plastic seams, loose baggy film, missing or strangely sized Poké Ball logos (missing the `®` symbol), brittle crunchy PVC instead of soft factory polyolefin wrap, and glossy hot-glue beads underneath the cardboard bottom flaps.",
          "On loose foil packs, check the top and bottom crimps carefully: factory crimps have uniform pressure ridges (horizontal vs vertical depending on the game and era). Resealed packs often show faint glue residue peeking inside the crimp flap, misaligned double-crimps, tiny heat-burn blisters, or cards inserted upside-down / missing the era's code card.",
        ],
      },
      {
        id: "non-invasive-screening",
        heading: "2. The invisible scam: weighing, metal-detecting & CT scanning",
        paragraphs: [
          "Modern fraud doesn't even require opening a wrapper. On vintage WOTC Pokémon packs (and select Japanese/unpadded sets), holofoil adds measurable mass (~0.2–0.5g), letting sellers separate 'heavy' holo packs from 'light' non-holo packs using a £15 pocket scale. Sensitive handheld metal detectors have likewise been documented flagging metallic foil layers inside select Japanese booster packs.",
          "At the ultra-high-end vintage tier (Base Set 1st Edition, Skyridge, Neo boxes & packs), industrial computed tomography (CT) scanners can now resolve exact foil densities and card artwork inside completely unopened packs without leaving a mark. For multi-thousand-pound vintage packs, verified provenance (such as direct sealed-case box breaks) is no longer optional.",
        ],
      },
      {
        id: "dead-box-and-dead-pack-dumping",
        heading: "3. Collation exploitation: dead JP packs & dead One Piece boxes",
        paragraphs: [
          "Even without scales or scanners, box collation hands bad actors an easy edge. A sealed 30-pack Japanese Pokémon box reliably contains 1 SR/SAR/UR hit; a sealed 12-box One Piece case clusters SPs, Treasure Rares, and Manga Rares across the carton. A seller opens packs from a box until the hit drops on pack 8 — and sells the remaining 22 factory-sealed packs individually online as 'brand new unsearched packs'.",
          "The defence is structural: buy factory-sealed boxes (never loose individual packs) for Japanese Pokémon, Yu-Gi-Oh! OCG, and Bandai games, and source loose boxes from trusted brick-and-mortar game stores rather than anonymous high-volume online case breakers.",
        ],
        callout: {
          tone: "insight",
          title: "Product-existence sanity check",
          body: "Pokémon specialty sets (Crown Zenith, 151, Paldean Fates, Shrouded Fable, Prismatic Evolutions) are sold ONLY in Elite Trainer Boxes, Booster Bundles (6 packs), Tins, and Collection Boxes — never in 36-pack English booster displays. Any '36-Pack English 151 Booster Box' is 100% counterfeit.",
        },
      },
      {
        id: "live-breaks-and-return-swaps",
        heading: "4. Marketplace traps: mystery bags, off-platform payments & seller return-swaps",
        paragraphs: [
          "Finally, protect both sides of online transactions. Buyers should reject off-platform payment requests (PayPal Friends & Family, crypto, bank wire to strangers), verify live-break streams stay continuously on-camera, and ignore mystery packs lacking verifiable seeded checklists. Sellers shipping £150+ cards should photograph centering, corner micro-defects, and cert numbers clearly and record continuous packing footage to defend against buyer return-swap fraud.",
        ],
      },
    ],
    relatedSetSlugs: ["pokemon-sv-and-mega-era-hits", "one-piece-booster-architecture"],
    relatedLinks: [
      { label: "Open the Complete 12-Vector Scam Encyclopedia", href: "/blog/scams" },
      { label: "Calculate UK/EU Import Costs When Ordering Sealed from Japan", href: "/tools/import-calculator" },
      { label: "Read the Buying from Japan Proxy Guide", href: "/guides/from-japan" },
    ],
    faqs: [
      {
        question: "Can modern English Pokémon Scarlet & Violet packs be weighed?",
        answer: "Standard EN Scarlet & Violet / Mega packs contain 3 guaranteed foils plus variable-weight code cards designed to neutralize simple gram-scale weighing, though anomalies and god-pack weight outliers still surface occasionally. By contrast, vintage WOTC packs and many loose Japanese packs remain highly vulnerable to weighing or box-mapping.",
      },
    ],
  },
  {
    slug: "yugioh-lorcana-dragon-ball-authentication-guide",
    title: "Cross-Game Authentication: Yu-Gi-Oh! Eye of Anubis, Lorcana Quill Nibs & Dragon Ball Foil Forensics",
    subtitle: "Game-specific micro-details that expose counterfeits across Konami, Ravensburger, and Bandai's Dragon Ball lines.",
    category: "authentication",
    categoryLabel: "Fake Detection",
    gameSlug: "cross-game",
    gameLabel: "Yu-Gi-Oh! · Lorcana · Dragon Ball",
    publishedOn: "2026-12-11",
    reviewedOn: "2026-12-11",
    readingMinutes: 7,
    heroPlateId: "card-authentication-microscope",
    excerpt:
      "Every TCG publisher uses a distinct printing toolkit. Here are the high-signal optical checks for Yu-Gi-Oh!, Disney Lorcana, and Dragon Ball Super — plus regional print differences you should never mistake for fakes.",
    keyTakeaways: [
      "Yu-Gi-Oh!: verify 59×86mm Japanese small dimensions, flush Gold (1st Ed) vs Silver (Unlimited) Eye of Anubis micro-text stamp, era-matching copyright (`©1996` vs `©2020 Studio Dice`), and QCSR 25th text-box watermark.",
      "Disney Lorcana: magnify the bottom-left artist quill nib (crisp split tip vs counterfeit blunt blob), the inkwell swirl filigree around the cost hexagon, and Set 9+ Iconic 3D hot-stamp lore stars.",
      "Dragon Ball Super (Fusion World & Masters): inspect heavy ~2.0g Japanese Bandai cardstock, recessed metallic gold-foil stamping contrast, and razor-sharp `BANDAI MADE IN JAPAN` micro-text.",
      "Know authentic regional quirks: European Yu-Gi-Oh! prints naturally run darker ink than NA prints; First Chapter Lorcana booster boxes shipped without plastic shrink wrap.",
    ],
    sections: [
      {
        id: "yugioh-checks",
        heading: "1. Yu-Gi-Oh!: Eye of Anubis, 59×86mm cut & 2002 vs 2023 reprint traps",
        paragraphs: [
          "Authentic Yu-Gi-Oh! cards are cut to Japanese small dimensions (59mm × 86mm), immediately exposing sloppy 63×88mm poker-sized fakes. Under a 10x–30x loupe, the bottom-right square Eye of Anubis holofoil stamp must sit flush in the paper and alternate cleanly between the Eye of Anubis and crisp `YU-GI-OH!` micro-text — GOLD for 1st Edition/Limited Edition and SILVER for Unlimited.",
          "Watch out for two classic traps: (1) 2023 25th Anniversary reprints of Legend of Blue Eyes (LOB) and Metal Raiders (MRD) carry `©2020 Studio Dice/SHUEISHA, TV TOKYO, KONAMI` rather than `©1996 KAZUKI TAKAHASHI` — verify copyright before paying 2002 vintage prices; (2) Asian-English (AE) prints carry OCG backs and are not legal in Western TCG tournaments.",
        ],
      },
      {
        id: "lorcana-checks",
        heading: "2. Disney Lorcana: the Artist Quill Nib & Inkwell Swirl tests",
        paragraphs: [
          "First Chapter Enchanteds (especially Elsa – Spirit of Winter #207/204) saw a wave of surprisingly slick counterfeits. Put any suspect Enchanted under a 20x–30x loupe and check three points: first, the tiny white artist quill left of the illustrator's name must have a delicate split tip (fakes fuse it into a thick blunt triangle). Second, the ornamental gold/white inkwell swirl surrounding the top-left cost hexagon must show sharp symmetrical filigree points. Third, internal shading inside Strength sunbursts and Lore diamonds stays crisp and uniform.",
          "On Set 9 'Fabled' and Set 10+ Iconic chases (~1 per 15+ cases), inspect the signature lore-star foil sheet and physical 3D hot-stamping under angled light.",
        ],
      },
      {
        id: "dragon-ball-checks",
        heading: "3. Dragon Ball Super (Fusion World & Masters): Bandai gold-foil depth",
        paragraphs: [
          "Like One Piece, Bandai prints Dragon Ball Super Fusion World and Masters on heavy, rigid ~2.0g Japanese cardstock with multi-layer gold-foil embossing. Tilt SCR★, gold-foil Super Alt-Arts, and Masters God Rares at 30°–60°: genuine cards juxtapose recessed metallic gold borders cleanly against crisp matte character linework, backed by razor-sharp `©B.S./S., T.A.` and `BANDAI MADE IN JAPAN` micro-text.",
          "Remember the product-line split too: Fusion World (FB01–FB07+) includes digital code cards and has NO God Rare tier, whereas God Rares (GDR) belong to the older Dragon Ball Super: Masters line.",
        ],
      },
    ],
    relatedSetSlugs: ["yugioh-core-vs-rarity-collection", "lorcana-and-dragon-ball-hits"],
    relatedAuthGames: ["yu-gi-oh", "lorcana", "dragon-ball"],
    relatedLinks: [
      { label: "Yu-Gi-Oh! Forensic Field Manual", href: "/blog/authentication/yu-gi-oh" },
      { label: "Disney Lorcana Forensic Field Manual", href: "/blog/authentication/lorcana" },
      { label: "Dragon Ball Super Forensic Field Manual", href: "/blog/authentication/dragon-ball" },
    ],
    faqs: [
      {
        question: "Why do European Yu-Gi-Oh! cards look darker than North American cards?",
        answer: "Konami's European print facilities naturally run deeper ink contrast, darker borders, and slightly richer foil gloss ('Euro Print') than North American presses — a genuine factory difference, not an indication of counterfeiting.",
      },
    ],
  },
];

export function getBlogArticleBySlug(slug: string): BlogArticle | undefined {
  return BLOG_ARTICLES.find((article) => article.slug === slug);
}

export function getBlogArticlesByCategory(category: BlogCategory | "all"): BlogArticle[] {
  if (category === "all") return [...BLOG_ARTICLES];
  return BLOG_ARTICLES.filter((article) => article.category === category);
}
