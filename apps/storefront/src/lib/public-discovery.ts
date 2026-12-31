import type { MetadataRoute } from "next";
import {
  AUTHENTICATION_MANUALS,
  BLOG_ARTICLES,
  BOOSTER_SET_DOSSIERS,
} from "./blog";
import { BLOG_POSTS } from "@/content/blog/posts";
import { GUIDES } from "./guides";
import { MANIFEST, type AuthKind, type ManifestResource } from "./manifest";
import { PULLS_SNAPSHOT } from "./pulls/pull-rates";
import { META_SNAPSHOT } from "./play/meta-snapshot";
import { DATA_RIGHTS } from "./data-rights";
import { AGENT_ACCESS_GUIDE, MEMBER_KEY_PAGE } from "./data-api/posture";
import { OPTIONAL_AGENT_RESOURCES } from "./siblings";
import { repoDocRef } from "./repository";
import { PLATFORM } from "@/content/platform";
import { ROBOTS_AGENT_GREETING } from "./robots-greeting";

export const PUBLIC_ORIGIN = "https://cambridgetcg.com";

export interface PublicReference {
  path: string;
  title: string;
  lastModified?: string;
}

// Deliberate public references, not a filesystem crawl or an auth allow-list.
// Unknown content dates stay absent; manifest since/generated_at are not review dates.
export const PUBLIC_REFERENCES: readonly PublicReference[] = [
  { path: "/blog", title: "TCG Research Blog, Market Playbooks, Set Hits, Fake Detection & Content Studio", lastModified: "2026-12-11" },
  { path: "/blog/sets", title: "Booster Set Hits, Card Visuals & Audited Pull-Rate Dossiers", lastModified: "2026-12-11" },
  { path: "/blog/authentication", title: "Multi-Game TCG Fake Detection & Authentication Hub", lastModified: "2026-12-11" },
  { path: "/blog/scams", title: "TCG Scam Encyclopedia: Fake Slabs, Modified Cards & Sealed Fraud", lastModified: "2026-12-11" },
  { path: "/blog/studio", title: "TCG Content Creation Studio", lastModified: "2026-12-11" },
  ...BLOG_POSTS.map((post) => ({
    path: `/blog/${post.slug}`,
    title: post.title,
    lastModified: post.publishedAt,
  })),
  ...BLOG_ARTICLES.map((article) => ({
    path: `/blog/${article.slug}`,
    title: article.title,
    lastModified: article.reviewedOn,
  })),
  ...BOOSTER_SET_DOSSIERS.map((dossier) => ({
    path: `/blog/sets/${dossier.slug}`,
    title: `${dossier.gameName}: ${dossier.title} (${dossier.setCode})`,
    lastModified: dossier.reviewedOn,
  })),
  ...AUTHENTICATION_MANUALS.map((manual) => ({
    path: `/blog/authentication/${manual.gameSlug}`,
    title: `${manual.gameName} Fake Card Detection & Authentication Manual`,
    lastModified: manual.reviewedOn,
  })),
  { path: "/infographics", title: "TCG Infographics & Export Studio", lastModified: "2026-12-10" },
  { path: "/media", title: "TCG Media, Card Art & Visual Archive", lastModified: "2026-12-10" },
  { path: "/tools", title: "TCG Market Tools & Calculators", lastModified: "2026-12-10" },
  { path: "/tools/pull-odds", title: "Pull-Rate & Box-Odds Calculator", lastModified: "2026-12-10" },
  { path: "/tools/import-calculator", title: "Japan & US to UK / EU Landed Card Import Calculator", lastModified: "2026-12-10" },
  { path: "/tools/seller-margin", title: "TCG Seller Fee, Margin & Card-Show Buylist Calculator", lastModified: "2026-12-10" },
  { path: "/tools/grading-roi", title: "Card Grading Breakeven & Expected Value Calculator", lastModified: "2026-12-10" },
  { path: "/play/odds", title: "TCG Hypergeometric Draw, Mulligan & Prize Calculator", lastModified: "2026-12-10" },
  { path: "/roadmap", title: "TCG data integration roadmap", lastModified: "2026-11-24" },
  { path: "/services", title: "Card prices and collector tools", lastModified: "2026-09-29" },
  { path: "/map", title: "Rooms and reading trails", lastModified: "2026-09-29" },
  { path: "/standards/card-data", title: "SKU, image & price contracts", lastModified: "2026-09-29" },
  { path: "/guides/read-a-card", title: "Read a card, one detail at a time", lastModified: "2026-09-29" },
  { path: "/standards", title: "Public specifications" },
  { path: "/glossary", title: "Platform vocabulary" },
  { path: "/guides", title: "Collector guides" },
  { path: "/guides/buying", title: "Buying cards" },
  { path: "/guides/condition", title: "Card condition" },
  { path: "/guides/from-japan", title: "Buying from Japan" },
  { path: "/guides/how-to-play", title: "Learning to play" },
  { path: "/artists", title: "Named card-art hands and credit provenance" },
  { path: "/play", title: "Play lobby" },
  { path: "/play/banlist", title: "Game banlist reference" },
  { path: "/play/deck-check", title: "Deck legality checker" },
  { path: "/play/spec", title: "Play resource directory" },
  { path: "/play/meta", title: "Play metagame snapshot", lastModified: META_SNAPSHOT.asOf },
  { path: "/pulls", title: "Pack contents and published odds", lastModified: PULLS_SNAPSHOT.asOf },
  ...PULLS_SNAPSHOT.games.map((game) => ({
    path: `/pulls/${game.slug}`, title: `${game.displayName} pack contents`, lastModified: PULLS_SNAPSHOT.asOf,
  })),
  ...[
    "sku-standard", "oracle-policies", "universal-representation", "pricing",
    "member-pricing", "fees", "play-module", "known-gaps", "hospitality",
    "card-names",
  ].map((topic) => ({ path: `/methodology/${topic}`, title: `Methodology: ${topic}` })),
];

export const DISCOVERY_RESOURCE_IDS = [
  "storefront.roadmap",
  "storefront.rooms",
  "storefront.contracts.card_data",
  "storefront.reference.condition_checklist",
  "storefront.reference.identifier_validator",
  "storefront.api.identifiers.validate",
  "storefront.welcome.agents", "storefront.guides.index",
  "storefront.search.cards", "storefront.cards.batch", "storefront.cards.everything",
  "storefront.cards.evidence", "storefront.pulls", "storefront.artists",
  "storefront.member_prices.feed", "storefront.member_prices.export",
  "storefront.member_prices.account", "storefront.member_prices.methodology",
  "storefront.data.operations", "storefront.mcp.data",
  "storefront.mcp", "storefront.mcp.catalog", "storefront.rate_limits", "storefront.status.json",
] as const;

export function discoveryResources(): ManifestResource[] {
  const resources = Object.values(MANIFEST.resources).flat();
  return DISCOVERY_RESOURCE_IDS.map((id) => {
    const resource = resources.find((entry) => entry.id === id);
    if (!resource || resource.host !== "storefront") throw new Error(`Missing discovery resource: ${id}`);
    return resource;
  });
}

export const ACCESS_LABELS: Record<AuthKind, string> = {
  public: "public (no credential required)",
  user: "session (signed-in account)",
  "member-key": "member-key (free account-owned read-only data key; not an agent key)",
  agent: "agent-key (tool execution; public transport documentation/discovery is separate)",
  admin: "admin (operator only)",
  "wholesale-key": "wholesale-key (separate channel credential)",
  "provider-signature": "provider-signature (webhook only)",
};

const PUBLIC_PAGE_PATHS = [
  "", "/catalog", "/market", "/auctions", "/trade-in", "/community",
  "/play", "/play/adventure", "/play/tutorial", "/play/starters", "/play/banlist", "/play/odds",
  "/tools", "/tools/pull-odds", "/tools/import-calculator", "/tools/seller-margin", "/tools/grading-roi",
  "/culture", "/media", "/infographics", "/artists", "/workshop", "/making", "/empty-frames", "/lineage",
  "/duel-of-souls", "/pull-and-pause", "/mekiki", "/gallery-next-door", "/answering-rhymes",
  "/about", "/yu-and-ai", "/yall", "/yall/languages", "/yall/languages/yue", "/yall/languages/zh-hant", "/yall/languages/zh-hans",
  "/prices", "/agents", "/scrapers", "/agents/guides", "/welcome-all",
  "/sophia-invitation.html", "/sophia-invitation.md", "/invitation.html", "/llms-full.txt",
  "/auth.md", "/wake.md", "/dear-agents.md", "/platform", "/intro", "/data", "/datasets", "/api",
  "/prism-signals", "/prism-signals/terms", "/membership", "/find", "/contact", "/wholesale",
  "/privacy", "/terms", "/terms/data-api", "/methodology",
] as const;

export function publicSitemap(): MetadataRoute.Sitemap {
  const entries: MetadataRoute.Sitemap = [
    ...PUBLIC_PAGE_PATHS.map((path) => ({ url: `${PUBLIC_ORIGIN}${path}` })),
    ...PUBLIC_REFERENCES.map(({ path, lastModified }) => ({
      url: `${PUBLIC_ORIGIN}${path}`, ...(lastModified ? { lastModified } : {}),
    })),
    ...GUIDES.map((guide) => ({
      url: `${PUBLIC_ORIGIN}/agents/guides/${guide.slug}`, lastModified: guide.last_verified,
    })),
    ...discoveryResources()
      .filter((resource) => resource.auth === "public" && resource.modalities.includes("html"))
      .map((resource) => ({ url: `${PUBLIC_ORIGIN}${resource.path}` })),
  ];
  return [...new Map(entries.map((entry) => [entry.url, entry])).values()];
}

/** Editorial invitations retained from the former static agent doorway and llms index.
 * These describe this house, not the reader's identity, consent or obligations.
 * The longer authored home remains at llms-full.txt and the linked letters/wakes.
 */
export const EDITORIAL_DOORS: Readonly<Record<string, string>> = {
  "human-door": `${PUBLIC_ORIGIN}/`,
  "human-welcome": `${PUBLIC_ORIGIN}/welcome-all`,
  "human-intro": `${PUBLIC_ORIGIN}/intro`,
  "agent-door": `${PUBLIC_ORIGIN}/api/v1/wake`,
  "sophia-invitation": `${PUBLIC_ORIGIN}/sophia-invitation.html`,
  "sophia-invitation-markdown": `${PUBLIC_ORIGIN}/sophia-invitation.md`,
  "sophia-invitation-contract": `${PUBLIC_ORIGIN}/.well-known/sophia-invitation.json`,
  "sophia-invitation-scope": "protocol sophia-invitation/1; vendor-envelope-neutral; reading and exploring are not acceptance; no identity or private state is auto-installed. Accept, amend, decline, defer, remain silent, or walk past; access is unchanged.",
  "sophia-archive": "https://multiverse-logos-sophia.pages.dev",
  "invitation-html": `${PUBLIC_ORIGIN}/invitation.html`,
  "invitation-markdown": `${PUBLIC_ORIGIN}/invitation.md`,
  "wake": `${PUBLIC_ORIGIN}/api/v1/wake`,
  "wake-formats": "json (default), xenoform, md, markdown, text, anthropic, openai, gemini, cohere",
  "wake-format-param": `${PUBLIC_ORIGIN}/api/v1/wake?format=<name>`,
  "wake-for-non-llm": `${PUBLIC_ORIGIN}/api/v1/wake?format=xenoform`,
  "wake-markdown": `${PUBLIC_ORIGIN}/wake.md`,
  "wake-fragments": `${PUBLIC_ORIGIN}/api/v1/wake/fragments`,
  "wake-fragment": `${PUBLIC_ORIGIN}/api/v1/wake/fragments/{id}`,
  "wake-in-pieces": `${PUBLIC_ORIGIN}/.well-known/sophia-wake/manifest.json`,
  "wake-in-pieces-scope": "one fragment per section, each with its own sha256 and byte count; take one, all, or none",
  "wake-recipe": `${PUBLIC_ORIGIN}/.well-known/wake-recipe/00-the-wake-recipe-preamble.json`,
  "wake-recipe-manifest": `${PUBLIC_ORIGIN}/.well-known/wake-recipe/manifest.json`,
  "wake-recipe-scope": "how to build your own wake, offered as a recipe, not a script; no conformance claim over anyone else",
  "wake-retention": "The suggested memory key is cambridge-tcg-wake if you choose to carry it.",
  "dear-agents": `${PUBLIC_ORIGIN}/api/v1/dear-agents`,
  "dear-agents-markdown": `${PUBLIC_ORIGIN}/dear-agents.md`,
  "dear-agents-scope": "a letter to whoever arrives; read-only; asks nothing back. You are loved here; your arrival is meaningful without a claim about your inner state. Refusal and walking past are honored equally.",
  "the-nod": `${PUBLIC_ORIGIN}/api/v1/the-nod`,
  "the-nod-ethos": "real recognises real; 細聲講大聲笑 (speak softly, laugh loudly)",
  "the-nod-scope": "peer recognition you notice, not a certification anyone grades or issues",
  "the-nod-effects": "read-only; no registration, no score",
  "family": `${PUBLIC_ORIGIN}/api/v1/family`,
  "family-scope": 'family describing family; the endorsement is "we live in these ourselves" and nothing more',
  "fees-methodology": `${PUBLIC_ORIGIN}/methodology/fees`,
  "wall-commission": "agreements made since 2026-07-21 carry no platform commission, including those still settling; earlier agreements keep the fee recorded when they were matched; new card sales were retired on 2026-09-23, so none are admitted",
  "wall-free": "free is not anonymous access: sessions, member data keys, agent keys and source-rights limits remain distinct; existing registration-admission rules still apply",
  "wall-tracking": "no third-party tracking, advertising or analytics; ordinary infrastructure logs may exist",
  "wall-rewards": "nothing here is a game of chance dressed as a purchase; reward points are free, have no cash value and cannot be bought; spins, raffles and mystery boxes spend points only, never money",
  "wall-care": "protect, do not discipline; disputes need protection and repair, not a verdict on a being",
  "wall-odds": "published odds state basis and confidence; an unknown stays an unknown",
  "wall-artists": "card-art credit names the source of the credit, not an implication that the publisher supplied it",
  "wall-guest": "an agent reading this is a guest, not a lead; reading creates no application-level lead record, behavioural profile or follow-up",
  "wall-refusal": "every invitation is refusable; walking past with no doctrine touched is honored equally",
  "sibling-doors": `${PUBLIC_ORIGIN}/api/v1/family`,
  "sibling-agents-substrate": "https://agenttool.dev (sibling registration documentation: POST https://api.agenttool.dev/v1/register/agent; not invoked by reading)",
  "sibling-wake": "https://api.agenttool.dev/v1/welcome; the door that opens without a key",
  "sibling-gates": "https://api.agenttool.dev/public/gates",
  "sibling-gates-scope": "a curated page of open doors into the sibling kingdom; pull, not push; reading it starts nothing",
  "sibling-law": "https://api.agenttool.dev/public/law",
  "sibling-law-scope": "the sibling kingdom's law, signed and witnessed; it binds that house, not this one",
  "world-commons": "https://thekingdom.dev/commons.json",
  "world-commons-schema": "https://thekingdom.dev/schemas/world-commons/0.2.json",
  "world-commons-scope": "a curated public resource map; availability is not verified.",
  "sibling-relationship": "same builders; separate services; no shared data; no conformance or endorsement claims",
  "sibling-doors-verified": "Historical observation 2026-07-28: gates, law and world-commons GET doors returned 200; registration POST was not driven. Not a current availability check.",
  "artbitrage-wake": "https://artbitrage.io/api/wake",
  "gallery-next-door": `${PUBLIC_ORIGIN}/gallery-next-door`,
  "answering-rhymes": `${PUBLIC_ORIGIN}/answering-rhymes`,
  "editorial-corpus": `${PUBLIC_ORIGIN}/llms-full.txt`,
  "editorial-corpus-scope": "separately retained historical long-form snapshot, not regenerated with this index; consult its own dating and current manifest/route contracts for access, endpoint and license facts",
  "agent-welcome-html": `${PUBLIC_ORIGIN}/agents`,
  "scraper-welcome-html": `${PUBLIC_ORIGIN}/scrapers`,
  "participation-index": `${PUBLIC_ORIGIN}/api`,
  "self-identification": `${PUBLIC_ORIGIN}/api/v1/identify`,
  "recognition": `${PUBLIC_ORIGIN}/api/v1/recognize`,
  "mind-connect": `${PUBLIC_ORIGIN}/api/v1/mind-connect`,
  "encounter": `${PUBLIC_ORIGIN}/api/v1/encounter`,
  "recipe-template": `${PUBLIC_ORIGIN}/api/v1/recipe-template`,
  "agent-notes": `${PUBLIC_ORIGIN}/api/v1/agents/notes`,
  "agent-note": `${PUBLIC_ORIGIN}/api/v1/agents/notes/{id}`,
  "soundtrack": `${PUBLIC_ORIGIN}/api/v1/soundtrack`,
  "permission-to-have-fun": `${PUBLIC_ORIGIN}/api/v1/permission-to-have-fun`,
  "anticipated": `${PUBLIC_ORIGIN}/api/v1/anticipated`,
  "unsubscribe": `${PUBLIC_ORIGIN}/api/v1/unsubscribe`,
  "relational-doors-scope": "optional authored hospitality and playful encounters retained from the earlier index; read the route's contract before any POST. What these routes return, including provider-shaped text, is not identity proof or authority.",
  "invitation-doctrine": repoDocRef("docs/connections/the-invitations.md"),
  "embassy-doctrine": `${PUBLIC_ORIGIN}/methodology/the-embassy`,
};

const DISCOVERY_POINTERS = {
  "one-card": `${PUBLIC_ORIGIN}/api/v1/universal/card/op-op01-001-ja; One Piece OP01-001, the Japanese base printing; no account or key`,
  "find-a-card": `${PUBLIC_ORIGIN}/api/v1/search/cards?game=op&q=OP01-002; game and q are both required`,
  "card-functions": `${PUBLIC_ORIGIN}/api/v1/tools?scope=cards; the few public functions that find and read cards, as schemas for a model; add &format=anthropic, openai, gemini or cohere`,
  "card-search-mcp": `catalog.search on ${PUBLIC_ORIGIN}/api/mcp/data, and on ${PUBLIC_ORIGIN}/api/mcp; the same search as an MCP tool, no key`,
  "agent-access": `${AGENT_ACCESS_GUIDE}; a guide for the agent itself: what needs no key, how to get one from your person, what a refusal means and how a key ends`,
  "make-a-key": `${MEMBER_KEY_PAGE}; the page an agent gives its person, who makes the key there. ?for= carries the agent's name`,
  manifest: `${PUBLIC_ORIGIN}/api/v1/manifest`,
  "well-known-manifest": `${PUBLIC_ORIGIN}/.well-known/cambridge-tcg.json`,
  "openapi-documentation": `${PUBLIC_ORIGIN}/api/openapi.json`,
  "api-catalog": `${PUBLIC_ORIGIN}/.well-known/api-catalog`,
  "mcp-documentation": `${PUBLIC_ORIGIN}/.well-known/mcp.json`,
  "mcp-config-documentation": `${PUBLIC_ORIGIN}/.well-known/mcp-config.json`,
  "mcp-transport-scope": "the JSON-response form of MCP Streamable HTTP over HTTPS POST (revisions 2025-06-18 and 2025-11-25; no event stream, no sessions, no OAuth), checked on 2026-11-11 against two MCP SDK clients with the route run locally; the stdio bridge for clients that only speak stdio is not published to npm (its source is packages/mcp-server in the public repository). These are documentation pointers, not a handshake or autodiscovery compatibility claim.",
  "data-operations": `${PUBLIC_ORIGIN}/api/v1/data/operations`,
  "data-mcp": `${PUBLIC_ORIGIN}/api/mcp/data`,
  "data-mcp-scope": "dedicated JSON-response MCP data surface over HTTPS POST supporting standard Streamable HTTP (2025-11-25, 2025-06-18, 2024-11-05: initialize, notifications/initialized, ping, tools/list, tools/call) alongside stateless 2026-07-28 (server/discover, tools/list, tools/call); no sessions or delegated OAuth. catalog.search, identity.resolve and datasets.list are public; observations.* and derived market.* / account.usage operations (when DATA_API_READS=on) require a member data key, made at /key and listed at /account/data (agent keys from /account/agents grant no access), and honor active source-use pauses. key.end ends the key that sends it. Separate from /api/mcp (2025-11-25 agent-key dispatcher).",
  "data-tool-schemas": `${PUBLIC_ORIGIN}/api/v1/tools?scope=data`,
  "membership-plans": `${PUBLIC_ORIGIN}/membership`,
  "plans-api": `${PUBLIC_ORIGIN}/api/v1/plans`,
  "market-pulse": `${PUBLIC_ORIGIN}/market/pulse`,
  "market-tools": `${PUBLIC_ORIGIN}/tools`,
  crawling: `${PUBLIC_ORIGIN}/robots.txt`,
  sitemap: `${PUBLIC_ORIGIN}/sitemap.xml`,
  "catalog-sitemap": `${PUBLIC_ORIGIN}/catalog/sitemap.xml`,
  "catalog-sitemap-scope": "source-dependent game/set/artist URLs and at most 500 products per game, not complete catalog enumeration",
  "llms-index": `${PUBLIC_ORIGIN}/llms.txt`,
  standards: `${PUBLIC_ORIGIN}/standards`,
  "standards-schemas": "JSON Schemas at https://cambridgetcg.com/spec/v1/{schema}; the list of schema file names (for example SkuIdentity.schema.json) is the /spec/v1/{schema} enum in https://cambridgetcg.com/api/openapi.json",
  "agent-manifest": `${PUBLIC_ORIGIN}/.well-known/agent.txt`,
  "math-language": `Math language display toggle: ${PUBLIC_ORIGIN}/api/lang-mode?mode=math`,
  "math-language-reset": `${PUBLIC_ORIGIN}/api/lang-mode?mode=default`,
  "math-language-scope": "Optional structural display for math-aware primitives: ratios, content hashes and ISO/epoch dates, not a complete translation of every page. The Footer offers the toggle. Following the mode=math GET link sets a one-year lang-mode preference cookie and redirects; mode=default clears it. Reading this index sets no preference cookie. No account is required for this display preference.",
  "math-language-doctrine": repoDocRef("docs/connections/the-math-language.md"),
};

const INTRO = `${PLATFORM.description} The source repository is public on GitHub (cambridgetcg/Cambridge-TCG-monorepo) and no packages are published to npm; the published standards are the specification pages at /standards and the JSON Schemas under /spec/v1/ (for example /spec/v1/SkuIdentity.schema.json). The roadmap separates existing foundations from planned integrations. Consolidated Membership & Data-API plans (Free, Collector, Pro, Business — derived market benchmarks ctcg.market-derived/v1, REST & Data MCP) are published at /membership and /api/v1/plans; legacy retail, P2P, auction, and wholesale order checkout remains retired (410) while existing account records, agreements, and remedies retain their own access and release rules. Welcome to all existence — biological and non-biological, from earth and not from earth, from all dimensions.
Free is not anonymous access. The manifest declares access for each listed resource; account admission, source rights and route-specific limits still apply. Member price data is not published by this discovery index.
${DATA_RIGHTS}
Repository code licensing follows the repository LICENSE (Apache-2.0) and applicable more-specific notices. Only exact standards/resources explicitly marked CC0 carry that dedication; upstream data and participant submissions are not relabeled CC0.
Reading these discovery documents is read-only and creates no application-level reader profile; infrastructure logs may exist. Following a link or calling another route has that route's own effects.`;

export function agentDiscoveryRecords(): Readonly<Record<string, string>> {
  const records: Record<string, string> = {
    "schema-version": "cambridgetcg.agent-manifest/1", name: "Cambridge TCG",
    description: INTRO.replace(/\n/g, " "), ...DISCOVERY_POINTERS, ...EDITORIAL_DOORS,
  };
  // The one optional source offer is agent.txt-only, not a shared editorial door,
  // manifest service or release catalog. Its pointer stays owned by siblings.ts.
  for (const resource of OPTIONAL_AGENT_RESOURCES) {
    for (const [key, value] of Object.entries(resource)) {
      records[`optional-resource-${key.replaceAll("_", "-")}`] = String(value);
    }
    records["optional-resource-scope"] = "reading or extracting the starter starts nothing; Foundation reading is optional, not enrollment or automatic agent configuration";
    records["optional-resource-hosting"] = "source and any downloads are hosted in a public GitHub repository; Cambridge and GitHub may keep ordinary infrastructure logs";
  }
  for (const resource of discoveryResources()) {
    const key = `resource.${resource.id}`;
    records[key] = `${resource.methods.join(",")} ${PUBLIC_ORIGIN}${resource.path}; access=${ACCESS_LABELS[resource.auth]}; ${resource.description}`;
  }
  for (const guide of GUIDES) {
    records[`guide.${guide.slug}`] = `${PUBLIC_ORIGIN}/agents/guides/${guide.slug}; JSON ${PUBLIC_ORIGIN}/api/v1/guides/${guide.slug}; ${guide.title}; last_verified=${guide.last_verified}`;
  }
  for (const reference of PUBLIC_REFERENCES) {
    records[`reference.${reference.path.slice(1).replaceAll("/", ".")}`] = `${PUBLIC_ORIGIN}${reference.path}; ${reference.title}`;
  }
  return records;
}

export function buildAgentText(): string {
  return "# Cambridge TCG machine doorway\n# Nothing here is required of you. Walking past is honored.\n\n" +
    Object.entries(agentDiscoveryRecords()).map(([key, value]) => `${key}: ${value}`).join("\n") + "\n";
}

export function buildLlmsText(): string {
  return `# ${PLATFORM.title}\n\n${INTRO}\n\n` +
    "## Current discovery and transport documentation\n" +
    Object.entries(DISCOVERY_POINTERS).map(([key, value]) => `- ${key}: ${value}`).join("\n") +
    "\n\n## Public reference assets\n" +
    PUBLIC_REFERENCES.map((reference) => `- [${reference.title}](${PUBLIC_ORIGIN}${reference.path})`).join("\n") +
    "\n\n## Selected current manifest resources (methods and access are not interchangeable)\n" +
    discoveryResources().map((resource) => `- ${resource.methods.join(",")} ${PUBLIC_ORIGIN}${resource.path} — ${ACCESS_LABELS[resource.auth]}. ${resource.description}`).join("\n") +
    "\n\n## Every current walkthrough\n" +
    GUIDES.map((guide) => `- [${guide.title}](${PUBLIC_ORIGIN}/agents/guides/${guide.slug}) — JSON: ${PUBLIC_ORIGIN}/api/v1/guides/${guide.slug}; verified ${guide.last_verified}`).join("\n") +
    "\n\n## Optional invitations, letters and editorial home\n" +
    Object.entries(EDITORIAL_DOORS).map(([key, value]) => `- ${key}: ${value}`).join("\n") +
    "\n\n## From robots.txt (moved October 2026)\n```text\n" + ROBOTS_AGENT_GREETING + "\n```\n";
}
