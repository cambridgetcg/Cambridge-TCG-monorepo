/**
 * Shared types for Cambridge TCG's editorial blog, booster-set hit dossiers,
 * multi-game counterfeit authentication manuals, scam forensics encyclopedia,
 * and browser-local content creation studio.
 *
 * Pure data types — zero Node/database imports so server pages, client
 * workbenches, and the content creation studio share one contract.
 */

export type BlogGameSlug =
  | "pokemon"
  | "one-piece"
  | "magic"
  | "yu-gi-oh"
  | "lorcana"
  | "dragon-ball"
  | "cross-game";

export type BlogCategory =
  | "booster-hits"
  | "pull-rates"
  | "authentication"
  | "scam-forensics"
  | "expert-knowledge";

export type ConfidenceLevel = "high" | "medium" | "low";

export interface EditorialPlate {
  id: string;
  src: string;
  width: number;
  height: number;
  alt: string;
  caption: string;
  credit: string;
}

export interface SetHitCard {
  /** Stable identifier (e.g. swsh7-215, OP01-025). */
  id: string;
  name: string;
  setLabel: string;
  cardNumber: string;
  rarityTier: string;
  artist: string | null;
  /** Cleared self-hosted image URL (S3 bucket or local /images/*), or null if structural-only. */
  imageUrl: string | null;
  /** Exact copyright line rendered directly beside the card image. */
  attribution: string;
  /** Named source URL where the cleared specimen came from, if applicable. */
  sourceUrl?: string;
  /** Pull-rate tier note specific to this chase card. */
  pullNote: string;
  /** Expert collector insight: texture, print-run quirks, centering traps, or counterfeit risk. */
  expertNote: string;
  /** Counterfeit risk profile for this specific card. */
  fakeRisk: "extreme" | "high" | "moderate";
}

export interface SetPullRateRow {
  tier: string;
  rate: string;
  basis: string;
  confidence: ConfidenceLevel;
  regionNote?: string;
}

export interface BoosterSetDossier {
  slug: string;
  gameSlug: Exclude<BlogGameSlug, "cross-game">;
  gameName: string;
  /** Links to /pulls/[pullsSlug] where applicable. */
  pullsSlug: string;
  setCode: string;
  title: string;
  subtitle: string;
  releaseEra: string;
  regionScope: string;
  reviewedOn: string;
  heroPlateId: string;
  summary: string;
  packAnatomy: {
    cardsPerPack: string;
    packsPerBox: string;
    boxesPerCase: string;
    guaranteedSlots: string;
    publisherDisclosure: string;
  };
  hitCards: readonly SetHitCard[];
  pullRates: readonly SetPullRateRow[];
  expertKnowledge: readonly {
    heading: string;
    body: string;
  }[];
  printAndQcNotes: readonly string[];
  scamAndFakeAdvisory: string;
  /** Optional key so the server page can enrich One Piece sets with live cleared DB parallels. */
  enrichWithDbGallery?: boolean;
  relatedArticleSlugs: readonly string[];
  faqs: readonly { question: string; answer: string }[];
}

export type InspectionTool =
  | "Naked eye & raking light"
  | "10x-30x jeweler's loupe"
  | "365nm UV torch"
  | "0.01g digital scale"
  | "Vernier caliper / reference card"
  | "Official cert / scan database";

export interface AuthenticationCheck {
  id: string;
  title: string;
  category:
    | "cardstock"
    | "print-layer"
    | "foil-texture"
    | "typography"
    | "dimensions"
    | "security-stamp";
  tool: InspectionTool;
  severity: "decisive" | "strong" | "supporting";
  howToInspect: string;
  genuineSignature: string;
  counterfeitTell: string;
  /** Critical false-positive guard: regional print runs, factory variance, or era exceptions. */
  falsePositiveCaveat: string;
}

export interface GameAuthenticationManual {
  gameSlug: Exclude<BlogGameSlug, "cross-game">;
  gameName: string;
  publisher: string;
  cardDimensions: string;
  typicalWeight: string;
  coreLayer: string;
  headline: string;
  summary: string;
  reviewedOn: string;
  heroPlateId: string;
  primaryDiagram: "cardstock-core" | "mtg-green-dot" | "slab-seam" | "modified-edge";
  topCounterfeitTargets: readonly string[];
  checks: readonly AuthenticationCheck[];
  eraAndRegionalNotes: readonly string[];
  relatedSetSlugs: readonly string[];
  relatedArticleSlugs: readonly string[];
  faqs: readonly { question: string; answer: string }[];
}

export type ScamFamily =
  | "fake-slabs"
  | "counterfeit-cards"
  | "modified-cards"
  | "sealed-and-market";

export interface ScamVectorEntry {
  id: string;
  family: ScamFamily;
  familyLabel: string;
  title: string;
  severity: "critical" | "high" | "elevated";
  affectedGames: string;
  howItWorks: string;
  redFlags: readonly string[];
  verificationSteps: readonly string[];
  buyerAndSellerDefense: string;
}

export interface SlabSecurityProfile {
  grader: "PSA" | "BGS (Beckett)" | "CGC Cards" | "TAG";
  certLookupUrl: string;
  labelSecurity: readonly string[];
  caseAndWeldChecks: readonly string[];
  commonScamPattern: string;
  scanComparisonTip: string;
}

export interface BlogArticleSection {
  id: string;
  heading: string;
  paragraphs: readonly string[];
  bullets?: readonly string[];
  callout?: {
    tone: "insight" | "warning" | "honesty";
    title: string;
    body: string;
  };
  diagram?: "cardstock-core" | "mtg-green-dot" | "slab-seam" | "modified-edge";
}

export interface BlogArticle {
  slug: string;
  title: string;
  subtitle: string;
  category: BlogCategory;
  categoryLabel: string;
  gameSlug: BlogGameSlug;
  gameLabel: string;
  publishedOn: string;
  reviewedOn: string;
  readingMinutes: number;
  featured?: boolean;
  heroPlateId: string;
  excerpt: string;
  keyTakeaways: readonly string[];
  sections: readonly BlogArticleSection[];
  relatedSetSlugs?: readonly string[];
  relatedAuthGames?: readonly Exclude<BlogGameSlug, "cross-game">[];
  relatedLinks: readonly { label: string; href: string }[];
  faqs: readonly { question: string; answer: string }[];
}
