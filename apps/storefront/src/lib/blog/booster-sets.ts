/**
 * Booster Set Hits, Cleared Card Images, Pull Rates & Expert Knowledge Dossiers.
 *
 * Image rights & substrate honesty:
 * - Every Pokémon hit image reuses the cleared self-hosted specimens already on
 *   Cambridge TCG's own S3 bucket (`GALLERY_SHOWCASE` in src/lib/cards/showcase.ts),
 *   carrying explicit copyright attribution, illustrator credit, and source URL.
 * - One Piece editorial samples reuse the manually reviewed local PNGs
 *   (`ONE_PIECE_CARDS` in src/content/art/one-piece.ts), while the server route
 *   optionally enriches with live cleared parallel specimens via `getGalleryPieces()`.
 * - Pull-rate rows align directly with `PULLS_SNAPSHOT` (2026-07-23 audited dossier)
 *   so basis and confidence stay honest and never invent publisher guarantees.
 */

import { GALLERY_SHOWCASE, SHOWCASE_ATTRIBUTION } from "@/lib/cards/showcase";
import { ONE_PIECE_CARDS, ONE_PIECE_EDITORIAL_REVIEW } from "@/content/art/one-piece";
import type { BoosterSetDossier, EditorialPlate } from "./types";

export const BLOG_EDITORIAL_DISCLOSURE =
  "Original editorial plates generated with AI for Cambridge TCG on 2026-12-11. Abstract visual compositions containing no third-party logos, characters, or publisher artwork. Card specimens shown separately carry explicit publisher attribution.";

export const BLOG_PLATES: Readonly<Record<string, EditorialPlate>> = {
  "booster-set-hits-vault": {
    id: "booster-set-hits-vault",
    src: "/images/blog/booster-set-hits-vault.jpg",
    width: 1344,
    height: 756,
    alt: "Translucent geometric booster displays and holographic foil light refraction across an obsidian technical research desk.",
    caption: "Booster Hit Architecture & Pull-Rate Intelligence Desk",
    credit: "AI editorial plate for Cambridge TCG (2026-12-11)",
  },
  "card-authentication-microscope": {
    id: "card-authentication-microscope",
    src: "/images/blog/card-authentication-microscope.jpg",
    width: 1344,
    height: 756,
    alt: "Jeweler's 30x loupe and 365nm UV beam inspecting an exploded trading card cardstock core and etched foil layer.",
    caption: "Multi-Layer Cardstock & Optical Loupe Forensics",
    credit: "AI editorial plate for Cambridge TCG (2026-12-11)",
  },
  "graded-slab-forensics": {
    id: "graded-slab-forensics",
    src: "/images/blog/graded-slab-forensics.jpg",
    width: 1344,
    height: 756,
    alt: "Encapsulated transparent acrylic card slabs under angled studio light highlighting clean ultrasonic perimeter welds.",
    caption: "Graded Slab Weld Seam & Security Hologram Forensics",
    credit: "AI editorial plate for Cambridge TCG (2026-12-11)",
  },
  "scam-detection-workbench": {
    id: "scam-detection-workbench",
    src: "/images/blog/scam-detection-workbench.jpg",
    width: 1344,
    height: 756,
    alt: "Forensic collector inspection desk with Vernier caliper, pocket gram scale, 365nm UV torch, and foil wrapper seam.",
    caption: "Collector Anti-Scam Inspection Workbench",
    credit: "AI editorial plate for Cambridge TCG (2026-12-11)",
  },
};

function showcaseUrl(id: string): string | null {
  return GALLERY_SHOWCASE.find((item) => item.id === id)?.image_url ?? null;
}

function showcaseSource(id: string): string | undefined {
  return GALLERY_SHOWCASE.find((item) => item.id === id)?.source_url;
}

function onePieceLocal(cardNumber: string): string | null {
  return ONE_PIECE_CARDS.find((card) => card.cardNumber === cardNumber)?.src ?? null;
}

export const BOOSTER_SET_DOSSIERS: readonly BoosterSetDossier[] = [
  {
    slug: "pokemon-evolving-skies",
    gameSlug: "pokemon",
    gameName: "Pokémon TCG",
    pullsSlug: "pokemon",
    setCode: "SWSH07",
    title: "Pokémon Evolving Skies (SWSH07): Chase Hits, Alt-Art Odds & Texture Forensics",
    subtitle: "Why 'Evolving Cries' became the defining modern chase set — and how to inspect Moonbreon and Rayquaza VMAX.",
    releaseEra: "Sword & Shield Era (Aug 2021 · Evergreen Collector Benchmark)",
    regionScope: "International EN (corresponds to JP Eevee Heroes S6a + Skyscraping Perfection S7D + Blue Sky Stream S7R)",
    reviewedOn: "2026-12-11",
    heroPlateId: "booster-set-hits-vault",
    summary:
      "Evolving Skies packs 17 Alternate Art chase cards — led by Umbreon VMAX #215 ('Moonbreon'), Rayquaza VMAX #217, and Sylveon VMAX #211 — into a brutal pre-SV pull structure with zero guaranteed per-box Secret Rare floor. Understanding its real odds explains both its secondary-market premium and why it is the single most counterfeited modern Pokémon set.",
    packAnatomy: {
      cardsPerPack: "10 cards + 1 basic Energy + 1 code card (SWSH-era white/black vs green code cards shifted weight dynamics)",
      packsPerBox: "36 packs per EN booster display (JP Eevee Heroes S6a: 30 packs × 5 cards)",
      boxesPerCase: "6 booster boxes per EN case (216 packs)",
      guaranteedSlots:
        "No official per-box hit floor on EN displays. Unlike the Scarlet & Violet era (3 foils/pack), SWSH packs could yield a non-holo Rare with only 1 reverse holo.",
      publisherDisclosure:
        "The Pokémon Company International publishes zero physical pack probabilities; every figure below comes from large-sample community box openings.",
    },
    hitCards: [
      {
        id: "swsh7-215",
        name: "Umbreon VMAX (Alternate Art Secret)",
        setLabel: "Evolving Skies · SWSH07",
        cardNumber: "215/203",
        rarityTier: "Secret Alternate Art VMAX",
        artist: "KEIICHIRO ITO",
        imageUrl: showcaseUrl("swsh7-215"),
        attribution: SHOWCASE_ATTRIBUTION,
        sourceUrl: showcaseSource("swsh7-215"),
        pullNote: "Any Alt-Art VMAX ~1 in 280+ packs; specific Umbreon VMAX ~1 in 1,666+ packs (~46 booster boxes on average).",
        expertNote:
          "Genuine copies show distinct concentric radial micro-etching circling the moon AND staggered directional shingle texture across the rooftop tower. High-grade centering is notably cleaner than early SWSH sets, driving high PSA 10 populations relative to graded volume.",
        fakeRisk: "extreme",
      },
      {
        id: "swsh7-217",
        name: "Rayquaza VMAX (Alternate Art Secret)",
        setLabel: "Evolving Skies · SWSH07",
        cardNumber: "217/203",
        rarityTier: "Secret Alternate Art VMAX",
        artist: "PLANETA Mochizuki",
        imageUrl: showcaseUrl("swsh7-217"),
        attribution: SHOWCASE_ATTRIBUTION,
        sourceUrl: showcaseSource("swsh7-217"),
        pullNote: "Same Alt-Art VMAX secret pool (~1 in 1,666+ packs for this exact copy).",
        expertNote:
          "Inspect the tight parallel ridge texture sweeping along Rayquaza's emerald coils against the matte sky canopy. Counterfeits flatten this contrast into uniform vertical rainbow gloss.",
        fakeRisk: "extreme",
      },
      {
        id: "swsh7-211",
        name: "Sylveon VMAX (Alternate Art Secret)",
        setLabel: "Evolving Skies · SWSH07",
        cardNumber: "211/203",
        rarityTier: "Secret Alternate Art VMAX",
        artist: "Ryota Murayama",
        imageUrl: showcaseUrl("swsh7-211"),
        attribution: SHOWCASE_ATTRIBUTION,
        sourceUrl: showcaseSource("swsh7-211"),
        pullNote: "Shared Secret Alt-Art VMAX slot (~1 in 280+ packs for any of the 6 Alt-Art VMAX hits).",
        expertNote:
          "Fine textured rings radiate behind the pastel ribbons and crowd of Pokémon. Because the pastel art hides low-resolution ink bleed at arm's length, always verify black-plate typography under a 10x loupe.",
        fakeRisk: "high",
      },
    ],
    pullRates: [
      {
        tier: "Any Alternate Art VMAX (Secret)",
        rate: "~1 in 280–300 packs (~1 per 8 booster boxes)",
        basis: "Large-sample community opening trackers (5,000+ pack aggregates from SWSH07 release waves)",
        confidence: "medium",
        regionNote: "6 Alt-Art VMAX cards split this pool, placing any single target near 1 in 1,666+ packs.",
      },
      {
        tier: "Any Alternate Art V (Full Art)",
        rate: "~1 in 85–100 packs (~1 per 2.5–3 boxes)",
        basis: "Community multi-case break averages; varies across print waves",
        confidence: "medium",
      },
      {
        tier: "Secret Rare (Rainbow / Gold / Alt VMAX combined)",
        rate: "~1 in 40–45 packs (<1 per 36-pack box on average)",
        basis: "Community break consensus; zero-secret boxes are well documented",
        confidence: "medium",
      },
    ],
    expertKnowledge: [
      {
        heading: "Why EN Evolving Skies and JP Eevee Heroes price differently",
        body: "Evolving Skies combined three Japanese sets (Eevee Heroes S6a plus Skyscraping Perfection and Blue Sky Stream) into one sprawling 237-card English checklist. Because EN displays lack Japan's observed 1-SR-or-better per-box floor, English boxes exhibit far wider variance — you can open three sealed EN boxes and pull zero alternate arts.",
      },
      {
        heading: "Singles vs sealed box expected value discipline",
        body: "At ~1 in 1,666 packs for a specific Alt-Art VMAX, chasing Moonbreon by ripping sealed packs has an expected cost multiples higher than purchasing a verified PSA 10 copy outright. Experienced collectors hold sealed Evolving Skies for sealed scarcity rather than pack EV.",
      },
      {
        heading: "Print-wave & loose-pack caution",
        body: "SWSH-era Evolving Skies loose sleeved packs and collection-box packs (Costco tins, Knockout Collections, Poke Ball tins) remain widely circulated, but unverified loose booster packs carry elevated resealing risk as pack prices climb.",
      },
    ],
    printAndQcNotes: [
      "Check top-to-bottom front centering carefully — SWSH Alt-Art VMAX cards frequently skew 60/40 vertically, missing PSA 10's ~55/45 published front standard.",
      "Inspect the back corners under angled LED light for tiny factory white micro-dots on the die-cut edge (especially common on 2021 US-printed waves).",
      "Japanese Eevee Heroes S6a copies use tighter metallic silver-line texture and lighter blue-core cardstock — never judge a JP copy by EN cardstock thickness.",
    ],
    scamAndFakeAdvisory:
      "Umbreon VMAX #215 is among the most heavily counterfeited modern cards in both raw and counterfeit PSA 10 slab form. Always verify concentric moon + roof-shingle texture under raking light, check black-core cardstock edge, and compare physical centering/dots pixel-for-pixel against PSA's official Cert Scan.",
    relatedArticleSlugs: [
      "booster-set-hits-pull-rates-complete-guide",
      "how-to-spot-fake-pokemon-cards-forensic-guide",
      "fake-slabs-cracked-cases-cloned-certs",
    ],
    faqs: [
      {
        question: "What are the real pull rates for Umbreon VMAX Alt Art (Moonbreon) in Evolving Skies?",
        answer: "Community multi-thousand-pack break data places any Alternate Art VMAX around 1 in 280 to 300 packs, and with six Alt-Art VMAX cards sharing that tier, hitting Umbreon VMAX #215 specifically averages roughly 1 in 1,666+ packs (over 45 English booster boxes). TPCi publishes no official odds.",
      },
      {
        question: "What is the fastest way to spot a fake Moonbreon?",
        answer: "Tilt the card under raking light: a genuine copy has crisp concentric fingerprint-like micro-etching radiating around the moon AND distinct shingle lines across the roof tiles. Most counterfeits are smooth, show uniform vertical rainbow glare, or have a coarse uniform grid texture that ignores the art contours.",
      },
    ],
  },
  {
    slug: "pokemon-sv-and-mega-era-hits",
    gameSlug: "pokemon",
    gameName: "Pokémon TCG",
    pullsSlug: "pokemon",
    setCode: "SV01–ME2.5",
    title: "Pokémon Scarlet & Violet to Mega Era: SIRs, Bubble Mew, Mega Hyper Rares & JP God Packs",
    subtitle: "Audited 5,000-pack EN pull rates vs Japanese High-Class 10-pack box floors and God Pack mechanics.",
    releaseEra: "Scarlet & Violet (2023–2025) → Mega Evolution Era (Sept 2025–2026)",
    regionScope: "International EN (36-pack displays & ETBs) + Japan (30-pack regular & 10-pack High-Class boxes)",
    reviewedOn: "2026-12-11",
    heroPlateId: "booster-set-hits-vault",
    summary:
      "From Paldean Fates' Bubble Mew ex and AKIRA EGAWA Charizard ex to Scarlet & Violet's Gardevoir ex and Mega-era Ascended Heroes (Pikachu ex, Mega Gengar ex), modern Pokémon shifted to 3 guaranteed foils per EN pack — while quietly stretching top-tier Mega Hyper Rare odds to ~1 in 1,260 packs.",
    packAnatomy: {
      cardsPerPack: "EN: 10 cards + 1 basic Energy + 1 TCG Live code card · JP: 5 cards (regular) / 7 cards (specialty) / 10 cards (High-Class)",
      packsPerBox: "EN: 36 packs (ETB: 9 packs; Booster Bundle: 6 packs) · JP: 30 packs (regular) / 10 packs (High-Class)",
      boxesPerCase: "EN: 6 booster displays per case (216 packs)",
      guaranteedSlots:
        "EN (official TPCi structure): 4 Commons, 3 Uncommons, 2 Reverse-Holo slots (hits can replace reverse slots), 1 Holo Rare or better. No official per-box hit guarantee. JP regular boxes show a community-observed floor of ≥1 SR+ and ~3 AR per sealed box.",
      publisherDisclosure:
        "Physical odds remain unpublished by TPC/TPCi. Figures below draw from TCGplayer's 5,000-pack Authentication Center samples and community High-Class trackers (Cambridge TCG Pulls Snapshot 2026-07-23).",
    },
    hitCards: [
      {
        id: "sv4pt5-232",
        name: "Mew ex (Special Illustration Rare — 'Bubble Mew')",
        setLabel: "Paldean Fates · SV4.5",
        cardNumber: "232/091",
        rarityTier: "Special Illustration Rare (SIR)",
        artist: "USGMEN",
        imageUrl: showcaseUrl("sv4pt5-232"),
        attribution: SHOWCASE_ATTRIBUTION,
        sourceUrl: showcaseSource("sv4pt5-232"),
        pullNote: "Paldean Fates specialty set (no booster boxes — ETBs/bundles/tins only); specific SIR requires multi-hundred pack volume.",
        expertNote:
          "USGMEN's whimsical turquoise bubble composition became an instant modern grail. Genuine foil shows sparkling micro-glitter texture across the silver borders and raised contour lines around the bubble and Shiny Mew.",
        fakeRisk: "extreme",
      },
      {
        id: "sv4pt5-234",
        name: "Charizard ex (Shiny Special Illustration Rare)",
        setLabel: "Paldean Fates · SV4.5",
        cardNumber: "234/091",
        rarityTier: "Special Illustration Rare (SIR)",
        artist: "AKIRA EGAWA",
        imageUrl: showcaseUrl("sv4pt5-234"),
        attribution: SHOWCASE_ATTRIBUTION,
        sourceUrl: showcaseSource("sv4pt5-234"),
        pullNote: "Headliner SIR of Paldean Fates (SV4.5) alongside Shiny Treasure ex (SV4a) in Japan.",
        expertNote:
          "AKIRA EGAWA's signature painterly brushwork pairs with sharp Tera-crystal geometric etching. Check the faceted crystalline texture against counterfeit prints that blur the flame edges.",
        fakeRisk: "extreme",
      },
      {
        id: "me2pt5-277",
        name: "Pikachu ex (Special Illustration Rare)",
        setLabel: "Ascended Heroes · ME2.5",
        cardNumber: "277",
        rarityTier: "Special Illustration Rare (SIR)",
        artist: "James Turner",
        imageUrl: showcaseUrl("me2pt5-277"),
        attribution: SHOWCASE_ATTRIBUTION,
        sourceUrl: showcaseSource("me2pt5-277"),
        pullNote: "Mega-era SIRs run ~1 in 80 to ~1 in 101 packs (~1 per 2–3 boxes); specific SIR ~1 in 400+ packs.",
        expertNote:
          "Mega-era sets raised the ceiling on top chases while tightening SIR ratios compared to early SV sets. Inspect silver-glitter etched edges cleanly under raking light.",
        fakeRisk: "high",
      },
      {
        id: "me2pt5-284",
        name: "Mega Gengar ex (Special Illustration Rare)",
        setLabel: "Ascended Heroes · ME2.5",
        cardNumber: "284",
        rarityTier: "Special Illustration Rare (SIR)",
        artist: "danciao",
        imageUrl: showcaseUrl("me2pt5-284"),
        attribution: SHOWCASE_ATTRIBUTION,
        sourceUrl: showcaseSource("me2pt5-284"),
        pullNote: "High-demand Mega-era SIR chase (~1 in 80–101 packs for any SIR).",
        expertNote:
          "Dark-palette purple/indigo SIR cards reveal factory print lines and edge whitening mercilessly — examine the top reverse border before buying raw at near-mint premiums.",
        fakeRisk: "high",
      },
      {
        id: "sv1-245",
        name: "Gardevoir ex (Special Illustration Rare)",
        setLabel: "Scarlet & Violet Base · SV01",
        cardNumber: "245/198",
        rarityTier: "Special Illustration Rare (SIR)",
        artist: "Jiro Sasumo",
        imageUrl: showcaseUrl("sv1-245"),
        attribution: SHOWCASE_ATTRIBUTION,
        sourceUrl: showcaseSource("sv1-245"),
        pullNote: "Early SV01 SIRs pulled much easier (~1 in 32 packs) than late-SV & Mega-era sets (~1 in 80–101).",
        expertNote:
          "Part of Jiro Sasumo's celebrated three-card narrative arc (Ralts → Kirlia → Gardevoir ex) — an archetype of collector storytelling that sustains long-term demand.",
        fakeRisk: "moderate",
      },
      {
        id: "sv2-256",
        name: "Meowscarada ex (Special Illustration Rare)",
        setLabel: "Paldea Evolved · SV02",
        cardNumber: "256/193",
        rarityTier: "Special Illustration Rare (SIR)",
        artist: "Kouki Saitou",
        imageUrl: showcaseUrl("sv2-256"),
        attribution: SHOWCASE_ATTRIBUTION,
        sourceUrl: showcaseSource("sv2-256"),
        pullNote: "Early-SV era SIR benchmark before later sets tightened SIR frequencies.",
        expertNote:
          "Kouki Saitou's fine linework shows why illustrator pedigree matters alongside meta playability. Paldea Evolved print runs are notorious for faint vertical/horizontal grid print lines on IRs.",
        fakeRisk: "moderate",
      },
    ],
    pullRates: [
      {
        tier: "Double Rare (ex)",
        rate: "~1 in 5 packs (~7 per 36-pack EN box)",
        basis: "TCGplayer 5,000-pack Authentication Center samples (Mega Evolution & Phantasmal Flames)",
        confidence: "high",
      },
      {
        tier: "Illustration Rare (IR)",
        rate: "~1 in 9 packs (~4 per EN box); specific IR ~1 in 118 packs",
        basis: "TCGplayer 5,000-pack samples; stable across 2025–2026 sets",
        confidence: "high",
      },
      {
        tier: "Ultra Rare (Full Art)",
        rate: "~1 in 12 packs (~3 per EN box); specific UR ~1 in 211 packs",
        basis: "TCGplayer 5,000-pack samples",
        confidence: "high",
      },
      {
        tier: "Special Illustration Rare (SIR)",
        rate: "~1 in 80–101 packs (~1 per 2–3 EN boxes); specific SIR ~1 in 400+ packs (Prismatic Evolutions outlier ~1 in 45)",
        basis: "TCGplayer 5,000-pack samples (Mega Evo / Phantasmal) & 1,200-pack sample (Prismatic)",
        confidence: "medium",
        regionNote: "JP regular boxes yield ~1 SR+ guaranteed per sealed box; JP SAR roughly 1 per 1–3 boxes (wider source disagreement).",
      },
      {
        tier: "Mega Hyper Rare (Gold top chase)",
        rate: "~1 in 1,260 packs (~1 per 35 EN boxes ≈ 1 per 6 cases)",
        basis: "TCGplayer 5,000-pack Mega-era samples (vs SV-era Golds around ~1 in 180)",
        confidence: "medium",
      },
      {
        tier: "Japanese High-Class God Packs (Terastal Fest SV8a / MEGA Dream M2a)",
        rate: "Low-confidence range: roughly 1 in 250 to 1 in 2,000 packs depending on set — expect zero in a single box",
        basis: "Unpublished by TPC; community trackers & retailer reports diverge widely",
        confidence: "low",
        regionNote: "Japan specialty/high-class sets only (not standard EN expansions; EN 151 had 'demigod' 3-card evolution packs).",
      },
    ],
    expertKnowledge: [
      {
        heading: "Beware modeled pull-rate aggregators",
        body: "Some online trackers publish modeled or user-self-reported rates (where collectors disproportionately log hits and skip dud packs). For Prismatic Evolutions, modeled aggregators claimed ~1 in 3 packs for hits that TCGplayer's 1,200-pack controlled sample measured near ~1 in 45. Always check sample size and methodology before calculating box EV.",
      },
      {
        heading: "Why loose Japanese booster packs are a structural trap",
        body: "Because sealed Japanese booster boxes carry a near-deterministic floor (≥1 SR/SAR/UR per 30-pack regular box), unscrupulous sellers open a box until they hit the single SR/SAR pack and then sell the remaining 15–25 sealed packs individually as 'unweighed loose packs'. Never buy loose JP packs expecting SR+ odds.",
      },
      {
        heading: "Silver border & texture evolution (SV → Mega)",
        body: "Switching from yellow to silver borders in 2023 unified EN and JP aesthetics and added sparkling glitter-etched silver framing on SIRs — making low-grade counterfeits easier to spot once you know how authentic micro-glitter reflects at 45 degrees.",
      },
    ],
    printAndQcNotes: [
      "Early SV sets (SV01–SV02) suffered visible print-line grids on Illustration Rares; inspect flat colour backgrounds at a 30° angle.",
      "Japanese SV/Mega cards feature finer, deeper etched holo texture and tighter factory centering than US/EU prints — hence higher JP PSA 10 gem rates.",
      "Special sets (Paldean Fates, Prismatic Evolutions) have NO standard 36-pack booster boxes — any listing advertising an 'English Paldean Fates 36-pack Booster Box' is 100% counterfeit.",
    ],
    scamAndFakeAdvisory:
      "Two classic scams dominate this era: (1) fake '36-pack EN booster boxes' for specialty sets that never had booster boxes (Paldean Fates, 151, Prismatic Evolutions), and (2) searched/dead loose Japanese packs dumped after the box's guaranteed SR/SAR was pulled.",
    relatedArticleSlugs: [
      "booster-set-hits-pull-rates-complete-guide",
      "how-to-spot-fake-pokemon-cards-forensic-guide",
      "sealed-tcg-scams-resealed-boxes-dead-packs-ct-scanning",
    ],
    faqs: [
      {
        question: "Do English Pokémon Scarlet & Violet or Mega Era sets have God Packs?",
        answer: "Standard English expansions do not have full Japanese-style God Packs. The notable English exceptions are Scarlet & Violet–151 'demigod packs' (3 IR/SIR cards of one starter evolution line) and Prismatic Evolutions rare multi-SIR packs. Full 9–10 hit God Packs remain primarily a Japanese High-Class set mechanic.",
      },
      {
        question: "Why should I avoid buying loose Japanese Pokémon booster packs online?",
        answer: "Sealed Japanese booster boxes have a rigid community-observed hit ceiling (typically 1 SR/SAR/UR per regular box). Once a seller pulls that hit halfway through a box, the remaining sealed packs are effectively 'dead packs' with near-zero chance of an SR/SAR.",
      },
    ],
  },
  {
    slug: "pokemon-vintage-origins-grails",
    gameSlug: "pokemon",
    gameName: "Pokémon TCG",
    pullsSlug: "pokemon",
    setCode: "BASE–EX15",
    title: "Pokémon Vintage Grails (1999–2007): Base Set, Neo, Skyridge Crystal & Gold Stars",
    subtitle: "Four print waves of Base Set, 1:3 WOTC holo odds, Gold Star 1:72 math, and vintage counterfeit hotspots.",
    releaseEra: "Wizards of the Coast (1999–2003) → EX / POP Era (2003–2007)",
    regionScope: "English WOTC & EX-era print runs",
    reviewedOn: "2026-12-11",
    heroPlateId: "card-authentication-microscope",
    summary:
      "The foundational hits of Pokémon — Mitsuhiro Arita's Base Set Charizard, Hironobu Yoshida's Neo Genesis Lugia & Shining Charizard, Kouki Saitou's Skyridge Crystal Charizard, and Masakazu Fukuda's Gold Stars — anchor the highest-value slab market and attract the most sophisticated counterfeiters, stamp forgers, and pack weighers.",
    packAnatomy: {
      cardsPerPack: "WOTC Base–Neo: 11 cards · EX-era: 9 cards (including 1 reverse holo in most sets)",
      packsPerBox: "36 packs per vintage display",
      boxesPerCase: "6 boxes per vintage case",
      guaranteedSlots:
        "1 Rare slot per pack (~1 in 3 packs upgraded to Holo Rare in Base/Neo — ~12 holos per 36-pack box). EX-era Gold Stars replaced the rare slot at roughly 1 per 2 booster boxes (~1 in 72 packs).",
      publisherDisclosure:
        "WOTC printed approximate rarity slot breakdowns on pack wrappers (e.g. 1 rare, 3 uncommons, 7 commons) without exact secret-rare odds.",
    },
    hitCards: [
      {
        id: "base1-4",
        name: "Charizard",
        setLabel: "Base Set · 1999",
        cardNumber: "4/102",
        rarityTier: "Rare Holo",
        artist: "Mitsuhiro Arita",
        imageUrl: showcaseUrl("base1-4"),
        attribution: SHOWCASE_ATTRIBUTION,
        sourceUrl: showcaseSource("base1-4"),
        pullNote: "~1 in 3 packs for any Holo (16 holos in Base Set → ~1 in 48 packs for Charizard).",
        expertNote:
          "Know the four English Base Set printings cold: (1) 1st Edition Shadowless (no drop shadow on art box right edge, '99' in copyright), (2) Shadowless Unlimited, (3) Unlimited (drop shadow, '1999 Wizards'), (4) UK 4th Print ('1999–2000 Wizards').",
        fakeRisk: "extreme",
      },
      {
        id: "base1-2",
        name: "Blastoise",
        setLabel: "Base Set · 1999",
        cardNumber: "2/102",
        rarityTier: "Rare Holo",
        artist: "Ken Sugimori",
        imageUrl: showcaseUrl("base1-2"),
        attribution: SHOWCASE_ATTRIBUTION,
        sourceUrl: showcaseSource("base1-2"),
        pullNote: "~1 in 48 Base Set packs (~0.75 per 36-pack box).",
        expertNote:
          "Ken Sugimori illustrated 44 of Base Set's 102 cards. Check the starfield holo dynamically under tilt — static star coordinates matching the TCGplayer scan mean an instant proxy fake.",
        fakeRisk: "extreme",
      },
      {
        id: "neo1-9",
        name: "Lugia",
        setLabel: "Neo Genesis · Dec 2000",
        cardNumber: "9/111",
        rarityTier: "Rare Holo",
        artist: "Hironobu Yoshida",
        imageUrl: showcaseUrl("neo1-9"),
        attribution: SHOWCASE_ATTRIBUTION,
        sourceUrl: showcaseSource("neo1-9"),
        pullNote: "1st Edition Neo Genesis Lugia has notoriously severe factory print lines across the smooth blue-silver cosmos holo.",
        expertNote:
          "Because factory print lines and roller scratches plagued Neo Genesis's large open holo background, genuine PSA 10 1st Edition Lugias command one of the steepest 9-to-10 multipliers in the entire hobby — making cracked-slab swaps and surface polishing major risks.",
        fakeRisk: "extreme",
      },
      {
        id: "neo4-107",
        name: "Shining Charizard",
        setLabel: "Neo Destiny · 2002",
        cardNumber: "107/105",
        rarityTier: "Triple-Star Shining Secret",
        artist: "Hironobu Yoshida",
        imageUrl: showcaseUrl("neo4-107"),
        attribution: SHOWCASE_ATTRIBUTION,
        sourceUrl: showcaseSource("neo4-107"),
        pullNote: "Secret triple-star Shining cards averaged roughly ~1 per 12–18 packs (2–3 per box across the 8 Shining cards).",
        expertNote:
          "Unlike normal holos where the background shines, Neo Shining cards apply textured metallic silver-foil exclusively to the Pokémon figure itself against a matte art backdrop — counterfeits almost always foil the whole artwork box.",
        fakeRisk: "extreme",
      },
      {
        id: "ecard3-146",
        name: "Charizard (Crystal Type)",
        setLabel: "Skyridge · 2003",
        cardNumber: "146/144",
        rarityTier: "Secret Crystal Rare",
        artist: "Kouki Saitou",
        imageUrl: showcaseUrl("ecard3-146"),
        attribution: SHOWCASE_ATTRIBUTION,
        sourceUrl: showcaseSource("ecard3-146"),
        pullNote: "Final WOTC expansion with a famously short print run; Crystal holos are among the scarcest WOTC box pulls.",
        expertNote:
          "Skyridge's e-Reader dot-code border strips along the left and bottom edges are razor-sharp on genuine cards; fakes blur the fine barcode dot matrix.",
        fakeRisk: "extreme",
      },
      {
        id: "ex15-100",
        name: "Charizard ★ δ (Gold Star)",
        setLabel: "EX Dragon Frontiers · 2006",
        cardNumber: "100/101",
        rarityTier: "Rare Holo Star (Gold Star)",
        artist: "Masakazu Fukuda",
        imageUrl: showcaseUrl("ex15-100"),
        attribution: SHOWCASE_ATTRIBUTION,
        sourceUrl: showcaseSource("ex15-100"),
        pullNote: "EX-era Gold Stars pulled around ~1 in 72 packs (~1 per 2 booster boxes) across the set's Gold Star pool.",
        expertNote:
          "Every Gold Star (all 25 booster Stars + POP 5 Umbreon/Espeon) was drawn by Masakazu Fukuda. Genuine Gold Star foil covers the gold star icon, border highlights, and art accents cleanly.",
        fakeRisk: "extreme",
      },
      {
        id: "pop5-17",
        name: "Umbreon ★ (Gold Star)",
        setLabel: "POP Series 5 · 2007",
        cardNumber: "17/17",
        rarityTier: "POP Prize Pack Gold Star (Non-Holo EN)",
        artist: "Masakazu Fukuda",
        imageUrl: showcaseUrl("pop5-17"),
        attribution: SHOWCASE_ATTRIBUTION,
        sourceUrl: showcaseSource("pop5-17"),
        pullNote: "Distributed only in 2-card Pokémon Organized Play tournament packs — never in standard retail booster boxes.",
        expertNote:
          "Crucial authentication trap: English POP Series 5 Umbreon ★ and Espeon ★ are NON-HOLO cards (unlike Japanese PLAY promo holos). Any 'holo English POP 5 Umbreon Gold Star' is automatically a counterfeit.",
        fakeRisk: "extreme",
      },
    ],
    pullRates: [
      {
        tier: "WOTC Holo Rare (Base / Jungle / Fossil / Neo)",
        rate: "~1 in 3 packs (~12 per 36-pack box)",
        basis: "Long-established box collation across thousands of documented WOTC box breaks",
        confidence: "high",
      },
      {
        tier: "Specific Base Set Holo (e.g. Charizard #4)",
        rate: "~1 in 48 packs (16 holos in pool × 1:3 holo rate)",
        basis: "Arithmetic from 1:3 holo collation assuming uniform sheet distribution",
        confidence: "medium",
      },
      {
        tier: "EX-era Gold Star",
        rate: "~1 in 72 packs (~0.5 per 36-pack box)",
        basis: "Community collector & distributor consensus across 2004–2007 EX booster breaks",
        confidence: "medium",
      },
    ],
    expertKnowledge: [
      {
        heading: "Vintage pack weighing is real — buy 'unweighed' loose packs as light",
        body: "WOTC and early EX booster packs contain no variable-weight code cards. Because holofoil adds ~0.2–0.5 grams, a 0.01g pocket scale reliably separates 'heavy' (likely holo) from 'light' packs. Treat any loose online vintage pack advertised as 'unweighed' as a light pack unless it comes straight from a live, sealed box break.",
      },
      {
        heading: "The 1st Edition Shadowless rule catches fake stamps immediately",
        body: "Every authentic English Base Set 1st Edition holo (except the starter-deck Machamp) is Shadowless — meaning NO dark drop-shadow along the right side of the art frame, thinner HP font, and '1999' repeated in the bottom copyright ('©1995, 96, 98, 99'). A Base Set Charizard with BOTH a 1st Edition stamp AND a right-hand art shadow is an altered/forged stamp scam.",
      },
    ],
    printAndQcNotes: [
      "Neo Genesis & Base Set 2 holos frequently show subtle vertical/horizontal factory print lines straight out of the pack.",
      "Vintage WOTC cards are prime targets for trimming (slicing 0.5mm off frayed yellow borders) and subtle surface pressing — always measure exact 63mm × 88mm width/height against a known authentic WOTC card.",
    ],
    scamAndFakeAdvisory:
      "Vintage grails face all four scam vectors simultaneously: static-scan Etsy proxies, fake 1st Edition stamps applied to Unlimited copies, weighed/resealed vintage packs, and cracked/cloned PSA 9–10 slabs. Never buy a high-value vintage raw card without loupe edge, rosette, and dimension checks.",
    relatedArticleSlugs: [
      "how-to-spot-fake-pokemon-cards-forensic-guide",
      "modified-cards-trimmed-inked-pressed-restored",
      "fake-slabs-cracked-cases-cloned-certs",
    ],
    faqs: [
      {
        question: "Can a genuine English 1st Edition Base Set Charizard have a shadow on the art border?",
        answer: "No. Every genuine English 1st Edition Base Set card (except the pre-constructed deck Machamp) is Shadowless. A 1st Edition stamp on a shadowed English Base Set Charizard is either a fake card or a counterfeit stamp added to an Unlimited card.",
      },
      {
        question: "Why is English POP Series 5 Umbreon Gold Star non-holo?",
        answer: "Unlike booster-box EX Gold Stars and the Japanese PLAY promo Umbreon, English POP Series 5 prize packs printed Umbreon ★ and Espeon ★ without holofoil. A holographic English POP 5 Umbreon is a known counterfeit tell.",
      },
    ],
  },
  {
    slug: "pokemon-lost-origin-silver-tempest",
    gameSlug: "pokemon",
    gameName: "Pokémon TCG",
    pullsSlug: "pokemon",
    setCode: "SWSH11–12",
    title: "Pokémon Lost Origin (SWSH11) & Silver Tempest (SWSH12): Trainer Gallery & VSTAR Chases",
    subtitle: "Giratina VSTAR, Lugia VSTAR, the Trainer Gallery reverse-slot engine, and late-SWSH print-quality notes.",
    releaseEra: "Late Sword & Shield Era (Sept–Nov 2022)",
    regionScope: "International EN (36-pack displays; JP Lost Abyss S11 & Paradigm Trigger S12)",
    reviewedOn: "2026-12-11",
    heroPlateId: "booster-set-hits-vault",
    summary:
      "Lost Origin and Silver Tempest closed the yellow-border Sword & Shield era with two iconic headliners (Giratina & Lugia) paired with a 30-card Trainer Gallery subset that inserts hits into the reverse-holo slot — creating dramatic double-hit packs while keeping top Alternate Art V odds painfully steep.",
    packAnatomy: {
      cardsPerPack: "10 cards + 1 basic Energy/VSTAR marker + 1 TCG Live code card (black-border vs white-border code card split)",
      packsPerBox: "36 packs per EN booster box",
      boxesPerCase: "6 boxes per case",
      guaranteedSlots:
        "No official per-box hit guarantee. Trainer Gallery (TG01–TG30) cards occupy the reverse-holo slot, allowing a Trainer Gallery hit AND a main-set V/VSTAR/Alt Art in the same pack.",
      publisherDisclosure: "No official physical probabilities published by TPCi; community break samples below.",
    },
    hitCards: [
      {
        id: "swsh11-212",
        name: "Giratina VSTAR (Secret Rare)",
        setLabel: "Lost Origin · SWSH11",
        cardNumber: "212/196",
        rarityTier: "Secret Rare Gold / VSTAR",
        artist: "5ban Graphics",
        imageUrl: showcaseUrl("swsh11-212"),
        attribution: SHOWCASE_ATTRIBUTION,
        sourceUrl: showcaseSource("swsh11-212"),
        pullNote: "Secret Rare tier sits near ~1 in 36–45 packs; set headliner Giratina V Alt Art (#186) runs ~1 in 700+ packs.",
        expertNote:
          "Lost Origin's US print runs are famous for heavily off-center cuts and faint roller/print lines across foil surfaces. Cleanly centered Giratina hits command outsized graded premiums.",
        fakeRisk: "high",
      },
      {
        id: "swsh12-202",
        name: "Lugia VSTAR (Secret Rare)",
        setLabel: "Silver Tempest · SWSH12",
        cardNumber: "202/195",
        rarityTier: "Secret Rare Rainbow / VSTAR",
        artist: "PLANETA Mochizuki",
        imageUrl: showcaseUrl("swsh12-202"),
        attribution: SHOWCASE_ATTRIBUTION,
        sourceUrl: showcaseSource("swsh12-202"),
        pullNote: "Silver Tempest Secret Rare pool sits near ~1 in 36–40 packs; Lugia V Alt Art (#186) averages ~1 in 680+ packs.",
        expertNote:
          "Rainbow Secret Rares feature fine etched diagonal/curved contour ridges over metallic foil — counterfeit rainbow cards look plasticky and lack sharp silver contour texture around the borders.",
        fakeRisk: "high",
      },
    ],
    pullRates: [
      {
        tier: "Trainer Gallery card (Reverse-Holo Slot)",
        rate: "~1 in 8–9 packs (~4 per 36-pack box)",
        basis: "Multi-thousand-pack community break aggregates (Lost Origin / Silver Tempest)",
        confidence: "medium",
      },
      {
        tier: "Secret Rare (Rainbow / Gold)",
        rate: "~1 in 36–45 packs (~0.8–1 per box)",
        basis: "Community break consensus across late-SWSH sets",
        confidence: "medium",
      },
      {
        tier: "Specific Headliner Alt-Art V (Giratina V #186 / Lugia V #186)",
        rate: "~1 in 680–750 packs (~19–21 boxes on average)",
        basis: "Large-sample community opening trackers (TCGplayer / PokeBeach release data)",
        confidence: "medium",
      },
    ],
    expertKnowledge: [
      {
        heading: "Why Trainer Gallery improved pack feel without fixing top-chase math",
        body: "Inserting Trainer Gallery hits into the reverse-holo slot raised total hits per box to ~12–15 cards, making Lost Origin and Silver Tempest feel far more rewarding to open than Evolving Skies — yet pulling the single headline Alt-Art V still demands ~20 booster boxes on average.",
      },
      {
        heading: "SWSH Black vs White Code Card mechanics",
        body: "Late Sword & Shield packs used black-bordered code cards for Holo Rare+ main-slot pulls and white-bordered code cards for non-holo Rares (though a white-bordered pack could STILL contain a Trainer Gallery hit in the reverse slot). Missing or mismatched code cards in a sealed pack are a classic resealing red flag.",
      },
    ],
    printAndQcNotes: [
      "Silver Tempest early error boxes briefly distributed all-hit/unusual collation packs in select retail blisters — verify provenance on unusually cheap loose packs.",
      "Check back edge die-cuts under raking light; dull blades on late-2022 US runs caused frayed top corners straight from factory packs.",
    ],
    scamAndFakeAdvisory:
      "Beware fake rainbow-foil and alt-art singles from SWSH11–12 sold in 'bulk collector lots' on social marketplaces; real Rainbow & Gold Secret Rares have distinct etched tactile ridges you can feel gently across the surface (never scratch) and see sharply under a 10x loupe.",
    relatedArticleSlugs: [
      "booster-set-hits-pull-rates-complete-guide",
      "how-to-spot-fake-pokemon-cards-forensic-guide",
    ],
    faqs: [
      {
        question: "Can a white-bordered code card pack in Lost Origin or Silver Tempest still have a hit?",
        answer: "Yes. White-bordered code cards indicate a non-holo Rare in the main slot, but Trainer Gallery (TG01–TG30) hits live in the reverse-holo slot independently of the code card colour.",
      },
    ],
  },
  {
    slug: "one-piece-booster-architecture",
    gameSlug: "one-piece",
    gameName: "One Piece TCG",
    pullsSlug: "one-piece",
    setCode: "OP01–OP16",
    title: "One Piece TCG Booster Hits: JP vs EN Box Math, Carton Patterns, Manga Rares & SPs",
    subtitle: "Why EN 12-card boxes and JP 6-card boxes cannot be compared directly, plus 12-box carton math and dead-box risks.",
    releaseEra: "Romance Dawn (OP01) → The Time of Battle (OP16) & PRB-01/02 (2022–2026)",
    regionScope: "English (12 cards/pack, 288/box) + Japanese (6 cards/pack, 144/box)",
    reviewedOn: "2026-12-11",
    heroPlateId: "booster-set-hits-vault",
    summary:
      "One Piece TCG's rigid 12-box carton patterns make its hit economy unlike Pokémon or Magic. Between JP 6-card packs and EN 12-card packs, 2-hit vs 3-hit English boxes, SP reprints, regional Treasure Rares, and OP-16's 3+1 Manga Rares, knowing the carton structure protects collectors from dead-box dumping and high-end Manga Rare proxies.",
    packAnatomy: {
      cardsPerPack: "EN: 12 cards/pack ($4.99 MSRP) · JP: 6 cards/pack (¥220) — EN boxes hold double the cards (288 vs 144)",
      packsPerBox: "24 packs per main booster box (both EN & JP). PRB-01 Premium Booster differs (EN 20 packs × 10 cards).",
      boxesPerCase: "12 boxes per sealed case/carton (both EN & JP — ignore outdated guides claiming 6-box cases).",
      guaranteedSlots:
        "Bandai prints zero official odds or slot guarantees. Community-observed regularity: ~1 R+ per EN pack, ~7–9 SRs per EN box (JP: ~3–4 SRs), and 2–3 major hit slots (SEC / Alt-Art Parallel / Leader Parallel / SP) per EN box.",
      publisherDisclosure:
        "Bandai publishes set composition counts only (e.g., OP-16: C45 / UC30 / R26 / SR10 / SEC2 / L6 / SP6 / TR1 / DON1) and 'cards are randomly inserted'. Every rate below is community-derived.",
    },
    hitCards: [
      {
        id: "OP01-025",
        name: "Roronoa Zoro",
        setLabel: "Romance Dawn · OP01 (Official EN Sample)",
        cardNumber: "OP01-025",
        rarityTier: "SR (Super Rare · Base & Parallel Chase Lineage)",
        artist: null,
        imageUrl: onePieceLocal("OP01-025"),
        attribution: ONE_PIECE_EDITORIAL_REVIEW.credit,
        sourceUrl: "https://en.onepiece-cardgame.com/cardlist/?search=true&freewords=OP01-025",
        pullNote: "Base SR ~7–9 per EN box; Alt-Art SR Parallels share the ~2 parallels/box slot.",
        expertNote:
          "OP-01 Romance Dawn established pre-errata ('Blue Bottom' booster box) vs post-errata ('White Bottom') collector splits. Check exact wording on early OP-01 Leaders and SRs before pricing.",
        fakeRisk: "high",
      },
      {
        id: "OP01-016",
        name: "Nami",
        setLabel: "Romance Dawn · OP01 (Official EN Sample)",
        cardNumber: "OP01-016",
        rarityTier: "R / Parallel Alt-Art Chase Lineage",
        artist: null,
        imageUrl: onePieceLocal("OP01-016"),
        attribution: ONE_PIECE_EDITORIAL_REVIEW.credit,
        sourceUrl: "https://en.onepiece-cardgame.com/cardlist/?search=true&freewords=OP01-016",
        pullNote: "R-Parallels occupy the alt-art hit slot (~1 per 4 JP boxes; ~2 total parallels per EN box).",
        expertNote:
          "Pre-errata OP-01 Nami Alternate Art ('Look at 5 cards from the top of your deck') vs revised wording carries a steep collector spread — inspect text and copyright sharpness closely.",
        fakeRisk: "high",
      },
      {
        id: "ST01-001",
        name: "Monkey.D.Luffy",
        setLabel: "Straw Hat Crew · ST01 (Official EN Sample)",
        cardNumber: "ST01-001",
        rarityTier: "Leader (Iconic Protagonist / Manga Rare Benchmark)",
        artist: null,
        imageUrl: onePieceLocal("ST01-001"),
        attribution: ONE_PIECE_EDITORIAL_REVIEW.credit,
        sourceUrl: "https://en.onepiece-cardgame.com/cardlist/?search=true&freewords=ST01-001",
        pullNote: "Manga Rare / Comic Parallel Luffy printings (e.g. OP-05 Gear 5, OP-09, OP-11/13) run ~1 per 2–6 EN cases (~1 per 6–8 JP cartons).",
        expertNote:
          "Manga Rare Luffy variants are the #1 counterfeit target in One Piece TCG. Always inspect the embossed 'ONE PIECE CARD GAME' corner stamp, Bandai micro-font spacing, and rigid ~2.0g cardstock weight.",
        fakeRisk: "extreme",
      },
    ],
    pullRates: [
      {
        tier: "SR (Super Rare)",
        rate: "~7–9 per EN 24-pack box (~1 per 3 packs)",
        basis: "Aggregator guides citing community box data (no published sample sizes)",
        confidence: "low",
        regionNote: "JP 144-card box yields ~3–4 SR (half the card count of an EN box).",
      },
      {
        tier: "SEC (Base Secret Rare)",
        rate: "~0.5–1 per EN box (~5–8 per 12-box EN case)",
        basis: "Community aggregator estimates + documented EN OP-16 case (sources vary ~2x)",
        confidence: "low",
        regionNote: "JP box: 0–1 SEC observed; JP OP-16 SEC Parallel ~1 per 13 boxes.",
      },
      {
        tier: "Alt-Art Parallels (R / SR / Leader)",
        rate: "~2 per EN box; Leader Parallel ~2 per JP carton (~1 per 6 boxes)",
        basis: "Community aggregates (JP OP-16 gamepedia + EN case breaks)",
        confidence: "medium",
      },
      {
        tier: "SP (Special Card)",
        rate: "~1–2 per 12-box case (set-dependent; OP-05 ran ~2–3, OP-07 ~1, JP OP-16 ~1 per 9 boxes)",
        basis: "Community case-break aggregates; single-case variance is wide",
        confidence: "low",
      },
      {
        tier: "Manga Rare / Comic Parallel (コミパラ)",
        rate: "EN: roughly 1 per 2–6 cases (wide disagreement); JP OP-16: ~1 per 100 boxes (~1 per 8 cartons)",
        basis: "Community estimates & JP carton tracking — no clean large sample exists",
        confidence: "low",
        regionNote: "OP-16 carries 3 Admiral MRs + 1 event MR, so pulling a specific Admiral is ~3x rarer than hitting any MR.",
      },
      {
        tier: "Ultra-Chase Gold / Red Manga (e.g. OP-13)",
        rate: "Roughly 1 per 30–40 JP cartons (~360–480 boxes)",
        basis: "JP community carton aggregates (tiny effective sample — directional only)",
        confidence: "low",
      },
      {
        tier: "TR (Treasure Rare)",
        rate: "EN: ~1 per 12-box case; JP OP-16 debut: ~1 per 75 boxes (~1 per 6 cartons)",
        basis: "EN aggregator consensus + JP OP-16 community data (6x gap unresolved)",
        confidence: "low",
        regionNote: "TR was non-Japanese only (EN/CN/FR with different cards) from OP-06 to OP-15; debuted in JP with OP-16.",
      },
    ],
    expertKnowledge: [
      {
        heading: "Carton mapping & the 'Dead Box' secondary-market trap",
        body: "Because One Piece cases follow semi-structured hit distributions (for instance, roughly 1–2 SPs and 0–1 Manga Rare per 12-box case), unethical sellers crack a sealed 12-box carton until the SP, Treasure Rare, or Manga Rare surfaces, then list the remaining unopened boxes individually at full market price. Buy loose boxes only from trusted local game stores or sealed-case sources.",
      },
      {
        heading: "Never compare JP per-box rates to EN per-box rates",
        body: "An English booster box contains 288 cards (24 × 12) while a Japanese box holds 144 cards (24 × 6). A typical JP box contains 1 major parallel/SEC hit (with ~25% double-hit boxes), whereas EN boxes typically contain 2–3 hits. Always normalize by card count or case cost.",
      },
      {
        heading: "God Packs in PRB-01 / PRB-02 / OP-13",
        body: "Special One Piece sets such as PRB-01/02 (containing full Manga Rare God Packs) and OP-13 introduced ultra-rare all-hit packs. No official rate exists; treat God Packs as lottery anomalies rather than box EV.",
      },
    ],
    printAndQcNotes: [
      "Bandai prints One Piece cards in Japan on thicker, stiffer cardstock (~0.33–0.35mm, ~1.95g) with noticeably cleaner centering and higher PSA 10 / BGS 9.5–10 gem rates than US-printed Pokémon.",
      "Watch for subtle raised texture alignment on Leader Parallels and Manga Rares — genuine printing aligns raised varnish cleanly to character outlines without ink ghosting.",
    ],
    scamAndFakeAdvisory:
      "Manga Rare proxies (OP-01 Shanks, OP-05 Gear 5 Luffy, OP-09 Shanks/Buggy/Blackbeard/Luffy) flood online marketplaces both raw and inside counterfeit PSA 10 / BGS Black Label slabs. Always verify Bandai micro-font spacing (`BANDAI MADE IN JAPAN`), embossed corner stamp crispness, cardstock stiffness, and official Cert Scans.",
    enrichWithDbGallery: true,
    relatedArticleSlugs: [
      "booster-set-hits-pull-rates-complete-guide",
      "how-to-spot-fake-one-piece-cards-manga-rares",
      "fake-slabs-cracked-cases-cloned-certs",
      "sealed-tcg-scams-resealed-boxes-dead-packs-ct-scanning",
    ],
    faqs: [
      {
        question: "How many boxes are in a One Piece TCG booster case?",
        answer: "Both English and Japanese main booster cases (cartons) contain 12 booster boxes (24 packs per box). Some outdated aggregator blogs wrongly cite 6-box cases.",
      },
      {
        question: "Why are loose One Piece booster boxes risky to buy from unknown online sellers?",
        answer: "Case-level chase hits (SPs, Treasure Rares, Manga Rares) cluster predictably within 12-box cases. Once a breaker pulls the case hit(s) from the first few boxes, the remaining sealed boxes have sharply reduced upside and are often resold as 'unsearched' loose boxes.",
      },
    ],
  },
  {
    slug: "magic-play-collector-boosters",
    gameSlug: "magic",
    gameName: "Magic: The Gathering",
    pullsSlug: "magic",
    setCode: "FDN / INR / FIN",
    title: "Magic: The Gathering Play & Collector Boosters: Official Odds, Special Guests & Serialized Chases",
    subtitle: "One of the only TCG publishers releasing slot-by-slot collation math — and the hidden traps in Collector-only chases.",
    releaseEra: "Play Booster Era (2024–2026: Foundations, Innistrad Remastered, FINAL FANTASY)",
    regionScope: "Global EN / JP / EU (US, Belgian & Japanese print facilities)",
    reviewedOn: "2026-12-11",
    heroPlateId: "booster-set-hits-vault",
    summary:
      "Wizards of the Coast is one of just two major publishers to publish exact slot-by-slot probabilities in official 'Collecting [Set]' articles. Understanding the 2025 shift to 30-pack Play Boosters, the retirement of The List, Special Guests at 1.5%, and language-gated Collector Booster serialized cards prevents costly buying mistakes.",
    packAnatomy: {
      cardsPerPack: "Play Booster: 14 playable cards + 1 token/ad (65%) or art card (30% / 5% signed) · Collector Booster: 15 premium/foil/alt-art cards",
      packsPerBox: "30 Play Boosters per display since Aetherdrift (Feb 2025; previously 36 in 2024) · 12 packs per Collector Booster box",
      boxesPerCase: "6 displays per case (distributor convention)",
      guaranteedSlots:
        "Per Play Booster: 6–7 Commons, 3 Uncommons, 1 guaranteed Rare/Mythic, 1 Non-Foil Wildcard (~17–21% Rare+), 1 Traditional Foil Wildcard (~6–7% Rare+), 1 Land (20% foil).",
      publisherDisclosure:
        "YES — WotC publishes exact percentages per slot in official 'Collecting [Set]' articles, omitting only exact odds for Serialized cards ('less than 1% of Collector Boosters').",
    },
    hitCards: [
      {
        id: "mtg-spg-slot",
        name: "Special Guests (SPG) — 10-Card Reprint Tier",
        setLabel: "Standard Play & Collector Boosters",
        cardNumber: "SPG-01..10",
        rarityTier: "Special Guest Mythic Reprint",
        artist: "Multiple commissioned artists",
        imageUrl: null,
        attribution: "Structural dossier entry — publisher artwork withheld pending field-level source rights.",
        pullNote: "1.5% of Play Boosters (~1 in 64 packs, non-foil) · 5.5% of Foundations Collector Booster special slot (foil).",
        expertNote:
          "Since Bloomburrow (July 2024) retired The List, Special Guests are the ONLY extra-set cards in standard Play Boosters.",
        fakeRisk: "moderate",
      },
      {
        id: "mtg-serialized-headliner",
        name: "Serialized Headliners (e.g. /500 Edgar Markov · Golden Chocobo)",
        setLabel: "Collector Boosters Only (2025–2026)",
        cardNumber: "XXX / 500 (or set-specific)",
        rarityTier: "Serialized Double-Rainbow / Specialty Foil",
        artist: "Set-specific showcase artists",
        imageUrl: null,
        attribution: "Structural dossier entry — publisher artwork withheld pending field-level source rights.",
        pullNote: "Officially 'less than 1% of Collector Boosters' — NEVER appears in Play Boosters.",
        expertNote:
          "Always read the fine print on language gating: FINAL FANTASY's serialized Golden Chocobo appears ONLY in English-language Collector Boosters, not Japanese or European boxes.",
        fakeRisk: "high",
      },
      {
        id: "mtg-bonus-sheet",
        name: "Bonus Sheet Reprints (e.g. FINAL FANTASY Through the Ages)",
        setLabel: "Select Premier Sets (FIN / STA / BRO)",
        cardNumber: "Bonus Sheet Slot",
        rarityTier: "Uncommon (63.25%) · Rare (29.75%) · Mythic (7%)",
        artist: "Archive & commissioned illustrators",
        imageUrl: null,
        attribution: "Structural dossier entry — publisher artwork withheld pending field-level source rights.",
        pullNote: "1 in 3 Play Boosters in FINAL FANTASY (set-dependent — not every release carries a bonus sheet).",
        expertNote:
          "Bonus sheet mythics compress prices on older EDH staples during peak opening weeks, creating a predictable 3–6 week post-release buying window for singles.",
        fakeRisk: "moderate",
      },
    ],
    pullRates: [
      {
        tier: "Mythic Rare (Main Rare Slot)",
        rate: "~1 in 7 packs (14.3% in Foundations; ~12% in Final Fantasy) → ~4–6 Mythics per 30-pack box incl. wildcards",
        basis: "Official WotC 'Collecting Foundations' & 'Collecting Final Fantasy' articles",
        confidence: "high",
      },
      {
        tier: "Non-Foil Wildcard Upgrade to Rare/Mythic",
        rate: "~20.8% in Foundations (Rare 16.3% + Borderless R 1.6% + Mythic 2.6% + Borderless M 0.3%)",
        basis: "Official WotC Collecting Foundations disclosure",
        confidence: "high",
      },
      {
        tier: "Special Guests (Non-Foil, Play Booster)",
        rate: "1.5% of Play Boosters (~1 in 64 packs ≈ 1 per 2+ boxes)",
        basis: "Official WotC slot disclosure",
        confidence: "high",
      },
      {
        tier: "Serialized Cards (Collector Booster Only)",
        rate: "'Less than 1% of Collector Boosters' (exact denominator unpublished; print counts e.g. 500 disclosed)",
        basis: "Official WotC disclosure (deliberately bounded)",
        confidence: "high",
        regionNote: "Check language locks (e.g. Golden Chocobo is English Collector Boosters only).",
      },
    ],
    expertKnowledge: [
      {
        heading: "Three print facilities mean three legitimate textures",
        body: "WotC prints cards in the US (Cartamundi Texas), Belgium (Cartamundi Turnhout), and Japan (Kobe). Japanese-printed MTG cards have a smoother satin-matte finish, slightly brighter colour saturation, and different UV glow than US prints — so never accuse a Japanese-printed Booster Fun card of being fake without running the Green Dot and 'T' tests first.",
      },
      {
        heading: "Play Booster pack count dropped from 36 to 30 in 2025",
        body: "Starting with Aetherdrift (Feb 2025), Play Booster boxes dropped from 36 packs to 30 packs. When comparing historical box prices or calculating Mythic yields (~36–40 Rares/Mythics per 30-pack box), adjust your per-pack cost basis rather than comparing raw box tags.",
      },
    ],
    printAndQcNotes: [
      "Traditional foil curling ('Pringling') varies sharply by humidity and print facility (US foils curl inward in dry air, outward in humidity; Japanese foils generally sit flatter).",
      "Holofoil oval security stamps on 2015+ Rares/Mythics occasionally sit slightly off-center from the factory — check micro-planeswalker pattern inside the stamp rather than relying solely on centering.",
    ],
    scamAndFakeAdvisory:
      "MTG counterfeiting concentrates heavily on Reserve List staples (Dual Lands, Moxen, Gaea's Cradle), Fetch/Shock Lands, and Modern/Commander staples — including sophisticated blue-core proxies and rebacked Collector's Edition cards. Always run both the 30x Loupe Green Dot Test AND the 'T' Test.",
    relatedArticleSlugs: [
      "booster-set-hits-pull-rates-complete-guide",
      "mtg-green-dot-test-t-test-rebacks",
      "modified-cards-trimmed-inked-pressed-restored",
    ],
    faqs: [
      {
        question: "Can you pull a serialized Magic card from a Play Booster?",
        answer: "No. Wizards of the Coast restricts numbered serialized cards exclusively to Collector Boosters (and sometimes specific languages of Collector Boosters, such as English-only Golden Chocobos in FINAL FANTASY).",
      },
      {
        question: "Does The List still appear in 2025–2026 MTG Play Boosters?",
        answer: "No. WotC retired The List starting with Bloomburrow (July 2024). Only the 10-card Special Guests (SPG) sheet remains in that Play Booster slot at 1.5%.",
      },
    ],
  },
  {
    slug: "yugioh-core-vs-rarity-collection",
    gameSlug: "yu-gi-oh",
    gameName: "Yu-Gi-Oh!",
    pullsSlug: "yu-gi-oh",
    setCode: "TCG / OCG / RA05",
    title: "Yu-Gi-Oh! TCG vs OCG Booster Hits: Rigid OCG Boxes, Starlights & Rarity Collections",
    subtitle: "Why Japanese OCG boxes behave deterministically while TCG boxes rely on foil-slot probability and chase rarity cycles.",
    releaseEra: "Post-25th Anniversary Era (2024–2026: Alliance Insight, Justice Hunters, Blazing Dominion, Rarity Collection 5)",
    regionScope: "TCG (International, 9-card packs / 24-pack box) vs OCG (Japan/Asia, 5-card packs / 30-pack box)",
    reviewedOn: "2026-12-11",
    heroPlateId: "booster-set-hits-vault",
    summary:
      "Few players realize how radically Yu-Gi-Oh!'s Japanese OCG and Western TCG economies diverge: OCG core boxes follow near-deterministic collation (6 Super / 3 Ultra / 2 Secret / 1 Ultimate), whereas TCG boxes pair a guaranteed 9th-slot foil with wildly volatile Starlight Rare chase odds and all-foil Rarity Collection reprints.",
    packAnatomy: {
      cardsPerPack: "TCG core: 9 cards (8 Commons + 1 guaranteed Super Rare or better) · OCG core: 5 cards (4 Commons + 1 R or better)",
      packsPerBox: "TCG: 24 packs/box · OCG: 30 packs/box (+1 Bonus Pack on 1st-print boxes)",
      boxesPerCase: "TCG: 12 boxes/case · OCG: 24 boxes/carton",
      guaranteedSlots:
        "TCG guarantees 1 Super Rare+ in the 9th slot of every core pack (~24 foils/box). OCG boxes yield ~12–13 foils with rigid community-observed counts (~6 Super, ~3 Ultra, ~2 Secret, ~1 Ultimate Relief).",
      publisherDisclosure:
        "Konami lists set rarity counts ('10 Secret Rares, 14 Ultra Rares') without systematic probabilities, with rare one-off social disclosures (e.g. ~1 in 4 packs for Platinum Secret Rare in Rarity Collection II).",
    },
    hitCards: [
      {
        id: "ygo-starlight-chase",
        name: "Starlight Rare (TCG Top Core Chase)",
        setLabel: "TCG Core Boosters (2019 → 2026)",
        cardNumber: "Core Set Variants",
        rarityTier: "Starlight Rare (Full-Card Sparkle Foil)",
        artist: "Studio Dice / Konami",
        imageUrl: null,
        attribution: "Structural dossier entry — publisher artwork withheld pending field-level source rights.",
        pullNote: "Historically ~1 per 1–2 cases (12–24 boxes); 2026 post-QCSR sets (e.g. Blazing Dominion) show higher early community pulls (small sample, low confidence).",
        expertNote:
          "Replaces a foil slot without reducing normal Secret Rare count. Verify crisp diagonal/horizontal prismatic foil sheen across the borders and flush gold 1st-Ed Eye of Anubis stamp.",
        fakeRisk: "high",
      },
      {
        id: "ygo-qcsr-retirement",
        name: "Quarter Century Secret Rare (QCSR / 25thシク)",
        setLabel: "2023 – Mid-2025 Commemorative Window (Retired)",
        cardNumber: "25th Anniversary Variants",
        rarityTier: "Quarter Century Secret Rare",
        artist: "Studio Dice / Konami",
        imageUrl: null,
        attribution: "Structural dossier entry — publisher artwork withheld pending field-level source rights.",
        pullNote: "Wound down officially after Quarter Century Stampede & Alliance Insight (Spring 2025).",
        expertNote:
          "Genuine QCSRs carry a subtle 25th-anniversary diagonal watermark embossed inside the effect text box PLUS champagne-gold speckled title foil — a key authentication check against regular Secret Rares.",
        fakeRisk: "high",
      },
      {
        id: "ygo-ultimate-relief",
        name: "Ultimate Rare & Prismatic Collector's Rare",
        setLabel: "OCG Core Boxes (~1/box) & TCG Rarity Collections",
        cardNumber: "Core & RA01–RA05",
        rarityTier: "Deep-Relief Embossed / 3D Varnish Foil",
        artist: "Studio Dice / Konami",
        imageUrl: null,
        attribution: "Structural dossier entry — publisher artwork withheld pending field-level source rights.",
        pullNote: "OCG core boxes deliver ~1 Ultimate Relief per 30-pack box; TCG Rarity Collection 5 (Apr 2026) guarantees 1 variant-art card per 5-card all-foil pack.",
        expertNote:
          "Traditional Ultimate Rares have unmistakable physical embossing impressions detectable gently on the reverse side — counterfeits almost never replicate genuine relief dies.",
        fakeRisk: "moderate",
      },
    ],
    pullRates: [
      {
        tier: "TCG Ultra Rare (Core Booster)",
        rate: "~1 in 6 packs (~3–4 per 24-pack box)",
        basis: "Community wiki collation + 2026 opening samples (Blazing Dominion)",
        confidence: "medium",
        regionNote: "OCG: rigid ~3 Ultras per 30-pack box.",
      },
      {
        tier: "TCG Secret Rare (Core Booster)",
        rate: "~1 in 12 packs (~2 per 24-pack box, occasionally 3)",
        basis: "Community collation consensus + 2026 box openings",
        confidence: "medium",
        regionNote: "OCG: ~2 Secrets per 30-pack box (near-deterministic).",
      },
      {
        tier: "Starlight Rare (TCG Top Chase)",
        rate: "Classic era ~1 per 2 cases (~24 boxes); 2026 small samples suggest richer rates (~1 per 3 boxes in Blazing Dominion, n=10+)",
        basis: "Cardmarket Phantom Rage box math vs small 2026 sneak-peek sample — treat 2026 rate as low confidence",
        confidence: "low",
      },
      {
        tier: "Platinum Secret Rare (Rarity Collection II Reference)",
        rate: "Approx. 1 in 4 packs (2 upgrade chances per 9-card all-foil pack)",
        basis: "Official @YuGiOh_TCG publisher announcement (May 2024)",
        confidence: "high",
      },
      {
        tier: "Holographic Rare (OCG Exclusive)",
        rate: "~2 per 24-box carton (~1 per 12 boxes)",
        basis: "JP community carton-level tracking",
        confidence: "medium",
      },
    ],
    expertKnowledge: [
      {
        heading: "The TCG 'Short Print' & Rarity Bump reality",
        body: "Konami routinely bumps cards that were affordable Commons or Super Rares in Japan's OCG up to Secret Rare chase slots in the Western TCG — inflating competitive deck prices until a Mega Tin or Rarity Collection reprint arrives 10–18 months later.",
      },
      {
        heading: "Small-size dimensions (59mm × 86mm) & Asian-English (AE) backs",
        body: "Yu-Gi-Oh! cards are physically smaller than standard Pokémon/MTG/One Piece cards (59mm × 86mm vs 63mm × 88mm). Additionally, Konami's Asian-English (AE) prints carry OCG backs and are NOT tournament-legal in Western TCG events — verify the back logo before paying TCG prices.",
      },
    ],
    printAndQcNotes: [
      "European-printed TCG cards generally display richer contrast, deeper embossing, and darker ink saturation than North American prints — a real factory difference, not a fake tell.",
      "Inspect the bottom-right Eye of Anubis foil stamp under 10x magnification: 1st Edition must be Gold, Unlimited must be Silver.",
    ],
    scamAndFakeAdvisory:
      "Classic LOB/MRD 1st Edition vintage holos (Blue-Eyes White Dragon, Dark Magician) and high-end Starlight Rares are heavily faked, and rigid OCG boxes mean loose JP/OCG packs are routinely searched. Always verify the Eye of Anubis alternating micro-text and exact 59×86mm cut.",
    relatedArticleSlugs: [
      "booster-set-hits-pull-rates-complete-guide",
      "yugioh-lorcana-dragon-ball-authentication-guide",
      "sealed-tcg-scams-resealed-boxes-dead-packs-ct-scanning",
    ],
    faqs: [
      {
        question: "Why do Japanese OCG Yu-Gi-Oh! boxes have more predictable hits than English TCG boxes?",
        answer: "OCG 30-pack boxes use tightly controlled collation yielding roughly 6 Super, 3 Ultra, 2 Secret, and 1 Ultimate Rare per sealed box. English TCG 24-pack boxes have probabilistic per-pack foil upgrades and much wider chase variance.",
      },
    ],
  },
  {
    slug: "lorcana-and-dragon-ball-hits",
    gameSlug: "lorcana",
    gameName: "Disney Lorcana & Dragon Ball Fusion World",
    pullsSlug: "lorcana",
    setCode: "LGR Set 1–10 · DBF FB01–07",
    title: "Disney Lorcana (Enchanted, Epic, Iconic) & Dragon Ball Fusion World Chase Architecture",
    subtitle: "Comparing Ravensburger's 4-box case Enchanted/Iconic ladder with Bandai's 12-box Fusion World SCR chase structure.",
    releaseEra: "Lorcana Set 1–10 (2023–2026) · Fusion World FB01–FB07+ (2024–2026)",
    regionScope: "Global EN/FR/DE (Lorcana) · Global EN/JP 12-card parity (Fusion World)",
    reviewedOn: "2026-12-11",
    heroPlateId: "booster-set-hits-vault",
    summary:
      "Two fast-growing modern collector ecosystems with sharply different chase math: Lorcana's Set 9 'Fabled' expanded its top ladder with Epic and ultra-scarce Iconic cards (~1 per 15+ cases) above Enchanted (~1 per 4-box case), while Dragon Ball Super Fusion World mirrors One Piece's 12-card/24-pack Bandai architecture with SCR★ and gold-foil Super Alt-Arts.",
    packAnatomy: {
      cardsPerPack: "Lorcana: 12 cards (6 C, 3 UC, 2 R+, 1 Foil) · Fusion World: 12 cards (1 foil R+ slot + digital client code)",
      packsPerBox: "24 packs per booster display for both games",
      boxesPerCase: "Lorcana: 4 boxes/case (96 packs) · Fusion World: 12 boxes/case (288 packs)",
      guaranteedSlots:
        "Lorcana: 2 Rare-or-higher slots + 1 foil slot (Enchanted/Iconic occupy the foil slot). Fusion World: 1 R+ foil per pack; unlike DBS Masters, Fusion World has NO God Rare tier.",
      publisherDisclosure: "Neither Ravensburger nor Bandai publishes official per-rarity probability charts.",
    },
    hitCards: [
      {
        id: "lgr-enchanted-tier",
        name: "Enchanted Alternate-Art Foils (205+/204)",
        setLabel: "Disney Lorcana · Every Main Set (Set 1 → Set 10)",
        cardNumber: "205–222 / 204",
        rarityTier: "Enchanted (Full-Art Rainbow Cold Foil)",
        artist: "Commissioned Disney-licensed illustrators",
        imageUrl: null,
        attribution: "Structural dossier entry — publisher artwork withheld pending field-level source rights.",
        pullNote: "~1 per 96–100 packs (~22% of boxes, ~62–64% of 4-box cases contain ≥1).",
        expertNote:
          "First Chapter Elsa – Spirit of Winter (#207) is the #1 Lorcana counterfeit target. Inspect the split tip of the artist quill icon, inkwell border notches, and crisp black-plate text over the foil.",
        fakeRisk: "extreme",
      },
      {
        id: "lgr-iconic-tier",
        name: "Iconic Tier (e.g. Fabled Mickey & Minnie Connected Art)",
        setLabel: "Disney Lorcana · Set 9 'Fabled' & Set 10+",
        cardNumber: "2 per set (Secret Range)",
        rarityTier: "Iconic (Lore-Star Foil + 3D Hot-Stamp)",
        artist: "Commissioned Lorcana illustrators",
        imageUrl: null,
        attribution: "Structural dossier entry — publisher artwork withheld pending field-level source rights.",
        pullNote: "Roughly ~1 per 15+ cases (~1 in 1,400–1,500 packs — low-confidence early order of magnitude).",
        expertNote:
          "Custom lore-star holographic pattern paired with physical 3D hot-stamping makes genuine Iconics dramatically harder to counterfeit cleanly than flat Set 1 Enchanteds.",
        fakeRisk: "high",
      },
      {
        id: "dbf-scr-super-alt",
        name: "SCR★ & Gold-Foil Super Alt-Art",
        setLabel: "Dragon Ball Super Fusion World · FB01–FB07+",
        cardNumber: "SCR★ / Super Alt-Art",
        rarityTier: "Secret Rare Super Alt-Art (Gold Foil Embossed)",
        artist: "Bandai / Bird Studio illustrators",
        imageUrl: null,
        attribution: "Structural dossier entry — publisher artwork withheld pending field-level source rights.",
        pullNote: "Base SCR ~1 per 1–3 boxes (anecdotal); Super Alt-Art sits at multi-case chase scarcity.",
        expertNote:
          "Don't confuse Dragon Ball Super 'Masters' (which has God Rares and older card backs) with 'Fusion World' (distinct sleek frame, digital code card in every pack, identical 12-card structure in both JP and EN).",
        fakeRisk: "moderate",
      },
    ],
    pullRates: [
      {
        tier: "Lorcana Legendary",
        rate: "~18–19% of packs (~4–5 per 24-pack box)",
        basis: "Community polls (u/Narzghal 479–700+ box trackers via The Gamers Lodge)",
        confidence: "medium",
      },
      {
        tier: "Lorcana Enchanted",
        rate: "~1 per 96–100 packs (~22% of boxes; ~62–64% of 4-box cases)",
        basis: "Community product-level trackers (trust box/case figures over inflated single-pack self-reports)",
        confidence: "medium",
      },
      {
        tier: "Lorcana Epic (Set 9+)",
        rate: "DISPUTED: ~1 in 16 packs to ~1 in 100 packs across sources",
        basis: "Conflicting aggregator vs Beckett estimates; no large clean dataset yet",
        confidence: "low",
      },
      {
        tier: "Lorcana Iconic (Set 9+)",
        rate: "~1 per 15+ cases (~1 in 1,400–1,500 packs)",
        basis: "Early community & Beckett reports (order-of-magnitude only)",
        confidence: "low",
      },
      {
        tier: "Dragon Ball Fusion World SCR (Base)",
        rate: "Sub-1 per box (~1 per 1–3 boxes directionally; exact rate unpublished)",
        basis: "Anecdotal community openings; Bandai publishes no rates",
        confidence: "low",
      },
    ],
    expertKnowledge: [
      {
        heading: "Selection bias in single-pack pull polls",
        body: "In r/Lorcana community trackers, single-pack self-reports showed Enchanted rates nearly double the sealed box/case rate (1.5–2% vs ~1%). Why? People who buy one pack at Target and pull an Enchanted immediately log it; people who pull nothing rarely fill out a survey. Always rely on sealed box and case aggregates.",
      },
      {
        heading: "Lorcana First Chapter boxes lacked exterior shrink wrap",
        body: "Early First Chapter (2023) Lorcana booster boxes shipped without plastic shrink wrap — using only perforated cardboard flaps (later sets added tape/wrap improvements). Never mistake genuine Set 1 flap construction for tampering, and conversely inspect early Set 1 glue seams extra carefully for cleanly re-glued boxes.",
      },
    ],
    printAndQcNotes: [
      "Lorcana Enchanted fakes frequently fail on the fine artist quill nib and the subtle shading grid inside Strength/Willpower icons.",
      "Fusion World cards share Bandai's stiff ~2.0g Japanese cardstock and crisp gold-foil stamping — check matte/gloss contrast on SCR★ borders.",
    ],
    scamAndFakeAdvisory:
      "First Chapter Enchanted Elsa, Maui, and Tinker Bell proxies are widespread on secondary marketplaces and occasionally slip into unverified local trades. Inspect the split-tip artist quill under 10x magnification and verify card weight (~2.0g foil).",
    relatedArticleSlugs: [
      "booster-set-hits-pull-rates-complete-guide",
      "yugioh-lorcana-dragon-ball-authentication-guide",
    ],
    faqs: [
      {
        question: "What are the odds of pulling an Enchanted card in a single Disney Lorcana booster box?",
        answer: "Community box-level data across Reign of Jafar and Fabled shows roughly 21–22% of 24-pack booster boxes contain an Enchanted (~1 in 96–100 packs), meaning nearly four out of five single boxes contain none.",
      },
    ],
  },
];

export function getBoosterSetBySlug(slug: string): BoosterSetDossier | undefined {
  return BOOSTER_SET_DOSSIERS.find((set) => set.slug === slug);
}

export function getBoosterSetsByGame(gameSlug: string): BoosterSetDossier[] {
  return BOOSTER_SET_DOSSIERS.filter((set) => set.gameSlug === gameSlug);
}
