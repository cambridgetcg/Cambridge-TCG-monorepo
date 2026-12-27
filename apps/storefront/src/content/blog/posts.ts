import type { EditorialDiagramId } from "@/components/editorial/EditorialDiagram";
import type { TopicIconKind } from "@/components/editorial/TopicIcons";

export type BlogCategory =
  | "Imports & FX"
  | "Grading & Condition"
  | "Seller Margins"
  | "Pull Rates & Math"
  | "Authenticity"
  | "Open Data & MCP";

export interface BlogSection {
  id: string;
  heading: string;
  paragraphs: readonly string[];
  bullets?: readonly string[];
  table?: {
    headers: readonly string[];
    rows: readonly (readonly string[])[];
  };
  steps?: readonly { name: string; text: string }[];
}

export interface BlogFaq {
  question: string;
  answer: string;
}

export interface BlogPost {
  slug: string;
  title: string;
  shortTitle: string;
  category: BlogCategory;
  icon: TopicIconKind;
  tone: "accent" | "ok" | "warning" | "secondary";
  publishedAt: string;
  readMinutes: number;
  stockSlug: string;
  coverAlt: string;
  summary: string;
  keywords: readonly string[];
  keyTakeaways: readonly string[];
  diagramId?: EditorialDiagramId;
  diagramCaption?: string;
  sections: readonly BlogSection[];
  faqs: readonly BlogFaq[];
  toolCta: {
    eyebrow: string;
    title: string;
    description: string;
    href: string;
    label: string;
  };
  relatedLinks: readonly { label: string; href: string }[];
}

export const BLOG_CATEGORIES: readonly BlogCategory[] = [
  "Imports & FX",
  "Grading & Condition",
  "Seller Margins",
  "Pull Rates & Math",
  "Authenticity",
  "Open Data & MCP",
];

export const BLOG_POSTS: readonly BlogPost[] = [
  {
    slug: "uk-135-import-vat-japan-tcg-proxy-guide",
    title: "Importing Trading Cards From Japan to the UK: The £135 VAT Rule & Consolidation Math",
    shortTitle: "Japan to UK £135 Import VAT & Proxy Math",
    category: "Imports & FX",
    icon: "import",
    tone: "accent",
    publishedAt: "2026-12-11",
    readMinutes: 7,
    stockSlug: "blog-japan-import-vat",
    coverAlt:
      "Architectural breakdown showing a ¥24,800 consolidated CardRush proxy parcel staying under the £135 UK customs duty line with 20% VAT comparison.",
    summary:
      "How the HMRC £135 consignment rule, proxy consolidation, and carrier clearance fees actually change the landed price of Japanese One Piece and Pokémon singles.",
    keywords: [
      "import trading cards from japan uk",
      "uk 135 import vat trading cards",
      "japan tcg proxy shipping uk",
      "cardrush remambo uk customs",
      "japanese pokemon cards uk import fees",
    ],
    keyTakeaways: [
      "Consignments with intrinsic goods value of £135 or less owe £0 UK customs duty, though 20% UK VAT still applies.",
      "If your Japanese proxy does not collect UK VAT at checkout, Royal Mail, Parcelforce, or DHL add an £8–£18 handling charge on top of 20% VAT.",
      "Consolidating 10–20 singles into one EMS parcel under £135 cuts per-card landed overhead sharply compared to shipping one or two cards at a time.",
    ],
    diagramId: "japan-import-vat-flow",
    diagramCaption:
      "Figure 1: UK HMRC £135 consignment check and where unexpected carrier handling fees enter a Japanese card order.",
    sections: [
      {
        id: "why-list-price-lies",
        heading: "Why Japanese yen list prices mislead UK buyers",
        paragraphs: [
          "Seeing a One Piece Alternate Art or Pokémon Special Art Rare listed for ¥4,000 on CardRush makes it tempting to multiply by the headline GBP/JPY rate and call it a bargain. In practice, three friction layers sit between a Tokyo shop shelf and a UK doormat: proxy service fees, international EMS or courier postage, and UK import VAT plus any carrier clearance charge.",
          "When you buy a single ¥4,000 card alone (~£20 at ¥196/£), a ¥500 proxy order fee, ¥2,800 EMS parcel, 20% VAT, and an £8–£12 handling bill can double the effective cost per card. Consolidating ten or fifteen singles into a single parcel spreads that fixed overhead across the entire haul.",
        ],
      },
      {
        id: "the-135-threshold",
        heading: "How the UK £135 threshold works in 2026",
        paragraphs: [
          "Under current UK import rules, the £135 line tests the intrinsic value of the goods inside the consignment (excluding separately itemized postage and insurance). At or below £135, customs duty on trading cards is £0. Above £135, HMRC shifts collection to the border: your delivery carrier assesses 20% import VAT on the combined goods-plus-shipping CIF total, any applicable tariff code check, and its own clearance fee before releasing the parcel.",
          "UK government proposals to phase out the £135 low-value relief remain scheduled for no earlier than 2028, so the £135 split stays the practical planning line for UK collectors ordering from Japan today.",
        ],
        table: {
          headers: ["Consignment Goods Value", "UK Customs Duty", "UK Import VAT (20%)", "Carrier Handling Fee Risk"],
          rows: [
            ["£135 or less (VAT pre-paid at proxy)", "£0", "Paid at proxy checkout", "£0 (clears automatically)"],
            ["£135 or less (VAT not collected)", "£0", "20% billed by UK carrier", "£8–£12 Royal Mail / Parcelforce"],
            ["Over £135 (border assessment)", "Usually 0% (HS 9504 check)", "20% on goods + shipping (CIF)", "£8–£18 depending on carrier"],
          ],
        },
      },
      {
        id: "step-by-step-consolidation",
        heading: "Five-step checklist to keep landed cost predictable",
        paragraphs: [
          "Use this sequence before checking out at CardRush or any Japanese singles store via a proxy warehouse.",
        ],
        steps: [
          {
            name: "Group your cards inside one warehouse window",
            text: "Most Japanese proxies offer 30 to 45 days of free warehouse storage. Batch multiple CardRush orders rather than paying separate international parcels.",
          },
          {
            name: "Check live ECB GBP/JPY before locking the parcel",
            text: "Verify whether your combined yen goods value sits safely below £135 with a £5–£10 buffer for daily FX movement between purchase and customs clearance.",
          },
          {
            name: "Inspect your proxy invoice for UK VAT collection",
            text: "Confirm whether 20% UK VAT is itemized before dispatch. If it is absent, budget for a carrier payment link once tracking reaches the UK hub.",
          },
          {
            name: "Account for payment-rail FX spread",
            text: "Standard bank debit cards often add 2.75%–3% foreign currency markup over the ECB mid-market rate; fee-free multi-currency cards eliminate that leak.",
          },
          {
            name: "Compare landed per-card cost against Cardmarket",
            text: "Once your landed per-card GBP total is clear, check European availability before committing to a 10–21 day wait.",
          },
        ],
      },
    ],
    faqs: [
      {
        question: "Does shipping count toward the UK £135 customs threshold?",
        answer:
          "No. The £135 test applies to the intrinsic value of the trading cards themselves when postage is shown separately on the customs declaration. However, once a parcel exceeds £135 or is assessed at the border, 20% import VAT is calculated on goods plus shipping.",
      },
      {
        question: "Should I split a £240 Japan order into two £120 parcels?",
        answer:
          "Compare the extra international EMS shipping charge of a second parcel against the single-parcel border fee. Two £18 EMS shipments often cost more than paying one £12 handling fee on a single consolidated parcel, so always run both scenarios in the calculator first.",
      },
    ],
    toolCta: {
      eyebrow: "Interactive Workbench",
      title: "Model your exact Japan haul with live ECB FX",
      description:
        "Enter your yen subtotal, card count, proxy fee, and shipping tier to see per-card landed GBP cost and £135 / €150 threshold alerts immediately.",
      href: "/tools/import-calculator",
      label: "Open Import Calculator →",
    },
    relatedLinks: [
      { label: "Ordering from Japan step-by-step guide", href: "/guides/from-japan" },
      { label: "Every way to buy a trading card", href: "/guides/buying" },
      { label: "Cross-market FX corridor infographic", href: "/infographics" },
    ],
  },
  {
    slug: "psa-vs-cgc-uk-grading-breakeven-2026",
    title: "PSA vs CGC UK Grading in 2026: Real Fees, London Drop-Offs & Gem-10 Breakeven Math",
    shortTitle: "PSA vs CGC UK Grading Breakeven (2026)",
    category: "Grading & Condition",
    icon: "grading",
    tone: "warning",
    publishedAt: "2026-12-11",
    readMinutes: 7,
    stockSlug: "blog-psa-cgc-uk-grading",
    coverAlt:
      "Side-by-side grading slab comparison of CGC UK London bulk pricing (~£16.80) and PSA via UK dealers (£35–£65+) beside a 46.5% Gem-10 breakeven chart.",
    summary:
      "Stop guessing whether a modern pull is worth slabbing. Compare CGC UK's London office against PSA UK middlemen using real turnaround windows, resale liquidity, and exact Gem-10 breakeven math.",
    keywords: [
      "psa vs cgc uk 2026",
      "cgc uk london grading fees",
      "is it worth grading pokemon cards uk",
      "card grading breakeven calculator",
      "psa middleman uk turnaround",
    ],
    keyTakeaways: [
      "Modern Grade 9 slabs routinely trade close to raw Near Mint prices — meaning grading profit depends almost entirely on your Gem-10 hit probability.",
      "CGC UK's London Bloomsbury office cuts per-card bulk cost to ~£14–£16.80 inc. VAT (25+ cards) with zero customs paperwork for UK collectors.",
      "PSA through UK authorized dealers carries higher all-in fees (£35–£65+) and 3–5+ month waits, but still commands the deepest global resale liquidity on £100+ chase cards.",
    ],
    diagramId: "grading-ev-curve",
    diagramCaption:
      "Figure 2: Grading Expected Value increases linearly with your Gem-10 probability; only submit when your inspected card clears the breakeven intersection.",
    sections: [
      {
        id: "the-grade-9-trap",
        heading: "The Grade-9 trap that quietly erodes modern submissions",
        paragraphs: [
          "Most collectors check the price of a PSA 10 or CGC Gem Mint 10 before submitting, forget to model the downside of a 9, and ignore both grading fees and resale marketplace commissions. On modern One Piece and Pokémon sets with massive populations, a Grade 9 often sells for roughly the same price as a clean raw copy — leaving you down the entire submission fee plus four months of locked capital.",
          "The right question is never 'how much does a 10 sell for?' The right question is: 'What Gem-10 probability do I need so that grading beats selling raw today after every fee?'",
        ],
      },
      {
        id: "uk-submission-comparison",
        heading: "CGC UK London vs PSA UK Authorized Dealers (2026)",
        paragraphs: [
          "UK collectors face a practical logistics split in 2026. Direct individual submissions to PSA US remain tangled in international customs friction, making UK authorized dealers the standard route. Meanwhile, CGC's London Bloomsbury hub accepts domestic UK post and handles bulk transit to Florida and return customs clearance internally.",
        ],
        table: {
          headers: ["Factor", "CGC UK (London Office)", "PSA (via UK Authorized Dealer)"],
          rows: [
            ["Entry / Bulk Cost", "~£14–£16.80 inc. VAT (25-card min)", "£35–£65+ all-in per card"],
            ["Customs Paperwork", "Handled domestically via London", "Handled by UK dealer bulk batch"],
            ["Estimated Turnaround", "~50–150 working days (tier-dependent)", "70–100+ working days door-to-door"],
            ["Best Fit", "25+ card bulk lots, binder preservation, modern PC", "£100+ chase cards, vintage WotC, max global liquidity"],
          ],
        },
      },
      {
        id: "pre-grade-protocol",
        heading: "Pre-grading inspection before spending a pound",
        paragraphs: [
          "Before paying any grading fee, run your card through the 3× overhead rule of thumb and a manual centering check. If raw market value is under £35–£45, a £35 PSA dealer tier leaves almost no margin for error unless the Gem-10 multiplier is extreme.",
        ],
        bullets: [
          "Measure front borders manually — PSA 10 caps front centering at 55/45; a visually off-center card starts behind the curve.",
          "Check dark back borders under raking LED light for micro-whitening or factory corner nicks.",
          "Inspect holofoil surfaces at a 45° angle for print lines, roller indents, or binder creases that automatically cap a card at Grade 6–7.",
        ],
      },
    ],
    faqs: [
      {
        question: "What raw card value makes PSA grading worthwhile from the UK?",
        answer:
          "As a practical baseline, most UK submitters wait until a raw card is worth at least £50–£100 with a strong 10-to-raw multiplier (typically 2.5× or higher) before paying £35–£65+ on a PSA dealer tier. Lower-value cards make far more sense in a 25-card CGC UK bulk lot or kept raw.",
      },
      {
        question: "Does a grading calculator guarantee a Gem-10 outcome?",
        answer:
          "No. Expected Value models make your assumptions explicit — you input your honest Gem-10, 9, and ≤8 odds after inspecting corners, edges, centering, and surface, and the math reveals whether the risk-adjusted payout actually beats selling raw today.",
      },
    ],
    toolCta: {
      eyebrow: "Interactive Workbench",
      title: "Solve your exact Gem-10 breakeven hit rate",
      description:
        "Switch between CGC UK London and PSA Regular live-FX presets, enter raw/9/10 market prices, and verify your 3× overhead check before submitting.",
      href: "/tools/grading-roi",
      label: "Open Grading ROI Calculator →",
    },
    relatedLinks: [
      { label: "Condition & published grading standards guide", href: "/guides/condition" },
      { label: "Printable condition & centering ratio worksheet", href: "/guides/condition/checklist" },
      { label: "Compare seller fees after your slab returns", href: "/tools/seller-margin" },
    ],
  },
  {
    slug: "cardmarket-vs-ebay-uk-vs-whatnot-seller-fees-2026",
    title: "Cardmarket vs eBay UK vs Whatnot: Where Trading Card Seller Margins Actually Go (2026)",
    shortTitle: "Cardmarket vs eBay UK vs Whatnot Seller Fees",
    category: "Seller Margins",
    icon: "margin",
    tone: "ok",
    publishedAt: "2026-12-11",
    readMinutes: 6,
    stockSlug: "blog-seller-fees-margin",
    coverAlt:
      "Horizontal seller payout chart comparing net take on a £200 trading card across Cardmarket (£189.68), Whatnot UK (£177.80), and eBay UK Business (£172.90).",
    summary:
      "A 2026 UK fee breakdown across Cardmarket's 5% (€100 cap), eBay UK's hobbyist vs business fee split, Whatnot's VAT-on-fees reality, and in-person card show economics.",
    keywords: [
      "cardmarket vs ebay uk fees 2026",
      "whatnot uk seller fees trading cards",
      "best place to sell pokemon cards uk",
      "tcg seller margin calculator uk",
      "cardmarket 100 euro fee cap",
    ],
    keyTakeaways: [
      "Cardmarket's flat 5% commission capped at €100 per individual article delivers the highest online net margin for raw singles and £2,000+ grails.",
      "eBay UK offers 0% final value fees for genuine hobbyist personal clear-outs, but commercial business accounts face ~11%–13.6% plus £0.30–£0.40 per order and optional ad spend.",
      "On Whatnot UK, non-VAT-registered sellers pay 20% VAT on top of both the 6.67% commission and 2.42% + £0.25 processing fee — pushing total take to ~11%–12%.",
    ],
    diagramId: "seller-fee-waterfall",
    diagramCaption:
      "Figure 3: Net UK seller payout on a £200 single card before postage across four major commercial sales channels.",
    sections: [
      {
        id: "fee-illusion",
        heading: "Headline commission percentages hide the real take rate",
        paragraphs: [
          "Two sellers moving the exact same £200 card can walk away with a £17–£27 difference in bankable cash depending on channel fees, payment processing on postage, and UK VAT treatment on marketplace invoices. For an LGS or active side-business operating on 18%–25% gross margin, choosing the wrong channel for a specific ticket size can wipe out half the profit.",
        ],
        table: {
          headers: ["Channel (UK)", "Commission", "Processing & Extras", "Effective Commercial Cut"],
          rows: [
            ["Card Show Cash", "0%", "Table fee amortized across sales", "0% transaction fee"],
            ["Cardmarket", "5% (capped at €100/item)", "~£0.32 GBP bank withdrawal", "~5% (drops below 5% over €2,000)"],
            ["Whatnot UK (Standard)", "6.67% (tiers to 5.25%)", "2.42% + £0.25 on total + VAT on fees", "~11%–12% (non-VAT reg)"],
            ["eBay UK Business", "~10.9%–13.25% on total", "£0.30–£0.40/order + 0.35% reg fee", "~12%–14% before ads"],
          ],
        },
      },
      {
        id: "matching-inventory-to-channel",
        heading: "Match card type to the right sales channel",
        paragraphs: [
          "Top UK sellers rarely rely on one marketplace. They route inventory by liquidity and fee cap:",
        ],
        bullets: [
          "Raw playable singles & binder staples (£2–£150): Cardmarket keeps overheads around 5% while attracting targeted TCG buyers.",
          "Graded slabs & high-demand showcase singles: eBay UK delivers deeper buyer search volume; price in the ~13% commercial take upfront.",
          "Sealed boxes, Japanese lots & fast inventory turns: Whatnot live breaks accelerate cash velocity when audience demand supports auction clearing prices.",
          "£1,500–£5,000 grail cards: Cardmarket's €100 per-item ceiling or in-person card show deals save hundreds of pounds over uncapped percentage marketplaces.",
        ],
      },
    ],
    faqs: [
      {
        question: "Why does eBay UK charge 0% to some sellers and ~13% to others?",
        answer:
          "eBay UK waives final value fees for personal accounts selling their own second-hand collections. Sellers buying inventory to resell or operating at commercial volume must register as eBay Business Sellers, where category final value fees (~10.9%–13.25%), per-order fees (£0.30–£0.40), and the 0.35% regulatory fee apply.",
      },
      {
        question: "How does the Cardmarket €100 fee cap work?",
        answer:
          "Cardmarket charges 5% on an item's sale price up to a ceiling of €100 per single article. Once a card sells above €2,000, the fee stops scaling, dropping the effective percentage below 5%.",
      },
    ],
    toolCta: {
      eyebrow: "Interactive Workbench",
      title: "Compare all 7 channels & build a card-show buylist",
      description:
        "Run your exact buy cost, target sale price, and postage through Cardmarket, eBay, TCGplayer, Whatnot, and Card Show modes — or quote multi-card trade-ins on the spot.",
      href: "/tools/seller-margin",
      label: "Open Seller Margin & Buylist Desk →",
    },
    relatedLinks: [
      { label: "Check live derived market telemetry", href: "/prices" },
      { label: "Methodology: marketplace fees & benchmarks", href: "/methodology/fees" },
      { label: "Calculate grading ROI before listing raw", href: "/tools/grading-roi" },
    ],
  },
  {
    slug: "japanese-vs-english-booster-box-pull-rates-2026",
    title: "Japanese vs English Booster Boxes: Collation Mapping, Pull Rates & Real Box Odds",
    shortTitle: "JP vs EN Booster Box Pull Rates & Variance",
    category: "Pull Rates & Math",
    icon: "odds",
    tone: "secondary",
    publishedAt: "2026-12-11",
    readMinutes: 6,
    stockSlug: "blog-jp-en-pull-rates",
    coverAlt:
      "Comparison between Japanese structured booster box hit floors and English wide-variance box distributions across One Piece and Pokémon TCG.",
    summary:
      "Why Japanese booster boxes feel safer to rip while English boxes swing wildly between dead boxes and double-hit spikes — plus how binomial odds work across cases.",
    keywords: [
      "japanese vs english pokemon booster box pull rates",
      "one piece tcg japanese vs english box hits",
      "tcg booster box odds calculator",
      "manga rare pull rate one piece",
      "pokemon sir pull rate 2026",
    ],
    keyTakeaways: [
      "Japanese One Piece and Pokémon boxes follow structured hit mapping (guaranteed baseline SR/AR slots), minimizing true 'dead box' outcomes.",
      "English Pokémon booster boxes carry far higher variance — you can pull multiple SIRs or zero top hits across 36 packs.",
      "Japanese cards are not legal in official Western Play! Pokémon or Bandai tournaments; always factor playability and resale demand into box EV.",
    ],
    diagramId: "jp-vs-en-box-distribution",
    diagramCaption:
      "Figure 4: Structural trade-offs between Japanese and English booster box collation across One Piece and Pokémon.",
    sections: [
      {
        id: "pack-structure",
        heading: "Pack structure drives the ripping experience",
        paragraphs: [
          "Japanese and English booster boxes are engineered for different retail cultures. In Japan, booster boxes act as fixed-floor collector units: One Piece Japanese boxes pack 24 packs of 6 cards with predictable Super Rare and mapped Secret/Alternate Art slots, while standard Japanese Pokémon sets pack 30 packs of 5 cards with reliable Art Rare and Secret Rare baselines.",
          "Western English boxes pack more cards per booster (12 in One Piece, 10 in Pokémon across 36 packs) and serve tournament draft/sealed markets. While English One Piece preserves mapped case slots, English Pokémon removes hard per-box SIR guarantees — creating dramatic swings between disappointing boxes and blockbuster boxes.",
        ],
      },
      {
        id: "binomial-case-math",
        heading: "Why '1 in 12 boxes' does not mean 100% in 12 boxes",
        paragraphs: [
          "Even when a chase card like a Manga Rare or specific Special Illustration Rare averages roughly 1 per 12 boxes across unmapped loose supply, buying 12 loose boxes only gives you about a 64.8% chance of hitting at least one copy (1 - (11/12)^12). Reaching 90% confidence on unmapped loose boxes requires 27 boxes — unless you buy an intact, factory-sealed case where case collation actually constrains the distribution.",
          "Whenever a publisher refuses to publish official collation tables, treat community pull-rate spreadsheets as ranges rather than certainties, and never buy loose individual packs from opened Japanese boxes once the mapped Secret Rare has already been pulled.",
        ],
      },
    ],
    faqs: [
      {
        question: "Why should I avoid buying loose single Japanese booster packs online?",
        answer:
          "Because Japanese boxes carry predictable mapped hits, an unscrupulous seller can open packs until the box's Secret Rare or Alternate Art appears and then sell the remaining unopened packs from that box as 'loose packs' with near-zero chance of top hits.",
      },
      {
        question: "Are Japanese One Piece or Pokémon cards legal at UK local tournaments?",
        answer:
          "No. Official Play! Pokémon events and Bandai One Piece organized play in the UK, Europe, and North America require English (or local European regional language) cards.",
      },
    ],
    toolCta: {
      eyebrow: "Interactive Workbench",
      title: "Calculate your exact binomial odds across 13 TCGs",
      description:
        "See conservative-to-optimistic hit bands, 50% and 90% box milestones, and specific chase-pool odds before cracking sealed wax.",
      href: "/tools/pull-odds",
      label: "Open Pull-Rate Calculator →",
    },
    relatedLinks: [
      { label: "Explore the audited 13-game Odds Room", href: "/pulls" },
      { label: "Pull-rate transparency infographic export", href: "/infographics" },
      { label: "How to spot resealed booster boxes", href: "/blog/spot-resealed-booster-boxes-fake-tcg-cards" },
    ],
  },
  {
    slug: "spot-resealed-booster-boxes-fake-tcg-cards",
    title: "How to Spot Resealed Booster Boxes & Counterfeit TCG Singles (4-Point Field Checklist)",
    shortTitle: "Spot Resealed Boxes & Counterfeit Singles",
    category: "Authenticity",
    icon: "shield",
    tone: "warning",
    publishedAt: "2026-12-11",
    readMinutes: 6,
    stockSlug: "blog-counterfeit-resealed",
    coverAlt:
      "Magnifying loupe inspecting directional foil micro-texture on a trading card beside a 4-point physical authenticity protocol.",
    summary:
      "Protect your collection from heat-gun reseals, pack-weighed boxes, and counterfeit textured cards using four repeatable physical checks.",
    keywords: [
      "how to spot resealed pokemon booster box",
      "how to tell fake one piece cards",
      "tcg counterfeit checklist 2026",
      "directional foil texture fake cards",
      "verify trading cards authenticity",
    ],
    keyTakeaways: [
      "Modern counterfeits increasingly target sealed product via tampering/resealing rather than crude fake commons — inspect shrink-wrap seams and cardboard tear strips first.",
      "Texture depends on the rarity. Pokémon SIRs, gold cards and One Piece Manga Rares should show crisp directional foil texture, so a smooth one is a strong warning sign. Pokémon Illustration Rares (IR / AR) are smooth by design.",
      "Pair a 10× jeweler's loupe with a 0.1g digital pocket scale and never trust a 'too good to be true' marketplace price.",
    ],
    diagramId: "counterfeit-four-layer-check",
    diagramCaption:
      "Figure 5: Four sequential non-destructive checks for verifying sealed boxes and high-value single cards.",
    sections: [
      {
        id: "sealed-box-red-flags",
        heading: "Checking sealed booster boxes before breaking wrap",
        paragraphs: [
          "Resealers remove heavy or mapped hit packs, slide in bulk packs, and re-wrap the display box with a household heat gun. Authentic factory shrink wrap sits taut with crisp, narrow seams and small circular factory air-release vents. Loose, wrinkly film, melted scorch ripples along corners, overlapping plastic ridges, or glue residue under the tuck-flaps indicate tampering.",
          "For Japanese Pokémon boxes, verify the tear-away perforation strip along the top lid; any pre-creased hinge line or lifted cardboard edge means the box was opened prior to wrapping.",
        ],
      },
      {
        id: "single-card-checks",
        heading: "Verifying high-value singles without damaging the card",
        paragraphs: [
          "Never use destructive 'rip tests' or bend tests on cards you intend to keep or return. Non-destructive optical checks catch nearly every modern fake cleanly:",
        ],
        steps: [
          {
            name: "Check directional foil relief under angled light",
            text: "Tilt the card under a desk lamp. Genuine Pokémon SIRs and One Piece Manga Rares show fine etched ridges that catch the light and change direction. A smooth, mirror-like surface on one of those is a strong warning sign. Many genuine cards are smooth, Pokémon Illustration Rares (IR / AR) among them, so compare with a card of the same rarity and set that you know is real.",
          },
          {
            name: "Inspect back-border color and rosette pattern at 10×",
            text: "Compare the back side-by-side against a known pack-pulled common from the same game and language. Fakes frequently show washed-out cyan/blue borders and fuzzy typography.",
          },
          {
            name: "Check typography kerning and copyright line",
            text: "Authentic Bandai and Pokémon copyright lines use razor-sharp solid black micro-ink printed on a separate layer from the CMYK dot matrix. Blurry or dot-screened black text is a giveaway.",
          },
          {
            name: "Weigh suspicious singles or sealed boxes",
            text: "Compare a single card (typically ~1.7–1.9g depending on game and foil) or full sealed box against verified set averages to flag missing hit packs or wrong cardstock density.",
          },
        ],
      },
    ],
    faqs: [
      {
        question: "Does the smartphone flashlight test still work on modern Pokémon and One Piece cards?",
        answer:
          "Treat the flashlight test with caution. Japanese Pokémon stock naturally allows slightly more light through than English black-core stock, and modern phone LEDs are far brighter than older torches. Rely on 10× print rosette inspection, foil texture, and known-authentic comparison cards instead.",
      },
      {
        question: "What should I do if a marketplace order looks resealed?",
        answer:
          "Stop before opening the shrink wrap or packs. Record clear, well-lit photographs of the seams, weight reading on a scale, and shipping label, and open a buyer-protection dispute immediately under the platform's authenticity guarantee.",
      },
    ],
    toolCta: {
      eyebrow: "Inspection Utility",
      title: "Log every surface, edge & border measurement cleanly",
      description:
        "Use our printable manual condition checklist and millimeter centering worksheet to document high-value singles upon arrival.",
      href: "/guides/condition/checklist",
      label: "Open Condition Checklist →",
    },
    relatedLinks: [
      { label: "Read a card, one detail at a time", href: "/guides/read-a-card" },
      { label: "Condition & grading standards guide", href: "/guides/condition" },
      { label: "Japanese vs English box mapping guide", href: "/blog/japanese-vs-english-booster-box-pull-rates-2026" },
    ],
  },
  {
    slug: "tcg-hypergeometric-mulligan-deck-math",
    title: "TCG Deck-Building Math: Hypergeometric Odds, Mulligans & Pokémon 6-Prize Risk",
    shortTitle: "Hypergeometric Deck & Mulligan Math",
    category: "Pull Rates & Math",
    icon: "deck",
    tone: "accent",
    publishedAt: "2026-12-11",
    readMinutes: 6,
    stockSlug: "blog-hypergeometric-mulligan",
    coverAlt:
      "Grouped bar chart plotting Turn-1 opening hand probability across 4, 8, and 12 copies in a 50-card One Piece deck with and without full-hand mulligan.",
    summary:
      "Replace 'feels consistent' with exact hypergeometric math: how many copies you need to hit Turn-1 starters, 2-card combos, and avoid prizing critical Pokémon tech cards.",
    keywords: [
      "tcg hypergeometric calculator guide",
      "one piece tcg mulligan probability",
      "pokemon tcg prize card odds",
      "lorcana mulligan math",
      "mtg london mulligan probability",
    ],
    keyTakeaways: [
      "In a 50-card One Piece deck, running 8 Turn-1 searchers jumps from 59.9% in the raw opening 5 to 83.7% when you factor in the single full-hand mulligan.",
      "In a 60-card Pokémon deck, running only 1 copy of a crucial engine card leaves it trapped in your 6 Prize Cards 10.0% of games — running 2 copies cuts total lockout risk to 0.85%.",
      "Different games have completely different mulligan math: One Piece redraws all 5, Magic shrinks hand size via London mulligan, and Lorcana lets you keep hits while replacing bricks.",
    ],
    sections: [
      {
        id: "copy-count-breakpoints",
        heading: "Copy-count breakpoints that actually move win rates",
        paragraphs: [
          "Deckbuilders routinely agonize over cutting a 4th copy of a Turn-1 searcher for a flashy 1-of tech card without seeing the consistency penalty. Because drawing from a deck happens without replacement, the exact probability follows the hypergeometric distribution rather than simple coin-flip math.",
        ],
        table: {
          headers: ["Copies in 50-Card Deck", "Opening 5 (No Mulligan)", "With 1 Full Mulligan (One Piece)", "By Turn 2 (7 Cards Seen)"],
          rows: [
            ["4 copies (1 playset)", "34.8%", "57.5%", "45.8%"],
            ["8 copies (2 playsets)", "59.9%", "83.7%", "73.2%"],
            ["12 copies (3 playsets)", "76.7%", "94.5%", "87.9%"],
          ],
        },
      },
      {
        id: "game-specific-rules",
        heading: "Why generic calculators miss real tournament rules",
        paragraphs: [
          "Standard spreadsheet hypergeometric formulas assume a single static draw. Real TCG matches bend those odds through game-specific mulligan and setup mechanics:",
        ],
        bullets: [
          "One Piece TCG: One free full-hand redraw of 5 cards before seeing life — dramatically rewarding 8–12 Turn-1 playables.",
          "Pokémon TCG: Six cards go face-down to the Prize pile after drawing your opening 7. Running a single copy of a vital Stadium or ACE SPEC guarantees a 1-in-10 prize lockout.",
          "Disney Lorcana: Selective alter lets you keep good Turn-1/2 cards and bottom only dead cards, producing far higher effective combo rates than full-hand mulligans.",
          "Magic: The Gathering: The London mulligan draws a fresh 7 every time before tucking cards to the bottom, boosting narrow combo assembly while taxing raw card advantage.",
        ],
      },
    ],
    faqs: [
      {
        question: "How many copies of a 2-card combo do I need in a 50-card deck?",
        answer:
          "To assemble both pieces (Card A AND Card B) in your opening hand reliably, you need bivariate hypergeometric math rather than multiplying two independent odds. With 8 copies of Group A and 6 copies of Group B in 50 cards, the true opening-5 joint chance is ~22% before mulligan and ~41% with selective search or Turn-2 draws.",
      },
      {
        question: "Why is running a 2-of so much safer than a 1-of in Pokémon TCG?",
        answer:
          "With 1 copy in 60 cards, there is a 6/60 = 10.0% chance it lands in your Prize Cards. Adding a second copy requires BOTH copies to land in those 6 slots: (6/60) × (5/59) = 0.85% — cutting total lockout risk by more than 11×.",
      },
    ],
    toolCta: {
      eyebrow: "Interactive Workbench",
      title: "Run exact rule-aware odds on your own decklist",
      description:
        "Switch between One Piece, Pokémon 6-Prize, MTG London, Lorcana Selective Alter, and Yu-Gi-Oh! with bivariate 2-group combo modeling.",
      href: "/play/odds",
      label: "Open Hypergeometric Odds Tool →",
    },
    relatedLinks: [
      { label: "Check deck counts & format banlists", href: "/play/deck-check" },
      { label: "How to play One Piece TCG guide", href: "/guides/how-to-play" },
      { label: "View current play metagame snapshot", href: "/play/meta" },
    ],
  },
  {
    slug: "jp-eu-uk-cross-market-tcg-price-corridor",
    title: "The JP → EU → UK Trading Card Price Corridor: FX Spreads, Release Lag & Derived Indices",
    shortTitle: "JP · EU · UK Cross-Market Price Corridor",
    category: "Imports & FX",
    icon: "market",
    tone: "ok",
    publishedAt: "2026-12-11",
    readMinutes: 6,
    stockSlug: "blog-cross-market-fx-lag",
    coverAlt:
      "Three regional trading card pricing nodes (Tokyo CardRush JPY, Europe Cardmarket EUR, UK Derived GBP Telemetry) connected by ECB FX normalization.",
    summary:
      "How Japanese set launches set early price discovery, why raw marketplace numbers cannot be compared without ECB FX and import friction, and how derived GBP telemetry keeps comparisons honest.",
    keywords: [
      "tcg cross market arbitrage japan uk",
      "cardrush vs cardmarket prices",
      "japanese tcg price lag",
      "tcg market telemetry gbp",
      "ecb fx trading card pricing",
    ],
    keyTakeaways: [
      "Japanese releases typically precede English printings by 2–4 months, making Tokyo CardRush liquidity an early sentiment signal — not a direct UK retail floor.",
      "Raw JPY, EUR, and USD quotes only become comparable after normalizing through daily ECB FX crosses AND modeling real shipping, VAT, and marketplace fee friction.",
      "Cambridge TCG separates display-only third-party quotes from Cambridge-derived GBP indices so source rights and attribution stay transparent.",
    ],
    diagramId: "cross-market-price-corridor",
    diagramCaption:
      "Figure 6: How Cambridge TCG normalizes European and US signals, and until 27 December 2026 Tokyo's, via canonical SKUs and ECB FX into derived GBP telemetry.",
    sections: [
      {
        id: "release-lag-dynamics",
        heading: "Why Japanese prices move weeks before UK and EU markets",
        paragraphs: [
          "When a new One Piece or Pokémon expansion launches in Japan, Tokyo retail desks like CardRush price competitive staples and Alternate Arts immediately against Japanese tournament demand. European and UK collectors watch those yen charts weeks before English boxes arrive — but raw yen numbers rarely translate 1-to-1 into UK GBP prices.",
          "Print volume, language tournament legality, and regional collector tastes create persistent spreads. A Japanese-exclusive promo or female trainer Full Art often trades at a steep Tokyo premium, whereas playable Western tournament staples frequently command stronger English Cardmarket bids.",
        ],
      },
      {
        id: "avoiding-phantom-arbitrage",
        heading: "Auditing phantom arbitrage before buying cross-border",
        paragraphs: [
          "Before acting on a 25% headline gap between Tokyo and Europe, subtract the real corridor friction:",
        ],
        bullets: [
          "Foreign exchange spread: live ECB reference rates vs your actual card/bank conversion spread (0%–3%).",
          "Inbound logistics: proxy fee + consolidated EMS share + UK 20% VAT (and any £8–£18 clearance fee above £135).",
          "Outbound exit cost: 5% on Cardmarket or ~13% on eBay UK Business when you later resell.",
          "Condition rank mismatch: CardRush Rank A- or B carries visible wear that Cardmarket buyers reject as Near Mint.",
        ],
      },
    ],
    faqs: [
      {
        question: "Why does Cambridge TCG distinguish raw source quotes from derived GBP indices?",
        answer:
          "Third-party price sources carry distinct display and redistribution terms. Keeping raw observations clearly attributed on member surfaces while publishing derived GBP indices (`ctcg.market-derived/v1`) protects upstream source rights. Each index follows one source, needs at least ten products and carries its own date.",
      },
      {
        question: "How often do exchange rates update in Cambridge TCG tools?",
        answer:
          "Cambridge TCG reads official European Central Bank (ECB) daily reference cross rates so GBP, JPY, EUR, and USD comparisons stay grounded in verifiable, date-stamped FX benchmarks.",
      },
    ],
    toolCta: {
      eyebrow: "Live Telemetry",
      title: "Inspect live FX crosses & public market telemetry",
      description:
        "Browse the Cambridge TCG Prices Desk alongside exportable cross-market FX infographics and landed-cost calculators.",
      href: "/prices",
      label: "Open Prices Desk →",
    },
    relatedLinks: [
      { label: "Export the Cross-Market FX Corridor infographic", href: "/infographics" },
      { label: "Methodology: cross-source pricing & FX rates", href: "/methodology/cross-source-pricing" },
      { label: "Calculate Japan to UK landed import cost", href: "/tools/import-calculator" },
    ],
  },
  {
    slug: "canonical-tcg-sku-standard-agentic-data-mcp",
    title: "Why TCG Catalogs Break Across Languages — And How CTCG-SKU-v1 & Data MCP Fix Them",
    shortTitle: "Canonical Card SKUs & Agentic TCG Data MCP",
    category: "Open Data & MCP",
    icon: "code",
    tone: "secondary",
    publishedAt: "2026-12-11",
    readMinutes: 6,
    stockSlug: "blog-open-sku-agentic-catalog",
    coverAlt:
      "Parsed CTCG-SKU-v1 token architecture (OP-OP01-016-JA-AA-P1) feeding /api/v1/manifest, /.well-known/mcp.json, and CC0 card data standards.",
    summary:
      "A technical guide for TCG developers, shop operators, and AI agent builders: canonical `GAME-SET-NUM-LANG-VAR` card identity, explicit rights envelopes, and standard Data MCP.",
    keywords: [
      "tcg api standard sku",
      "trading card data mcp server",
      "canonical card identifier tcg",
      "pokemon one piece api crosswalk",
      "agentic commerce tcg catalog",
    ],
    keyTakeaways: [
      "Text-only card names fail immediately across Japanese, English, Alternate Art, Promo, and Reprint variants — canonical structured IDs prevent costly pricing mismatches.",
      "CTCG-SKU-v1 (`GAME-SET-NUM-LANG-VAR`) is dedicated to the public domain (CC0) so any store, tracker, or agent can adopt a shared card key.",
      "Cambridge TCG exposes read-only discovery (`/api/v1/manifest`, `/llms.txt`, `/.well-known/mcp.json`) with rights-tagged JSON envelopes so AI agents never guess provenance.",
    ],
    sections: [
      {
        id: "the-variant-collision-problem",
        heading: "Why string matching corrupts TCG pricing databases",
        paragraphs: [
          "Search any marketplace for 'Nami OP01-016' and you will collide across at least half a dozen distinct physical printings: base English Rare, English Alternate Art, Japanese Parallel, Championship Promo, and reprint box editions — spanning a 100× price range. Naive scrapers that join prices on card name alone quietly blend £0.50 base cards with £500 prize promos.",
          "Solving that collision requires separating three layers: the abstract game piece (rules identity), the exact printing (`CTCG-SKU-v1`: game, set, collector number, ISO language, and variant token), and the individual physical copy (condition, centering, slab cert).",
        ],
      },
      {
        id: "connecting-agents-cleanly",
        heading: "Connecting AI agents and storefronts via Data MCP",
        paragraphs: [
          "Rather than forcing developers and AI agents to scrape fragile HTML tables, Cambridge TCG publishes a structured read-only discovery chain alongside its standard Data MCP endpoint:",
        ],
        bullets: [
          "Start at `/llms.txt` or `/.well-known/cambridge-tcg.json` for machine-readable capabilities, rate limits, and source rights.",
          "Validate card keys locally or via `/standards/validator` against the CC0 `CTCG-SKU-v1` grammar before syncing inventory across CardRush, Cardmarket, and TCGplayer.",
          "Connect Model Context Protocol clients through `/.well-known/mcp.json` to query typed card search, audited pull rates, and derived market telemetry cleanly.",
        ],
      },
    ],
    faqs: [
      {
        question: "Is the CTCG-SKU-v1 specification free for commercial apps and shops to adopt?",
        answer:
          "Yes. The Cambridge TCG card identity specification (`CTCG-SKU-v1`) is published under a CC0 public-domain dedication, so stores, portfolio trackers, and developers can use the identifier grammar freely without licensing lock-in.",
      },
      {
        question: "Do AI agents need an account to read Cambridge TCG discovery docs?",
        answer:
          "No. Public discovery surfaces (`/api/v1/welcome`, `/api/v1/manifest`, `/api/openapi.json`, `/llms.txt`, and `/.well-known/mcp.json`) are open and read-only. Higher-rate derived market data endpoints state their exact credential tier in the manifest.",
      },
    ],
    toolCta: {
      eyebrow: "Developer & Agent Surface",
      title: "Validate card SKUs & inspect the Data MCP spec",
      description:
        "Test canonical GAME-SET-NUM-LANG-VAR identifiers in your browser or open the Agent & API workbench to start querying.",
      href: "/standards/validator",
      label: "Open SKU Validator →",
    },
    relatedLinks: [
      { label: "Explore public CC0 card data standards", href: "/standards/card-data" },
      { label: "Agents, OpenAPI & Data MCP entry point", href: "/agents" },
      { label: "Data directory & source rights", href: "/data" },
    ],
  },
];

export const BLOG_POST_BY_SLUG: Readonly<Record<string, BlogPost>> = Object.fromEntries(
  BLOG_POSTS.map((post) => [post.slug, post]),
);

export function getBlogPost(slug: string): BlogPost | undefined {
  return BLOG_POST_BY_SLUG[slug];
}
