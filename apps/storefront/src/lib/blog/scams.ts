/**
 * Comprehensive TCG Scam Forensics Encyclopedia & Graded Slab Security Matrix.
 *
 * Covers every major real-world fraud vector across raw cards, graded slabs,
 * modified/restored cards, sealed product manipulation, and marketplace scams.
 * Written purely for collector defense — never teaches reproduction steps,
 * focuses squarely on mechanics, physical red flags, and verification steps.
 */

import type { ScamFamily, ScamVectorEntry, SlabSecurityProfile } from "./types";

export const SCAM_FAMILY_META: Readonly<
  Record<ScamFamily, { label: string; badge: string; summary: string }>
> = {
  "fake-slabs": {
    label: "Fake & Tampered Slabs",
    badge: "SLAB FRAUD",
    summary:
      "Counterfeit acrylic cases, real slabs pried open and card-swapped ('slab harvesting'), and stolen cert numbers with spoofed QR phishing domains.",
  },
  "counterfeit-cards": {
    label: "Counterfeit Raw Cards",
    badge: "RAW FAKES",
    summary:
      "From glossy mass-market knockoffs to aged blue-core 'superfakes', static-scan holos, and Etsy/AliExpress proxies laundered into real trades.",
  },
  "modified-cards": {
    label: "Modified, Altered & Restored Cards",
    badge: "ALTERATIONS",
    summary:
      "Genuine cards secretly trimmed, inked along whitened edges, heat-pressed, chemically polished, rebacked, or stamped with counterfeit 1st Edition marks.",
  },
  "sealed-and-market": {
    label: "Sealed Product & Marketplace Scams",
    badge: "SEALED & TRADE",
    summary:
      "Heat-gun resealed boxes and packs, pack weighing/CT-scanning, dead-box case dumping, rigged mystery bags, and buyer return-swap fraud.",
  },
};

export const SLAB_SECURITY_PROFILES: readonly SlabSecurityProfile[] = [
  {
    grader: "PSA",
    certLookupUrl: "https://www.psacard.com/cert",
    labelSecurity: [
      "Dual-tone Lighthouse fugitive-ink hologram in the upper-center silver bar (alternates cleanly between bright/dark 'PSA' micro-pattern on tilt).",
      "365nm UV-reactive fugitive ink: hidden `PSA` logos illuminate clearly along the top red border strip and across the reverse label under 365nm blacklight.",
      "Crisp official font geometry: check the modern `G` (no spur tail on newer Lighthouse labels), sharp `2`, clean spacing in `GEM MT 10`, and consistent kerning in the cert number.",
      "Micro-printed `PSA` hairline security pattern running horizontally along the red border frames (visible under 10x–30x loupe — fakes render it as a solid or broken red line).",
    ],
    caseAndWeldChecks: [
      "Crystal-clear continuous ultrasonic weld seam around the acrylic perimeter — NOT cloudy white frosting or irregular liquid glue residue.",
      "Embossed `PSA` mold mark cleanly molded into the bottom-right front acrylic corner.",
      "Snug internal rails holding the card cleanly without loose rattling or pry marks along the corner seams.",
    ],
    commonScamPattern:
      "Two dominant scams: (1) full counterfeit slabs bearing a CLONED real cert number copied from an eBay listing (passes basic text lookup!), and (2) authentic PSA 10 slabs cracked open, swapped with a proxy or PSA 6 card, and re-glued with cyanoacrylate.",
    scanComparisonTip:
      "NEVER stop at confirming the cert exists in PSA's database. Open the official high-res Cert Scan and compare exact front/back centering, tiny white corner specks, and unique holo star/swirl coordinates pixel-for-pixel against the card in your hand.",
  },
  {
    grader: "BGS (Beckett)",
    certLookupUrl: "https://www.beckett.com/grading/card-lookup",
    labelSecurity: [
      "Metallic foil label stock corresponding strictly to grade tier: Silver (8.5–9), Gold (9.5–10), and Black with gold foil lettering (Pristine 10 Black Label — all four subgrades 10).",
      "Crisp alignment of the four subgrade boxes (Centering, Corners, Edges, Surface) with uniform font spacing and clean foil lustre.",
      "Verify cert number, exact card description, and individual subgrade scores directly on Beckett's registry.",
    ],
    caseAndWeldChecks: [
      "Genuine BGS slabs encase the card inside a snug clear archival inner Mylar sleeve within a heavy, thick two-piece rigid acrylic case.",
      "Check perimeter seams under angled light for uniform factory sonic weld without cloudy superglue blooms or split corner ledges.",
    ],
    commonScamPattern:
      "Counterfeit 'BGS Black Label 10' slabs for Moonbreon and One Piece Manga Rares sold at 30–50% below market — frequently missing the internal archival sleeve or showing dull printed yellow ink instead of real gold metallic label foil.",
    scanComparisonTip:
      "Because BGS Black Labels carry extreme multiples over PSA 10, require uncut multi-angle video showing the metallic gold label reflection, inner sleeve edges, and card surface texture before paying.",
  },
  {
    grader: "CGC Cards",
    certLookupUrl: "https://www.cgccards.com/certlookup",
    labelSecurity: [
      "Modern black-and-white (Gem Mint 10) or black-and-gold (Pristine 10) labels featuring crisp embedded holographic security elements and a clean QR/barcode linking strictly to `cgccards.com`.",
      "Older blue CGC labels (pre-July 2023) remain authentic but use the legacy 9.5 Gem Mint scale; verify the cert's generation matches the label colour.",
    ],
    caseAndWeldChecks: [
      "CGC slabs are prized for optical-grade crystal clarity with clean, tight ultrasonic edge seams and minimal internal glare.",
      "Inspect the welded edges for whitening/frosting stress marks that signal forced prying or acetone re-sealing.",
    ],
    commonScamPattern:
      "Label swaps or cracked-case swaps on Pristine 10 chases, plus spoofed QR codes redirecting mobile browsers to lookalike verification domains.",
    scanComparisonTip:
      "CGC archives high-resolution front AND back imaging on modern certifications — always match the card's exact borders, centering, and holo pattern directly against CGC's archived scans.",
  },
  {
    grader: "TAG",
    certLookupUrl: "https://my.taggrading.com",
    labelSecurity: [
      "Laser-engraved clear acrylic header (no paper insert label to swap) paired with an engraved QR code resolving directly to `my.taggrading.com`.",
      "Full DIG (Digital Imaging & Grading) forensic report maps every detected microscopic surface/edge defect and centering measurement.",
    ],
    caseAndWeldChecks: [
      "Inspect optical clarity of the laser-etched header and perimeter seam integrity for cracking or resealing stress.",
      "Cross-check the card's physical defects directly against the public DIG defect overlay map.",
    ],
    commonScamPattern:
      "Phishing QR redirects or photo-only listings using stolen DIG report screenshots for a different physical copy.",
    scanComparisonTip:
      "Match the card's exact centering ratios and micro-flaw coordinates listed in the DIG report directly to the physical card.",
  },
];

export const SCAM_VECTORS: readonly ScamVectorEntry[] = [
  // ── FAMILY 1: FAKE & TAMPERED SLABS ──────────────────────────────────
  {
    id: "full-counterfeit-slabs",
    family: "fake-slabs",
    familyLabel: "Fake & Tampered Slabs",
    title: "Full Counterfeit Graded Slabs (AliExpress / Replica Cases)",
    severity: "critical",
    affectedGames: "Pokémon · One Piece · Magic · Yu-Gi-Oh! · Lorcana · Sports",
    howItWorks:
      "Scammers order replica acrylic slabs pre-loaded with counterfeit chase cards (Moonbreon, Gear 5 Manga Luffy, 1st Ed Charizard, Enchanted Elsa) and printed imitation PSA/BGS/CGC labels bearing a real cert number scraped from a genuine auction.",
    redFlags: [
      "Missing or flat grey Lighthouse hologram that does not shift light/dark on tilt.",
      "Zero UV reaction on the PSA red header strip under a 365nm torch.",
      "Incorrect font shapes (wrong 'G', '2', or '7' geometry; bold/thin letter mismatches; solid red border line instead of micro-printed 'PSA' text).",
      "Missing embossed 'PSA' corner mold mark, foggy acrylic clarity, or missing inner Mylar sleeve inside a 'BGS' slab.",
      "Priced suspiciously at 60–75% of recent sold comps with urgent 'need quick cash' framing.",
    ],
    verificationSteps: [
      "Never rely on cert-number lookup alone — check physical UV fugitive ink, Lighthouse hologram tilt, and 10x loupe micro-printing first.",
      "Pull up the official Cert Scan on psacard.com / cgccards.com and compare the card's exact centering, holo swirl, and texture to the scan.",
      "Check whether the seller covered or blurred the cert number/barcode in listing photos — legitimate sellers rarely hide certs except occasionally on ultra-high-value grails, and will provide them on request.",
    ],
    buyerAndSellerDefense:
      "Buy high-value slabs through authenticated escrow channels or inspect in person with a 365nm UV torch and 10x loupe. Confirm the domain manually by typing psacard.com/cert rather than blindly trusting a scanned QR link.",
  },
  {
    id: "cracked-and-swapped-slabs",
    family: "fake-slabs",
    familyLabel: "Fake & Tampered Slabs",
    title: "Cracked & Swapped Real Slabs ('Slab Harvesting')",
    severity: "critical",
    affectedGames: "All high-value graded TCGs",
    howItWorks:
      "A fraudster buys a genuine graded slab (often a PSA 10), carefully cracks open the ultrasonic weld along the top or side seam, removes the real PSA 10 card, inserts a counterfeit card OR a cheaper PSA 6–8 raw copy of the same card, and re-glues the genuine shell shut — so the label, UV ink, and Lighthouse hologram are 100% REAL!",
    redFlags: [
      "White chalky 'frosting', cloudy spiderweb stress cracks, or glossy liquid glue seepage along any perimeter weld seam.",
      "Slight step-edge misalignment where the front and back acrylic halves meet, or tiny pry-tool nicks near the corners.",
      "Card's physical centering, corner whitening, or holo star pattern does NOT match the grading company's official archived Cert Scan.",
      "Card sits crookedly or rattles noticeably inside the slab pocket.",
    ],
    verificationSteps: [
      "Run a bright LED penlight diagonally along all four perimeter edges of the acrylic slab to expose frosty glue lines or stress crazing.",
      "Open the official Cert Scan and compare at least three unique physical landmarks (front L/R border width, back corner whitening dots, vintage holo swirl position).",
      "Inspect the card itself through the acrylic under a 10x loupe for genuine etched texture and crisp black-plate typography.",
    ],
    buyerAndSellerDefense:
      "Even a genuine PSA label with passing UV ink cannot prove the card inside was never swapped. Always inspect all four slab edges AND match the card pixel-for-pixel against the archived scan.",
  },
  {
    id: "cloned-certs-phishing-qr",
    family: "fake-slabs",
    familyLabel: "Fake & Tampered Slabs",
    title: "Cloned Cert Numbers & Spoofed Verification QR Codes",
    severity: "high",
    affectedGames: "All graded slabs (PSA · CGC · BGS · TAG)",
    howItWorks:
      "Counterfeiters print custom QR codes on fake labels that redirect mobile scanners to convincing lookalike phishing websites (e.g. `psa-cert-verify[.]com` instead of `psacard.com`) showing a fabricated 'Verified Authentic PSA 10' page — or clone a high-value real cert across dozens of fake slabs.",
    redFlags: [
      "QR code opens an unfamiliar domain, URL shortener, or hyphenated typo-squatted address instead of official `psacard.com`, `cgccards.com`, `beckett.com`, or `my.taggrading.com`.",
      "Official PSA cert lookup displays a 'Deactivated / Compromised Certification' warning banner.",
      "Identical cert number appearing across multiple active listings from different sellers simultaneously.",
    ],
    verificationSteps: [
      "Type the cert number manually into the grading company's official website instead of tapping a QR redirect.",
      "Search the exact cert number in quotes on Google/eBay sold archives to see if multiple conflicting physical copies share the same cert.",
    ],
    buyerAndSellerDefense:
      "Treat QR codes on unknown slabs as untrusted links. Always navigate directly to the grader's canonical domain and inspect the URL bar before trusting any verification badge.",
  },

  // ── FAMILY 2: COUNTERFEIT RAW CARDS ──────────────────────────────────
  {
    id: "superfakes-and-proxy-laundering",
    family: "counterfeit-cards",
    familyLabel: "Counterfeit Raw Cards",
    title: "High-End 'Superfakes' & Aged Proxy Laundering",
    severity: "critical",
    affectedGames: "Magic (Dual Lands / Reserve List) · One Piece (Manga Rares) · Pokémon (Moonbreon / Vintage)",
    howItWorks:
      "High-resolution 'playtest proxies' printed on blue-core stock (for MTG) or textured metallic sheets (for One Piece / Pokémon) are purchased for $3–$15, intentionally scuffed with light edge playwear to disguise brand-new gloss, and sold as authentic LP/MP raw singles at local trades, shows, or online marketplaces.",
    redFlags: [
      "Card fails the 30x Loupe black-plate separation check (black text shows CMYK dot breakup instead of solid ink).",
      "MTG copy fails the Green Dot left-edge 4-bump check or the 'T' test bottom sawtooth check.",
      "One Piece Manga Rare has fuzzy `BANDAI MADE IN JAPAN` micro-text or missing/sloppy embossed corner stamp.",
      "Artificial 'uniform ageing' — evenly scuffed corners with suspiciously pristine surfaces or odd waxy sheen.",
    ],
    verificationSteps: [
      "Carry a 30x triplet loupe to every card show and in-person high-value trade — never authenticate $100+ raw cards by naked eye alone.",
      "Compare directly against a guaranteed authentic bulk card from the same game and set era (cardstock snap, back contrast, font weight).",
    ],
    buyerAndSellerDefense:
      "At card shows, take 30 seconds at the table with your own loupe and scale before paying. Reputable vendors welcome careful inspection; pressure to rush ('someone else is waiting to buy it') is itself a major red flag.",
  },
  {
    id: "static-scan-holo-fakes",
    family: "counterfeit-cards",
    familyLabel: "Counterfeit Raw Cards",
    title: "Static-Scan Holo Fakes (Copied Marketplace Photos)",
    severity: "high",
    affectedGames: "Pokémon (Base Set / Neo / Gold Stars / Alt Arts) · Yu-Gi-Oh! (LOB/MRD)",
    howItWorks:
      "Counterfeiters download the default high-res listing scan from TCGplayer or PriceCharting and print it directly onto generic metallic rainbow foil. Every holo sparkle dot from the original photograph gets permanently baked into the fake ink layer.",
    redFlags: [
      "Holo stars/sparkles stay fixed in the exact same positions regardless of viewing angle.",
      "Holo star coordinates match the top TCGplayer stock image identically (a statistical impossibility on real vintage cosmos/starlight foil sheets).",
      "Unnatural vertical rainbow 'oil-slick' band cutting straight from top to bottom.",
    ],
    verificationSteps: [
      "Pull up the card's TCGplayer stock image on your phone and compare the exact positions of 3–4 holo stars in the background.",
      "Tilt the card smoothly under directional light — authentic holo stars must flicker on and off dynamically.",
    ],
    buyerAndSellerDefense:
      "Ask online sellers for a 5-second angled video tilting the card under a lamp before buying vintage holos or textured alt arts.",
  },

  // ── FAMILY 3: MODIFIED, ALTERED & RESTORED CARDS ─────────────────────
  {
    id: "trimmed-cards",
    family: "modified-cards",
    familyLabel: "Modified & Altered Cards",
    title: "Trimmed Cards (Micro-Shaved Edges)",
    severity: "critical",
    affectedGames: "Vintage Pokémon (WOTC) · MTG Alpha/Beta/Revised · Vintage Yu-Gi-Oh!",
    howItWorks:
      "To turn a Played card with white edgewear or dinged corners into a 'Mint' grading candidate, alterers use precision rotary cutters or surgical blades to shave 0.2mm–1.0mm off one or more borders — destroying authenticity and causing PSA/BGS/CGC to reject the card as 'N1 Evidence of Trimming'.",
    redFlags: [
      "Card sits slightly narrower or shorter than a known authentic card from the exact same set when stacked flush.",
      "Suspiciously thin border on one side combined with razor-sharp, overly crisp 'freshly sliced' paper edges that don't match the card's surface age.",
      "Subtle wave, bevel angle, or uneven corner curve transition where the cut meets the rounded corner.",
    ],
    verificationSteps: [
      "Stack the suspect card directly on top of a pack-fresh bulk card from the same set/era and check all four edges flush under bright light.",
      "Measure exact width and height with a digital caliper (standard 63.0mm × 88.0mm; Yu-Gi-Oh! 59.0mm × 86.0mm) across top, middle, and bottom to detect taper.",
      "Inspect the edge fiber profile under a 30x loupe — factory die-cuts leave a consistent tiny micro-lip on one side, whereas rotary trimming leaves a flat or angled shear.",
    ],
    buyerAndSellerDefense:
      "Always ask for flat overhead photos of vintage raw cards sitting on a dark contrasting surface (never white) so border proportions and subtle waviness are visible before purchase.",
  },
  {
    id: "inked-and-recolored-edges",
    family: "modified-cards",
    familyLabel: "Modified & Altered Cards",
    title: "Inked / Re-Coloured Borders (Hidden Whitening)",
    severity: "high",
    affectedGames: "MTG Black-Border (Alpha/Beta/Revised) · Pokémon Backs · One Piece Black Borders",
    howItWorks:
      "Sellers touch up white edge nicks or corner dings with permanent black/blue marker, archival pens, or coloured pencil so an MP/HP card photographs as Near Mint — an undisclosed alteration rejected by every major grading house.",
    redFlags: [
      "Dark ink bleeding sideways into the white paper fiber core when viewing the card edge-on under a 10x–30x loupe.",
      "Subtle purple/bronze iridescent sheen (classic Sharpie reflection) under low-angle raking light compared to factory matte black ink.",
      "Distinct fluorescence or dark dead-spot absorption patches along the border under a 365nm UV torch.",
    ],
    verificationSteps: [
      "Inspect all four edges edge-on under 10x–30x magnification — factory ink stops strictly at the printed face, leaving the white outer paper plies clean; touch-up ink wicks into the cut edge.",
      "Sweep a 365nm UV light across the front and back borders to spot mismatched pigment response.",
    ],
    buyerAndSellerDefense:
      "View black-bordered vintage singles under angled raking light AND inspect the edge-on core under a loupe. Marker touch-ups are nearly invisible in flat top-down phone photos.",
  },
  {
    id: "pressed-polished-restored-cards",
    family: "modified-cards",
    familyLabel: "Modified & Altered Cards",
    title: "Heat-Pressed Creases, Chemical Polishes & Undisclosed 'Card Restoration'",
    severity: "high",
    affectedGames: "Pokémon · One Piece · Magic · Yu-Gi-Oh! (All raw grading candidates)",
    howItWorks:
      "Using humidifiers, acrylic plates, heat presses, waxes, or silicone 'card cleaner' sprays, sellers flatten binder dents and buff holo scratches to chase higher grades. Grading companies actively screen for chemical residues, altered gloss, and flattened paper fibers — rejecting treated cards as 'Altered / Evidence of Restoration'.",
    redFlags: [
      "Unnaturally slick, oily, or overly glossy surface finish compared to an untreated copy from the same set.",
      "Faint hairline paper-fiber crack or subtle 'halo' sheen indentation visible only at a 15° raking LED angle where a crease/dent was pressed flat.",
      "Softened or partially crushed micro-etching texture on modern Pokémon/One Piece textured foils.",
      "Chemical/solvent odour or uneven UV fluorescence patches across the card surface.",
    ],
    verificationSteps: [
      "Hold the card nearly horizontal (15° angle) under a single bright pinpoint LED light and roll slowly across both front and back to reveal pressed-out dents and gloss patches.",
      "Avoid buying 'mystery restoration kits' or raw grails advertised with buzzwords like 'professionally cleaned' or 'pressed for grading' unless you accept ungradable altered status.",
    ],
    buyerAndSellerDefense:
      "Never buy raw high-value cards photographed only straight-on inside glossy sleeves or toploaders — sleeves hide pressed dents, holo polish halos, and micro-creases completely.",
  },
  {
    id: "rebacks-and-fake-stamps",
    family: "modified-cards",
    familyLabel: "Modified & Altered Cards",
    title: "Rebacked Cards & Counterfeit 1st Edition / Prerelease Stamps",
    severity: "critical",
    affectedGames: "Vintage MTG (CE/ICE Rebacks) · Vintage Pokémon (Base/Jungle/Fossil/Neo)",
    howItWorks:
      "Two classic high-dollar alterations: (1) splitting a cheaper gold-bordered MTG Collector's Edition card and gluing its face onto a real Beta/Alpha back; (2) applying a forged '1st Edition', 'STAFF', or 'Prerelease' foil/ink stamp onto an authentic Unlimited card to multiply its price 5x–10x.",
    redFlags: [
      "MTG card weighs >1.95g (normal non-foil ~1.75g) or shows an edge seam / patchy light translucency from adhesive.",
      "English Base Set Pokémon card showing BOTH a '1st Edition' stamp AND a right-side art-box drop shadow (impossible on authentic EN Base Set except Machamp).",
      "Stamp ink sitting raised/glossy ON TOP of the surface clear coat, wrong alignment against the art frame, or peeling foil edges under 30x magnification.",
    ],
    verificationSteps: [
      "Verify weight on a 0.01g scale and inspect all edges at 30x for lamination seams on vintage MTG.",
      "Compare exact stamp geometry, kerning, and horizontal/vertical alignment pixel-for-pixel against PSA Cert Scans of confirmed genuine stamped examples.",
    ],
    buyerAndSellerDefense:
      "For stamped vintage cards (1st Ed WOTC, Prerelease Raichu/Clefable, Staff promos) and Alpha/Beta MTG rares, insist on independent third-party authentication or verified side-by-side loupe + scale inspection.",
  },

  // ── FAMILY 4: SEALED PRODUCT & MARKETPLACE SCAMS ─────────────────────
  {
    id: "resealed-boxes-and-packs",
    family: "sealed-and-market",
    familyLabel: "Sealed & Marketplace Scams",
    title: "Resealed Booster Boxes & Tampered Loose Packs",
    severity: "critical",
    affectedGames: "Pokémon · One Piece · Magic · Yu-Gi-Oh! · Lorcana",
    howItWorks:
      "Scammers carefully open factory booster boxes or individual foil packs (often using heat or razor slits along bottom flaps), extract all chase hits, refill packs with bulk/GI Joe/weighted cardboard, and re-shrink boxes with a heat gun or re-glue pack crimps.",
    redFlags: [
      "Thick, puckered, uneven melted plastic seams or loose baggy shrink wrap; missing, blurry, or easily flaking Pokémon Poké Ball logos (authentic factory Poké Ball ink can rub off mildly with heavy handling, but fake wrap uses wrong ball size, missing `®`, or brittle crunchy PVC film).",
      "Box bottom flaps showing shiny hot-glue strings, torn cardboard underneath a re-glued tab, or mismatched print lot numbers across packs inside the box.",
      "Loose packs with glue residue inside the crimp, vertical crimp ridges where the set uses horizontal ridges (or double-crimped misalignments), tiny pinholes near the flap, or cards facing backward / missing code cards.",
      "Listings for products that NEVER EXISTED — e.g. '36-Pack English Booster Box' for Pokémon specialty sets like 151, Paldean Fates, or Prismatic Evolutions.",
    ],
    verificationSteps: [
      "Verify the exact official product format first (does this set even have a 36-pack box? Does this era use shrink wrap, tape seals, or tear strips?).",
      "Inspect all six faces of shrink wrap — check seam position, wrap tightness, logo crispness, and bottom cardboard glue seams under bright light.",
      "Weigh sealed booster boxes against known authentic sealed box weights for that exact set before opening or paying.",
    ],
    buyerAndSellerDefense:
      "Buy high-value sealed boxes only from established distributors, trusted local game stores, or reputable verified collectors — and film an uncut continuous unboxing video showing shipping label, seals, and first pack openings if buying online.",
  },
  {
    id: "weighed-scanned-dead-boxes",
    family: "sealed-and-market",
    familyLabel: "Sealed & Marketplace Scams",
    title: "Pack Weighing, Metal-Detecting, CT Scanning & Dead-Box Case Dumping",
    severity: "high",
    affectedGames: "Vintage Pokémon · Japanese Pokémon · One Piece · Yu-Gi-Oh! OCG · Lorcana",
    howItWorks:
      "Even without breaking a single seal, sellers exploit physics and collation: (1) weighing vintage/JP packs to 0.01g or sweeping packs with sensitive metal-detectors to cherry-pick holos; (2) industrial CT scanning high-dollar vintage packs/boxes to read exact cards inside; (3) opening sealed 12-box One Piece or 30-pack JP Pokémon boxes until the guaranteed case/box hit is pulled, then dumping the remaining 'dead' sealed boxes or loose packs at full market price.",
    redFlags: [
      "Loose Japanese Pokémon packs or loose One Piece packs sold individually online below box-break ratios (almost always dead packs remaining after the box SR/SAR/Parallel was pulled).",
      "Individual 'unsearched' vintage WOTC packs sold loose without unbroken box-break provenance (assume light unless verified).",
      "Loose One Piece or Weiss Schwarz booster boxes sold by heavy case-breakers at suspiciously sharp discounts right after release week.",
    ],
    verificationSteps: [
      "Never buy loose Japanese Pokémon packs or loose Bandai packs expecting normal hit odds — stick to factory-sealed boxes (or sealed cases for case-hit games).",
      "For vintage sealed packs/boxes over £300, demand box-break provenance or authenticated sealed encapsulation rather than trusting 'found in attic — unweighed!' listings.",
    ],
    buyerAndSellerDefense:
      "Understand the box/case math of every game before buying sealed product: when a box has a deterministic hit floor (JP Pokémon, Yu-Gi-Oh! OCG) or predictable carton ceiling (One Piece), loose units carry massive adverse-selection bias.",
  },
  {
    id: "marketplace-breaks-and-return-swaps",
    family: "sealed-and-market",
    familyLabel: "Sealed & Marketplace Scams",
    title: "Live-Break Rigging, Mystery-Bag Inflation & Buyer Return-Swap Fraud",
    severity: "high",
    affectedGames: "All TCGs (Online Marketplaces, Live-Stream Breaks, Social Trades)",
    howItWorks:
      "Online commerce creates two-sided scams: (1) Dishonest sellers run bait-and-switch listings, off-camera live-break pack swaps, shill bidding, or 'mystery bags' whose advertised 'floor/average value' cites peak PSA 10 comps for damaged raw cards — or lure buyers off-platform to unprotected bank transfers / Friends & Family payments. (2) Dishonest buyers receive a genuine high-value card or slab, file an 'Item Not As Described' claim, and mail back a counterfeit or damaged copy.",
    redFlags: [
      "Seller asks you to pay via PayPal Friends & Family, crypto, or bank transfer to 'save on fees' with an unverified stranger.",
      "Mystery packs advertising 'Guaranteed £100 value!' without a verifiable public seeded checklist, transparent floor value, and live unbroken randomization.",
      "Live breaker pulls packs off-camera or cuts camera feed mid-opening.",
      "On seller side: brand-new zero-feedback buyer rushing overnight shipping on a £500+ raw card and immediately claiming damage without clear photos matching your card's centering/back.",
    ],
    verificationSteps: [
      "Always use protected Goods & Services / marketplace authentication guarantees (eBay Authenticity Guarantee, Cardmarket Trustee Service) on high-value purchases.",
      "Sellers: photograph front, back, corners, centering, and slab cert under good lighting AND record continuous uncut packing video before shipping high-value items.",
      "Buyers: record continuous uncut unboxing video showing the sealed shipping label before opening any expensive parcel.",
    ],
    buyerAndSellerDefense:
      "Never move a transaction off a protected platform for a stranger, treat unverified 'mystery bags' as entertainment with near-zero EV, and document unique micro-defects (centering, corner specks, cert scans) on both sides of every high-value shipment.",
  },
];

export function getScamsByFamily(family: ScamFamily): ScamVectorEntry[] {
  return SCAM_VECTORS.filter((scam) => scam.family === family);
}
