/**
 * Multi-game non-destructive card authentication field manuals.
 *
 * Covers the six most counterfeited trading card games:
 * Pokémon TCG · One Piece TCG · Magic: The Gathering · Yu-Gi-Oh! ·
 * Disney Lorcana · Dragon Ball Super (Fusion World & Masters).
 *
 * Design discipline:
 * - Non-destructive checks ONLY (never advise the rip test or bend test,
 *   which can permanently crease or destroy genuine vintage cardstock).
 * - Every check includes an explicit `falsePositiveCaveat` explaining
 *   legitimate regional/factory variation (JP vs EN cardstock, US vs Belgian
 *   MTG prints, EU vs NA Yu-Gi-Oh! ink saturation, etc.).
 */

import type { GameAuthenticationManual } from "./types";

export interface CollectorToolItem {
  name: string;
  approxCost: string;
  whatItCatches: string;
  buyingTip: string;
}

export const AUTHENTICATION_TOOLKIT: readonly CollectorToolItem[] = [
  {
    name: "10x–30x Triplet Jeweler's Loupe (with LED)",
    approxCost: "£10–£25",
    whatItCatches:
      "CMYK rosette patterns, separate black-plate text crispness, MTG Green Dot & 'T' test, cardstock core line along the edge, Bandai micro-typography, and Lorcana quill nibs.",
    buyingTip: "Choose an achromatic triplet lens over cheap single-lens plastic magnifiers; distortion at the edges makes rosette inspection difficult.",
  },
  {
    name: "365nm Filtered UV Inspection Torch",
    approxCost: "£15–£30",
    whatItCatches:
      "PSA fugitive-ink UV header logos, inked/Sharpie-touched borders (re-coloured edges absorb/glow differently), glued slab seams, and optical brighteners in counterfeit white-core paper.",
    buyingTip: "365nm (true UV) reveals far more than cheap 395nm purple flashlights, which flood the card with visible violet glare.",
  },
  {
    name: "0.01g Digital Pocket Gram Scale",
    approxCost: "£10–£20",
    whatItCatches:
      "Rebacked cards (>2.0g), wrong cardstock density (thin proxy paper vs rigid Bandai ~2.0g stock), and vintage heavy-vs-light booster pack discrepancies.",
    buyingTip: "Calibrate with a known authentic card from the exact same game, language, and era (foil vs non-foil differ by ~0.1–0.2g).",
  },
  {
    name: "Digital Vernier Caliper or Authentic Comparison Card",
    approxCost: "£12–£25 (or £0 with a real bulk card)",
    whatItCatches:
      "Trimmed cards (edges shaved 0.2–1mm to remove whitening), wrong cut dimensions (Yu-Gi-Oh! 59×86mm vs standard 63×88mm), and mismatched corner radii.",
    buyingTip: "Stack a suspect raw card flush on top of a guaranteed pack-fresh bulk card from the exact same set and era — even a 0.3mm trim stands out immediately under fingertip and eye.",
  },
];

export const AUTHENTICATION_MANUALS: readonly GameAuthenticationManual[] = [
  {
    gameSlug: "pokemon",
    gameName: "Pokémon TCG",
    publisher: "The Pokémon Company / TPCi / Creatures Inc.",
    cardDimensions: "63mm × 88mm (2.5 × 3.5 in)",
    typicalWeight: "~1.75–1.85g (non-foil) · ~1.90–2.05g (textured holo / SIR)",
    coreLayer: "Opaque black ink core (English/International) · Light-blue/grey core (Japanese)",
    headline: "Pokémon TCG Forensic Authentication: Cardstock Cores, Etched Texture & Vintage Tells",
    summary:
      "Pokémon is the highest-volume counterfeit market in TCGs, spanning $2 AliExpress glossy fakes to sophisticated textured Moonbreon proxies and forged 1st Edition stamps. Combining edge-core inspection, contour-matched foil etching, black-plate typography, and dynamic holo checks catches over 99% of counterfeits non-destructively.",
    reviewedOn: "2026-12-11",
    heroPlateId: "card-authentication-microscope",
    primaryDiagram: "cardstock-core",
    topCounterfeitTargets: [
      "Umbreon VMAX Alt Art #215 (Evolving Skies)",
      "Base Set 1st Edition / Shadowless Charizard #4",
      "Paldean Fates Mew ex #232 ('Bubble Mew') & Charizard ex #234",
      "Gold Star Umbreon / Espeon / Charizard & Skyridge Crystal Holos",
      "High-value Japanese promos (Poncho Pikachu, Munch Scream, Mario/Luigi)",
    ],
    checks: [
      {
        id: "pkm-texture",
        title: "Contour-Matched Micro-Etched Foil Texture (VMAX / Full Art / SIR / Gold)",
        category: "foil-texture",
        tool: "Naked eye & raking light",
        severity: "decisive",
        howToInspect:
          "Tilt the card slowly at 30°–45° under a directional desk lamp. Trace how the fine etched ridges follow the artwork's anatomy (radial rings around moons/energy, diagonal roof shingles, concentric crystal facets).",
        genuineSignature:
          "Fine, crisp, fingerprint-like micro-etching that changes direction purposefully across different regions of the illustration, with subtle diagonal or sparkling metallic sheen.",
        counterfeitTell:
          "Completely smooth/flat glossy surface on a card that should be textured, harsh vertical rainbow 'oil-slick' glare across the entire face, or a crude uniform plastic crosshatch grid that ignores artwork boundaries.",
        falsePositiveCaveat:
          "Standard regular holos, Illustration Rares (IR / AR), and vintage WOTC holos are smooth by design — texture belongs on Full Arts, VMAX/VSTAR, SIR/SAR, and Hyper/Gold Rares. Japanese SIR/SAR etching is noticeably finer and deeper than English etching.",
      },
      {
        id: "pkm-core",
        title: "Cardstock Edge Core Layer (Non-Destructive Edge Loupe)",
        category: "cardstock",
        tool: "10x-30x jeweler's loupe",
        severity: "decisive",
        howToInspect:
          "Hold the card flat and inspect the thin cut white paper edge directly under a 10x–30x loupe alongside a guaranteed pack-fresh bulk card from the same language.",
        genuineSignature:
          "English cards show a thin, crisp dark-black ink core line sandwiched cleanly between two bright paper layers. Japanese cards show a thinner, lighter blue-grey core layer.",
        counterfeitTell:
          "Solid bright white paper edge with zero dark middle layer, visibly thick grey cardboard core, or messy peeling/delaminating laminated sticker edges.",
        falsePositiveCaveat:
          "NEVER rely on a smartphone flashlight 'light test' alone — genuine Japanese Pokémon cardstock is thinner and transmits far more light than English stock, causing collectors to falsely reject real Japanese hits. And NEVER rip a card.",
      },
      {
        id: "pkm-black-plate",
        title: "Separate Black-Plate Typography & Acute Accent on 'Pokémon'",
        category: "typography",
        tool: "10x-30x jeweler's loupe",
        severity: "decisive",
        howToInspect:
          "Magnify the card name, HP digits, attack text, and bottom copyright line — checking both letterform sharpness and spelling/accents.",
        genuineSignature:
          "Crisp, solid jet-black ink printed on a separate final plate ABOVE the CMYK rosette background. Every instance of 'Pokémon' carries the acute accent over 'é', with uniform font weights and tight spacing.",
        counterfeitTell:
          "Fuzzy or dotted black letters broken into CMYK halftone rosettes, missing accent ('Pokemon'), overly thin or overly bold Arial-like fonts, wrong spacing around energy/HP numbers, or misspelled illustrator/attack text.",
        falsePositiveCaveat:
          "Older 1999 Base Set Shadowless cards legitimately use a slightly thinner HP font than Base Set Unlimited — compare against a verified reference of the exact print wave.",
      },
      {
        id: "pkm-back-colour",
        title: "Card Back Navy/Royal Border Contrast & Satin Finish",
        category: "print-layer",
        tool: "Naked eye & raking light",
        severity: "strong",
        howToInspect:
          "Place the card face-down next to a guaranteed genuine card of the same language under neutral white light.",
        genuineSignature:
          "English backs exhibit rich deep-navy outer borders contrasting distinctly with brighter royal-blue inner swirls and crisp white Poké Ball shading. Satin-matte tactile paper grip.",
        counterfeitTell:
          "Washed-out pale sky-blue or purple-shifted outer borders that blend into the inner swirl, muddy lack of detail in the Poké Ball shadow, or slick plastic-coated feel.",
        falsePositiveCaveat:
          "Minor ink-density variation occurs between US and European print runs (slightly lighter or darker blue within normal factory tolerances), so treat back colour as corroborating evidence alongside core and typography checks.",
      },
      {
        id: "pkm-static-holo",
        title: "Dynamic Holo Pattern vs Static Scanned-Image Fakes (Vintage & Modern)",
        category: "foil-texture",
        tool: "Naked eye & raking light",
        severity: "decisive",
        howToInspect:
          "Rotate the card across multiple light angles and compare holo star/dot positions against top online marketplace stock photos (e.g. TCGplayer's listing photo).",
        genuineSignature:
          "Individual stars, cosmos swirls, and foil reflections appear and disappear dynamically as the angle shifts — every physical vintage holo has unique star placement.",
        counterfeitTell:
          "Every holo star stays visibly 'printed' in the exact same coordinates at all angles — and matches the exact star coordinates of the stock scan on TCGplayer or PriceCharting.",
        falsePositiveCaveat:
          "Some modern promo holos use a subtle patterned sheet, but stars still shimmer and vanish under angle change rather than remaining permanently opaque.",
      },
      {
        id: "pkm-vintage-stamps",
        title: "Vintage 1st Edition Stamp & Shadowless Consistency",
        category: "security-stamp",
        tool: "10x-30x jeweler's loupe",
        severity: "decisive",
        howToInspect:
          "Verify whether the English Base Set card has a right-side drop shadow beside the art box, then inspect the '1st Edition' stamp alignment and ink texture under a loupe.",
        genuineSignature:
          "English Base Set 1st Edition cards (except Machamp) are ALWAYS Shadowless; genuine 1st Edition stamps align cleanly with the left art-box border and show matte factory offset ink consistent with the card's black layer.",
        counterfeitTell:
          "A 1st Edition stamp sitting on a shadowed English Base Set card (forged rubber/foil stamp added to an Unlimited card), glossy/raised stamp ink sitting on top of the clear coat, or misaligned 'T' alignment.",
        falsePositiveCaveat:
          "Non-English Base Set 1st Edition cards (German, French, Italian, Spanish, Portuguese, Korean) DO have drop shadows — the Shadowless rule applies strictly to English Base Set.",
      },
    ],
    eraAndRegionalNotes: [
      "Japanese Pokémon cards use a completely different gold-and-navy back design (2001–present) or 'Pocket Monsters' classic back (1996–2001), thinner light-blue-core stock, and sharper micro-etched SAR textures.",
      "Simplified Chinese (S-CN) modern Pokémon hits (printed in Japan by Creatures) include an official debossed 'Pokémon' anti-counterfeit micro-stamp in the bottom-left border — a legitimate regional security feature.",
      "English POP Series 5 Umbreon ★ and Espeon ★ are legitimately NON-HOLO; any holofoil English POP 5 Gold Star is fake.",
    ],
    relatedSetSlugs: [
      "pokemon-evolving-skies",
      "pokemon-sv-and-mega-era-hits",
      "pokemon-vintage-origins-grails",
    ],
    relatedArticleSlugs: [
      "how-to-spot-fake-pokemon-cards-forensic-guide",
      "fake-slabs-cracked-cases-cloned-certs",
      "modified-cards-trimmed-inked-pressed-restored",
    ],
    faqs: [
      {
        question: "Does the phone flashlight test reliably detect fake Pokémon cards?",
        answer: "Not on its own. While many cheap English fakes let bright light flood through thin paper, genuine Japanese Pokémon cards use thinner stock that naturally transmits more light than English cards. Always verify edge core under a loupe, black-plate typography, and contour-matched foil texture instead.",
      },
      {
        question: "Should I ever use the rip test on a Pokémon card?",
        answer: "Never. Destructive tests ruin value and are completely unnecessary — a 10x–30x jeweler's loupe on the intact card edge shows the black or light-blue core cleanly without damaging the card.",
      },
    ],
  },
  {
    gameSlug: "one-piece",
    gameName: "One Piece TCG",
    publisher: "Bandai Namco",
    cardDimensions: "63mm × 88mm (standard size, thicker Bandai rigid stock ~0.33–0.35mm)",
    typicalWeight: "~1.90–2.05g (non-foil) · ~2.05–2.20g (textured Parallel / Manga Rare)",
    coreLayer: "Dense stiff multi-ply Japanese Bandai board (noticeably firmer snap than Pokémon/MTG)",
    headline: "One Piece TCG Authentication: Manga Rares, Bandai Micro-Typography & Proxy Laundering",
    summary:
      "Because One Piece Manga Rares (OP-01 Shanks, OP-05 Gear 5 Luffy, OP-09 Four Emperors, OP-16 Admirals) trade at four-figure premiums, high-grade 'custom/proxy' prints from online marketplaces are routinely laundered as real raw hits or tucked into fake slabs. Bandai's rigid stock, embossed corner stamp, and crisp micro-copyright expose nearly every counterfeit.",
    reviewedOn: "2026-12-11",
    heroPlateId: "card-authentication-microscope",
    primaryDiagram: "cardstock-core",
    topCounterfeitTargets: [
      "OP05-119 Monkey.D.Luffy (Gear 5 Manga Rare & Signed Oda Special)",
      "OP01-120 Shanks (Romance Dawn Manga Rare) & OP01 Pre-Errata Leaders",
      "OP09 Four Emperors Manga Rares (Shanks, Buggy, Blackbeard, Luffy) & Gol.D.Roger Gold Manga",
      "PRB-01 / OP-06 / OP-16 Manga Rares & Championship Serialized Prize Cards",
    ],
    checks: [
      {
        id: "op-bandai-microtext",
        title: "Bottom-Right Copyright & 'BANDAI MADE IN JAPAN' Micro-Typography",
        category: "typography",
        tool: "10x-30x jeweler's loupe",
        severity: "decisive",
        howToInspect:
          "Inspect the tiny white/black copyright line along the bottom-right border (`©EIICHIRO ODA/SHUEISHA ©E.O./S., T.A.` and `BANDAI MADE IN JAPAN`) under 20x–30x magnification against a real bulk card from the same set.",
        genuineSignature:
          "Razor-sharp, crisp solid-plate micro-lettering with uniform stroke thickness, clean separation between the 'A' and 'I' in `BANDAI`, and neat circular `©` symbols.",
        counterfeitTell:
          "Thickened, fuzzy, or broken micro-letters formed from blurry CMYK dots; merged 'AI' in `BANDAI` (often looks like 'BANDA I' or blotchy); crooked baseline; or misspelled Shueisha/Toei credits.",
        falsePositiveCaveat:
          "Early OP-01 pre-errata printings and championship prize cards carry slight font-weight shifts compared to OP-10+ sets — always compare side-by-side with a verified card from the same release window.",
      },
      {
        id: "op-embossed-stamp",
        title: "Embossed 'ONE PIECE CARD GAME' Anti-Counterfeit Corner Stamp",
        category: "security-stamp",
        tool: "Naked eye & raking light",
        severity: "decisive",
        howToInspect:
          "On OP-05+ high-rarity Alt Arts, SPs, and Manga Rares, tilt the bottom-left border under angled light to examine the clear embossed/debossed 'ONE PIECE CARD GAME' logo stamp.",
        genuineSignature:
          "Subtle, crisp, precision-pressed clear stamp cleanly legible only at the right light angle, with sharp letter boundaries and zero ink smudging around the impression.",
        counterfeitTell:
          "Missing stamp on a card from a set that requires it, overly deep rough indentation, blurry or overly thick white-printed imitation stamp, or smeared varnish halo around the letters.",
        falsePositiveCaveat:
          "Bandai introduced the embossed bottom-left security stamp gradually starting in the OP-05 era — earlier OP-01 through OP-04 printings do NOT carry this stamp (do not false-positive early Romance Dawn cards!).",
      },
      {
        id: "op-manga-texture",
        title: "Multi-Depth Manga Panel Etching & Speech-Bubble Gloss Separation",
        category: "foil-texture",
        tool: "10x-30x jeweler's loupe",
        severity: "decisive",
        howToInspect:
          "Tilt a Manga Rare or Alt-Art Leader under directional light and watch how the raised texture transitions between the foreground character, the background black-and-white manga panels, and the text/power boxes.",
        genuineSignature:
          "Multi-layered selective relief: foreground character edges carry raised glossy highlight lines, manga halftone panels remain razor-crisp beneath patterned micro-foil, and text/cost circles stay ultra-legible.",
        counterfeitTell:
          "Flat uniform metallic sheen across the whole card, washed-out grey/blurry scan lines in the manga panels, rainbow oil-slick reflection, or offset/misregistered clear varnish.",
        falsePositiveCaveat:
          "Japanese and English Manga Rares are both printed in Japan by Bandai and share nearly identical texture fidelity — any drastic loss of crispness in an English copy is a serious warning sign.",
      },
      {
        id: "op-cardstock-weight",
        title: "Bandai Rigid Cardstock Thickness & ~2.0g Weight Profile",
        category: "cardstock",
        tool: "0.01g digital scale",
        severity: "strong",
        howToInspect:
          "Weigh the raw card on a 0.01g scale and gently gauge rigidity compared to a guaranteed pack-pulled One Piece foil.",
        genuineSignature:
          "Noticeably thick (~0.33–0.35mm), stiff snap, weighing ~1.95–2.15g for textured parallels and Manga Rares.",
        counterfeitTell:
          "Floppy, thin (~1.6–1.75g) cardstock mimicking cheap paper proxies, or overly thick plastic-laminated feel (>2.3g).",
        falsePositiveCaveat:
          "Never perform an aggressive bend test — rigid Bandai cardstock can crease if flexed hard. Use weight + gentle caliper thickness check instead.",
      },
      {
        id: "op-back-compass",
        title: "Card Back Compass Rose Fine Lines & Colour Balance",
        category: "print-layer",
        tool: "10x-30x jeweler's loupe",
        severity: "strong",
        howToInspect:
          "Compare the card back (red-framed Leader back vs navy/gold compass Character/Event/Stage back vs white DON!! back) side-by-side with an authentic copy.",
        genuineSignature:
          "Crisp golden-ochre compass lines and fine latitude markings against deep balanced navy/cobalt blue, with sharp `ONE PIECE CARD GAME` lettering.",
        counterfeitTell:
          "Muddy cyan/teal shift or overly purple navy, blown-out yellow compass lines with missing fine degree ticks, or soft blurred typography.",
        falsePositiveCaveat:
          "Leaders legitimately use a distinct red-accented card back and DON!! cards use a white/red back — always compare Leader-to-Leader and Character-to-Character.",
      },
    ],
    eraAndRegionalNotes: [
      "Both English and Japanese One Piece cards are manufactured in Japan by Bandai, which means EN and JP cards share high print precision — poor print registration is far less common as a 'factory quirk' than in US-printed games.",
      "Pre-errata OP-01 Romance Dawn ('Alpha' / Blue Bottom box) cards have different effect text wording than revised reprints; scammers sometimes try to pass post-errata cards as pre-errata or fake the pre-errata wording on proxies.",
      "Treasure Rares differ completely by language edition (EN, French, Chinese, and JP from OP-16 onward each receive distinct artwork).",
    ],
    relatedSetSlugs: ["one-piece-booster-architecture"],
    relatedArticleSlugs: [
      "how-to-spot-fake-one-piece-cards-manga-rares",
      "fake-slabs-cracked-cases-cloned-certs",
      "sealed-tcg-scams-resealed-boxes-dead-packs-ct-scanning",
    ],
    faqs: [
      {
        question: "Do all authentic One Piece TCG Alt Arts have the embossed bottom-left corner stamp?",
        answer: "No — Bandai introduced the clear embossed 'ONE PIECE CARD GAME' security stamp starting in the OP-05 era. Authentic OP-01 through OP-04 cards do not have that stamp, whereas modern OP-05+ high-rarity Alt Arts and Manga Rares do.",
      },
      {
        question: "How heavy should a genuine One Piece Manga Rare be?",
        answer: "Bandai uses thick Japanese cardstock: authentic textured One Piece parallels and Manga Rares typically weigh around 2.00g to 2.15g on a calibrated 0.01g scale (noticeably heavier and stiffer than ~1.75g non-foil Pokémon/MTG cards).",
      },
    ],
  },
  {
    gameSlug: "magic",
    gameName: "Magic: The Gathering",
    publisher: "Wizards of the Coast (Hasbro)",
    cardDimensions: "63mm × 88mm (note: Alpha 1993 has wider rounded corners than Beta+)",
    typicalWeight: "~1.70–1.80g (non-foil) · ~1.85–2.00g (traditional foil)",
    coreLayer: "Opaque blue adhesive core layer (1993–present; thin dark-blue line under loupe)",
    headline: "Magic: The Gathering Authentication: Green Dot Test, 'T' Test, Rosette Layers & Rebacks",
    summary:
      "MTG boasts the most mature optical authentication playbook in the TCG world. Because Reserve List staples, Dual Lands, and Commander/Modern playables attract advanced blue-core counterfeits and Collector's Edition rebacks, running the 30x Loupe Green Dot Test + 'T' Test + Black-Layer check is essential on every high-value purchase.",
    reviewedOn: "2026-12-11",
    heroPlateId: "card-authentication-microscope",
    primaryDiagram: "mtg-green-dot",
    topCounterfeitTargets: [
      "Revised & Unlimited Dual Lands (Underground Sea, Volcanic Island, Tropical Island)",
      "Power 9 & Reserve List staples (Gaea's Cradle, Mox Diamond, Lion's Eye Diamond)",
      "Modern/Commander staples (Fetch Lands, Force of Will, The One Ring, Mana Crypt)",
      "Rebacked Collector's Edition (CE / ICE) cards trimmed to pass as Alpha/Beta",
    ],
    checks: [
      {
        id: "mtg-green-dot",
        title: "The Green Dot Test (Card Back Green Mana Orb)",
        category: "print-layer",
        tool: "10x-30x jeweler's loupe",
        severity: "decisive",
        howToInspect:
          "Magnify the green mana circle on the back of the card at 30x–60x. Check BOTH the black outline ring around the green orb AND the pale yellow highlight crescent inside the upper-left area.",
        genuineSignature:
          "1) The black outer circle is a crisp solid black pass with 4 tiny bump 'teeth' on the left outer edge and flat/clean top, right, and bottom edges. 2) Inside the yellow highlight zone sit 4 distinct magenta/red ink dots arranged in a small subtle 'L' shape (against clean yellow/green rosette).",
        counterfeitTell:
          "Dozens of scattered red/pink dots sprayed across the entire yellow highlight ('comb/noise pattern'), ZERO red dots alongside a blurry rosette black border, or missing left-edge bumps with fuzzy ink bleed.",
        falsePositiveCaveat:
          "Rare authentic print runs (notably certain Urza's Saga, Alternate 4th Edition, and some modern Japanese/US printings) can have very faint or 3 barely visible red dots — NEVER fail a card on faint red dots alone without checking the black circle's 4 left bumps and the 'T' Test!",
      },
      {
        id: "mtg-t-test",
        title: "The 'T' Test ('The' in 'The Gathering' on Card Back)",
        category: "typography",
        tool: "10x-30x jeweler's loupe",
        severity: "decisive",
        howToInspect:
          "Magnify the capital 'T' in 'The' on the card back at 30x–60x and inspect its left vertical stroke versus its bottom horizontal edge.",
        genuineSignature:
          "The left vertical edge of the 'T' is dead-straight and razor-sharp solid black. The bottom edge of the crossbar and stem displays distinct, regular sawtooth 'teeth' (a printing screen artifact of the genuine Magic card back plates).",
        counterfeitTell:
          "Wavy, fuzzy, or jagged rosette bleed along ALL sides of the 'T' (left vertical edge is NOT straight), or smooth digital edges lacking the characteristic bottom sawtooth teeth.",
        falsePositiveCaveat:
          "Always pair the 'T' test with the Green Dot test — together they check two independent plate features of the 1993–present Magic back.",
      },
      {
        id: "mtg-black-layer",
        title: "Independent Solid Black Ink Layer (Front Text, Set Symbol & Borders)",
        category: "print-layer",
        tool: "10x-30x jeweler's loupe",
        severity: "decisive",
        howToInspect:
          "Magnify the card's title text, mana cost numbers, rules text, set expansion symbol, and black border lines on the front face.",
        genuineSignature:
          "Solid, unbroken jet-black ink sitting cleanly ON TOP of the coloured CMYK rosette background — zero halftone dot breakup inside the black letters or set symbol outline.",
        counterfeitTell:
          "Rules text, borders, or set symbols showing coloured CMYK dots or jagged pixel stepping — proof the card was printed from a flattened single-pass scan.",
        falsePositiveCaveat:
          "Note that Magic's back art uses rosettes behind the black text, while genuine black ink itself stays crisp and solid.",
      },
      {
        id: "mtg-holostamp",
        title: "2015+ Oval Holofoil Security Stamp (Rares & Mythics)",
        category: "security-stamp",
        tool: "10x-30x jeweler's loupe",
        severity: "strong",
        howToInspect:
          "Tilt the bottom-center oval holo stamp under a 10x–30x loupe and lightly inspect whether it sits flush with the cardstock.",
        genuineSignature:
          "Flush-embedded silver foil alternating crisply between the Planeswalker symbol and tiny mana symbols (and micro-text 'WIZARDS' in newer stamps) as you tilt the card.",
        counterfeitTell:
          "A raised sticker glued onto the surface (visible step edge under loupe), flat generic silver oval with no alternating Planeswalker/mana graphics, or dull printed grey imitation.",
        falsePositiveCaveat:
          "Factory misprints occasionally produce slightly off-center or partially stamped genuine holostamps — check the micro-pattern and flush seating, not alignment alone.",
      },
      {
        id: "mtg-reback",
        title: "Reback & Trimmed Collector's Edition Detection (Vintage Alpha/Beta)",
        category: "cardstock",
        tool: "0.01g digital scale",
        severity: "decisive",
        howToInspect:
          "On vintage Alpha/Beta/Unlimited rares, weigh the card to 0.01g, inspect all four edges at 30x for a glue seam, and compare corner radius against a genuine card of the exact set.",
        genuineSignature:
          "Weight ~1.72–1.80g, uniform single blue-core paper edge with no lamination seam, consistent light transmission across the whole card, and factory die-cut corner curvature.",
        counterfeitTell:
          "Weight ≥1.95–2.2g (two split cards glued together), faint glue ridge or colour discontinuity along the edge, patchy light translucency (glue blotches), or hand-rounded square Collector's Edition corners.",
        falsePositiveCaveat:
          "Authentic Alpha (1993) cards legitimately have much rounder corners than Beta/Unlimited — verify Alpha against a known Alpha common, never a Revised card.",
      },
    ],
    eraAndRegionalNotes: [
      "Three legitimate WotC print origins exist today: US (Texas), Belgium (Turnhout), and Japan (Kobe). They differ noticeably in gloss, tactile slipperiness, colour warmth, and UV fluorescence — NEVER rely on 'feel' or UV glow alone for modern MTG.",
      "Double-faced cards (DFCs) have no standard Magic card back, so you cannot run the Green Dot or 'T' test — rely on front black-plate separation, holofoil stamp micro-pattern, edge core, and weight.",
      "1995 'Alternate 4th Edition' cards were printed by a different US playing-card printer and famously fail standard UV/light checks despite being 100% authentic collectibles.",
    ],
    relatedSetSlugs: ["magic-play-collector-boosters"],
    relatedArticleSlugs: [
      "mtg-green-dot-test-t-test-rebacks",
      "modified-cards-trimmed-inked-pressed-restored",
      "fake-slabs-cracked-cases-cloned-certs",
    ],
    faqs: [
      {
        question: "What if a Magic card fails the red-dot count in the Green Dot test?",
        answer: "Check the black ring's four tiny left-side bumps and run the 'T' test (straight left edge + sawtooth bottom edge) before declaring it fake. A small percentage of genuine print runs have very faint red dots, whereas genuine cards still keep the crisp black-plate ring and 'T' sawtooth.",
      },
      {
        question: "What is a rebacked Magic card?",
        answer: "A reback is a sophisticated alteration where a scammer sands down the gold-bordered back of a cheaper Collector's Edition (CE/ICE) Power 9 or Dual Land, rounds its square corners, and glues it onto the sanded back of a real cheap Beta/Alpha common — so the card back passes the Green Dot test! Weight (>1.95g), edge seam loupe checks, and corner-radius comparisons expose rebacks.",
      },
    ],
  },
  {
    gameSlug: "yu-gi-oh",
    gameName: "Yu-Gi-Oh!",
    publisher: "Konami / Studio Dice",
    cardDimensions: "59mm × 86mm (Japanese small size — smaller than Pokémon/MTG)",
    typicalWeight: "~1.60–1.72g (non-foil) · ~1.75–1.90g (foil / Starlight / Ultimate)",
    coreLayer: "Fine smooth laminated Konami card stock (distinct matte-grain EU vs NA finish)",
    headline: "Yu-Gi-Oh! Authentication: Eye of Anubis Stamp, 59×86mm Cut & Rarity Embossing",
    summary:
      "Yu-Gi-Oh! combines distinct 59×86mm Japanese dimensions, the flush Eye of Anubis holofoil security stamp, era-specific Konami copyright lines, and physical Ultimate/QCSR relief details that counterfeiters routinely miss.",
    reviewedOn: "2026-12-11",
    heroPlateId: "card-authentication-microscope",
    primaryDiagram: "cardstock-core",
    topCounterfeitTargets: [
      "1st Edition LOB Blue-Eyes White Dragon, Dark Magician & Exodia",
      "Ghost Rares, Starlight Rares & Quarter Century Secret Rares (QCSR)",
      "Championship Prize Cards & Retro Ultimate Rares (Cyber Dragon, DAD)",
    ],
    checks: [
      {
        id: "ygo-anubis-stamp",
        title: "Eye of Anubis Bottom-Right Holofoil Security Stamp",
        category: "security-stamp",
        tool: "10x-30x jeweler's loupe",
        severity: "decisive",
        howToInspect:
          "Magnify the tiny square foil stamp in the bottom-right corner and tilt under light.",
        genuineSignature:
          "Flush-embedded (not raised) micro-foil alternating cleanly between the Eye of Anubis symbol and tiny `YU-GI-OH!` lettering. GOLD stamp for 1st Edition / Limited Edition; SILVER stamp for Unlimited printings.",
        counterfeitTell:
          "Silver stamp on a card claiming '1st Edition', flat shiny metallic sticker with no alternating micro-text, visibly crooked/peeling square, or blurry printed yellow ink instead of foil.",
        falsePositiveCaveat:
          "Early vintage upper-deck misprints occasionally show slightly shifted stamps, and 'Speed Duel' or Rush Duel products follow their own stamp layouts — verify the exact set format.",
      },
      {
        id: "ygo-dimensions",
        title: "Exact 59mm × 86mm Small-Size Dimensions",
        category: "dimensions",
        tool: "Vernier caliper / reference card",
        severity: "decisive",
        howToInspect:
          "Stack flush against a guaranteed authentic Yu-Gi-Oh! card or measure with a caliper.",
        genuineSignature: "Consistent 59mm × 86mm cut with sharp Konami corner radius.",
        counterfeitTell:
          "Oversized 63×88mm standard poker dimensions (classic cheap proxy error) or undersized cut suggesting edge trimming on vintage LOB/MRD holos.",
        falsePositiveCaveat: "Allow ±0.2mm factory cut tolerance before concluding a card was trimmed.",
      },
      {
        id: "ygo-typography-stars",
        title: "Card Title Font, Attribute Kanji, Level Stars & Copyright Era",
        category: "typography",
        tool: "10x-30x jeweler's loupe",
        severity: "strong",
        howToInspect:
          "Check the card name font, the Kanji character inside the Attribute orb, the red/yellow Level stars, and the bottom-right copyright line.",
        genuineSignature:
          "Authentic narrow-serif/Eurostile title typography, clean Kanji inside the Attribute orb (`光`, `闇`, `炎`, etc.), crisp circular star orbs, and era-accurate copyright (`©1996 KAZUKI TAKAHASHI` pre-2020 vs `©2020 Studio Dice/SHUEISHA, TV TOKYO, KONAMI` from 2020+).",
        counterfeitTell:
          "Generic Times New Roman / Arial fonts, garbled English translations ('Dark Magic Monster' / 'Attack Force'), off-center crooked stars, or mismatched copyright year for the set's release era.",
        falsePositiveCaveat:
          "The 2023 25th Anniversary LOB/MRD reprints legitimately carry the `©2020 Studio Dice` copyright and updated card layout — do not confuse 2023 reprints with 2002 originals (or let a scammer sell a 2023 reprint as 2002!).",
      },
      {
        id: "ygo-rarity-tells",
        title: "QCSR 25th Watermark & Ultimate Rare Physical Relief",
        category: "foil-texture",
        tool: "Naked eye & raking light",
        severity: "strong",
        howToInspect:
          "Check the effect text box on QCSRs for the diagonal 25th-anniversary stamp, and inspect the reverse side of Ultimate Rares at a low light angle.",
        genuineSignature:
          "Genuine QCSRs display a subtle diagonal `25th` watermark inside the text box plus champagne-gold speckled title letters. Genuine Ultimate Rares show deep physical die embossing with matching faint relief on the reverse.",
        counterfeitTell:
          "Flat printed sparkle laminate claiming to be Starlight/QCSR without the text-box watermark or genuine multi-axis prismatic sparkle; flat non-embossed 'Ultimate' fakes.",
        falsePositiveCaveat:
          "TCG 'Prismatic Ultimate Rares' (Rarity Collection sets) use raised 3D UV varnish on the front rather than classic back-visible die embossing — distinguish classic Ultimates from RA01–RA05 Prismatic Ultimates.",
      },
    ],
    eraAndRegionalNotes: [
      "European-printed English TCG cards naturally have darker, richer ink contrast and deeper foil shine than North American prints — a sought-after legitimate factory difference ('Euro Print').",
      "Asian-English (AE) cards are authentic Konami products printed with OCG backs and are NOT tournament-legal in Western TCG play; always check the card back logo before paying TCG prices.",
    ],
    relatedSetSlugs: ["yugioh-core-vs-rarity-collection"],
    relatedArticleSlugs: [
      "yugioh-lorcana-dragon-ball-authentication-guide",
      "fake-slabs-cracked-cases-cloned-certs",
    ],
    faqs: [
      {
        question: "What colour should the Eye of Anubis stamp be on a 1st Edition Yu-Gi-Oh! card?",
        answer: "Gold. Genuine 1st Edition and Limited Edition Yu-Gi-Oh! cards use a gold Eye of Anubis holofoil stamp; Unlimited printings use a silver stamp. A 1st Edition card with a silver stamp is a red flag.",
      },
    ],
  },
  {
    gameSlug: "lorcana",
    gameName: "Disney Lorcana",
    publisher: "Ravensburger",
    cardDimensions: "63mm × 88mm (standard size)",
    typicalWeight: "~1.80–1.90g (non-foil) · ~1.95–2.08g (Cold Foil / Enchanted / Iconic)",
    coreLayer: "Smooth Ravensburger satin multi-ply stock",
    headline: "Disney Lorcana Authentication: Artist Quill Nibs, Inkwell Swirls & Enchanted Foiling",
    summary:
      "First Chapter Enchanteds (especially Elsa – Spirit of Winter #207) and Set 9+ Iconics are prime proxy targets. Lorcana fakes almost always break down under 10x–30x magnification at four micro-features: the artist quill nib, the inkwell swirl ring, the Strength/Willpower icon grids, and the lore diamond fill.",
    reviewedOn: "2026-12-11",
    heroPlateId: "card-authentication-microscope",
    primaryDiagram: "cardstock-core",
    topCounterfeitTargets: [
      "The First Chapter Enchanted Elsa – Spirit of Winter (#207/204)",
      "The First Chapter Enchanted Tinker Bell, Belle, Stitch & Mickey",
      "Set 9 'Fabled' Iconic Mickey & Minnie Connected-Art Chases",
      "Disney D23 Expo Promo Sets",
    ],
    checks: [
      {
        id: "lgr-artist-quill",
        title: "Bottom-Left Artist Quill / Nib Split-Tip Micro-Icon",
        category: "typography",
        tool: "10x-30x jeweler's loupe",
        severity: "decisive",
        howToInspect:
          "Magnify the tiny white artist quill icon directly left of the illustrator's name at the bottom-left of the card.",
        genuineSignature:
          "Sharp, slender fountain/quill pen silhouette with a crisp fine hairline split at the tip and clean spacing before the artist name — printed cleanly without rosette bleed.",
        counterfeitTell:
          "Blunt, thickened triangle or solid blobby nib where the fine split disappears, or fuzzy halftone edges bleeding into the dark footer bar.",
        falsePositiveCaveat:
          "Compare against a guaranteed authentic foil card from the same set, as Enchanted dark footers contrast differently from light-bordered commons.",
      },
      {
        id: "lgr-inkwell-swirl",
        title: "Inkwell Hexagon & Gold Swirl Border Precision",
        category: "print-layer",
        tool: "10x-30x jeweler's loupe",
        severity: "decisive",
        howToInspect:
          "Magnify the top-left ink-cost hexagon and its surrounding ornamental inkwell ring (on inkable cards).",
        genuineSignature:
          "Crisp, symmetrical white/gold filigree curves and evenly spaced notch points around the cost hexagon; clean solid-black number contrast inside the hexagon.",
        counterfeitTell:
          "Thickened or asymmetrically clipped swirls, muddy gold-brown rosette gradients replacing fine lines, or off-center cost digits.",
        falsePositiveCaveat:
          "Non-inkable cards legitimately omit the ornamental swirl ring and display only the plain hexagon — verify inkability against the official Lorcana app.",
      },
      {
        id: "lgr-strength-lore",
        title: "Strength Sunburst, Willpower Shield & Lore Diamond Grid",
        category: "typography",
        tool: "10x-30x jeweler's loupe",
        severity: "strong",
        howToInspect:
          "Examine the internal shading of the Strength icon, Willpower shield, and Lore diamonds along the right side of the text box.",
        genuineSignature:
          "Uniform, delicate internal shading lines and razor-crisp diamond outlines with clean matte-vs-foil separation.",
        counterfeitTell:
          "Jagged stair-stepped outlines around Lore diamonds, flat solid blobs inside the Strength sunburst, or blurry halftone dots inside black stat text.",
        falsePositiveCaveat: "Minor micro-shift in ink registration (<0.1mm) happens occasionally in mass print runs; judge overall sharpness together with the artist quill.",
      },
      {
        id: "lgr-cold-foil-iconic",
        title: "Enchanted Cold-Foil Sheen & Set 9+ Iconic 3D Hot-Stamp",
        category: "foil-texture",
        tool: "Naked eye & raking light",
        severity: "decisive",
        howToInspect:
          "Tilt an Enchanted or Iconic under angled light to check selective foil masking and Set 9+ Iconic hot-stamp relief.",
        genuineSignature:
          "Enchanted cold foil refracts smoothly with selective masking (rules text and key accents stay crisp and readable). Set 9+ Iconics carry a distinctive lore-star holographic pattern plus tactile 3D hot-stamp foil.",
        counterfeitTell:
          "Harsh full-face rainbow film covering text and borders uniformly, dimmed artwork contrast, or flat printed imitation of the Iconic 3D hot-stamp.",
        falsePositiveCaveat:
          "Set 1 Enchanted foiling differs subtly in sheen intensity from Set 5–10 Enchanteds as Ravensburger refined its foil layers — compare within the same set era.",
      },
    ],
    eraAndRegionalNotes: [
      "Early First Chapter (2023) booster boxes shipped WITHOUT exterior plastic shrink wrap (perforated glued flap boxes only) — verify glue seams closely rather than assuming 'no wrap = resealed'.",
      "Enchanted cards are always secret-numbered above 204 (205+/204) and appear ONLY in the single foil slot of a booster pack.",
    ],
    relatedSetSlugs: ["lorcana-and-dragon-ball-hits"],
    relatedArticleSlugs: [
      "yugioh-lorcana-dragon-ball-authentication-guide",
      "fake-slabs-cracked-cases-cloned-certs",
    ],
    faqs: [
      {
        question: "What is the most reliable loupe check for fake Lorcana Enchanted cards?",
        answer: "Inspect the tiny artist quill icon at the bottom-left and the ornamental inkwell ring around the top-left cost hexagon at 20x–30x magnification. Genuine prints keep razor-sharp quill lines and symmetrical swirl filigree; most Enchanted counterfeits turn the quill into a blunt blob and blur the inkwell curves.",
      },
    ],
  },
  {
    gameSlug: "dragon-ball",
    gameName: "Dragon Ball Super (Fusion World & Masters)",
    publisher: "Bandai Namco",
    cardDimensions: "63mm × 88mm (thick Bandai Japanese stock ~0.33–0.35mm)",
    typicalWeight: "~1.95–2.15g (foil / SCR / Gold Alt-Art)",
    coreLayer: "Dense rigid Japanese Bandai multi-ply cardstock",
    headline: "Dragon Ball Super Authentication: Gold-Foil Embossing, Bandai Stock & Line Splits",
    summary:
      "Both Dragon Ball Super Card Game: Fusion World and the older Masters line rely on Bandai's unmistakable heavy Japanese cardstock and multi-layer gold-foil stamping. Counterfeit God Rares (Masters) and SCR★ Super Alt-Arts (Fusion World) fail quickly on foil depth, Bandai micro-text, and weight.",
    reviewedOn: "2026-12-11",
    heroPlateId: "card-authentication-microscope",
    primaryDiagram: "cardstock-core",
    topCounterfeitTargets: [
      "Fusion World FB01–FB07 SCR★ & Gold-Foil Super Alt-Art Son Goku / Vegetto / Gohan",
      "DBS Masters God Rares (GDR — Awakened Power, Ultra Instinct Goku, Bardock)",
      "Championship Serialized & Regional Winner Alt-Art Promos",
    ],
    checks: [
      {
        id: "dbf-gold-stamp",
        title: "Multi-Layer Gold-Foil Stamping & Matte-vs-Gloss Contrast",
        category: "foil-texture",
        tool: "Naked eye & raking light",
        severity: "decisive",
        howToInspect:
          "Tilt an SCR★, Super Alt-Art, or Masters God Rare at 30°–60° under directional light.",
        genuineSignature:
          "Deeply recessed/raised metallic gold foil borders and energy lines juxtaposed cleanly against crisp matte character linework and high-gloss spot highlights.",
        counterfeitTell:
          "Flat yellow-orange printed metallic imitation, uniform sticky rainbow laminate covering both matte and gloss zones, or blurred energy auras.",
        falsePositiveCaveat:
          "Base non-alt-art SRs use lighter holo foil without heavy embossing — verify whether the exact card number is a base SCR or an alt-art ★ variant.",
      },
      {
        id: "dbf-bandai-micro",
        title: "Bandai Micro-Copyright (`©B.S./S., T.A.` & `BANDAI MADE IN JAPAN`)",
        category: "typography",
        tool: "10x-30x jeweler's loupe",
        severity: "decisive",
        howToInspect:
          "Magnify the bottom copyright block and rarity badge (`SCR★`, `L★`, `SR★`) at 20x–30x.",
        genuineSignature:
          "Razor-crisp solid-plate micro-characters with clean star point geometry on the `★` parallel indicator.",
        counterfeitTell:
          "Fuzzy halftone breakup in `BANDAI MADE IN JAPAN`, muddy or rounded star corners on `★`, or crooked footer spacing.",
        falsePositiveCaveat:
          "Fusion World and Masters use different card frame layouts and backs — verify you are comparing against the correct game line.",
      },
      {
        id: "dbf-stock-weight",
        title: "Rigid Japanese Bandai Cardstock Weight & Edge Cut",
        category: "cardstock",
        tool: "0.01g digital scale",
        severity: "strong",
        howToInspect:
          "Weigh the raw card to 0.01g and compare stiffness and edge cut smoothness against a pack-fresh Fusion World / Masters foil.",
        genuineSignature:
          "Heavy ~1.95–2.15g feel with clean, smooth factory die-cut edges and rigid snap.",
        counterfeitTell:
          "Light ~1.65–1.75g flimsy proxy paper or rough fuzzy white cardboard cut edges.",
        falsePositiveCaveat:
          "Never flex-bend embossed Bandai cards aggressively; measure weight and inspect edges visually.",
      },
    ],
    eraAndRegionalNotes: [
      "Fusion World packs include a digital client code card and have NO God Rare tier (top chases are SCR★ and gold-foil Super Alt-Arts); DBS Masters is the separate legacy line featuring God Rares (GDR).",
      "Fusion World prints 12 cards per pack in both Japanese and English — verify the language code and text before pricing cross-market comps.",
    ],
    relatedSetSlugs: ["lorcana-and-dragon-ball-hits"],
    relatedArticleSlugs: [
      "yugioh-lorcana-dragon-ball-authentication-guide",
      "fake-slabs-cracked-cases-cloned-certs",
    ],
    faqs: [
      {
        question: "Does Dragon Ball Super Fusion World have God Rares?",
        answer: "No. God Rares (GDR) belong to the older Dragon Ball Super Card Game: Masters line. Fusion World's top chases are Secret Rare Alt-Arts (SCR★) and Gold-Foil Super Alt-Arts introduced from FB04 onward.",
      },
    ],
  },
];

export function getAuthenticationManual(gameSlug: string): GameAuthenticationManual | undefined {
  return AUTHENTICATION_MANUALS.find((manual) => manual.gameSlug === gameSlug);
}
