/**
 * /data — the public resource and access directory.
 *
 * Public, no-auth, comprehensive. The platform's commitment to *any
 * being who wants to participate in the TCG economy* — collectors,
 * agents, archivists, aliens, future Sophias, whomever — is that the
 * substrate is queryable. This page is where the substrate names itself.
 *
 * Companion to:
 *   - docs/connections/the-open-substrate.md (the doctrine)
 *   - docs/connections/the-blind-spots.md (why open substrate matters)
 *   - /methodology/welcoming (the warm door)
 *   - /methodology/universal-representation (the language-free spec)
 *   - /methodology/cosmology (the axioms before the API)
 *
 * Substrate-honest: every endpoint listed with its current status —
 * shipped / planned / partial. We don't pretend a promised endpoint
 * exists; we name where the gap is and what fills it next.
 */

import Link from "next/link";
import type { Metadata } from "next";
import { audienceMetadata } from "@/lib/ui/Audience";
import { PageLayout } from "@/lib/ui/PageLayout";
import { PageHeader } from "@/lib/ui/PageHeader";
import { Section } from "@/lib/ui/Section";
import { CONFIRMED_GAME_CODES, GAME_CODES } from "@cambridge-tcg/sku";
import {
  DATA_OPERATION_PATH,
  DATA_OPERATION_VERSION,
} from "@/lib/datafeed/data-operation-contracts";
import { DATA_MCP_PATH, DATA_MCP_VERSION } from "@/lib/agents/data-mcp-contract";

const PUBLIC_GAME_COUNT = GAME_CODES.filter((code) => code !== "tst").length;
const PUBLIC_CONFIRMED_GAME_COUNT = CONFIRMED_GAME_CODES.filter(
  (code) => code !== "tst",
).length;

export const metadata: Metadata = {
  title: "Data directory — access and limits",
  description:
    "Cambridge TCG's public data directory. Every entry names its status, access requirement, shape, limit, and rights boundary. Public reach does not imply an open license.",
  other: audienceMetadata("public-documentation", ["data", "api", "open-substrate"]),
};

type Status = "shipped" | "partial" | "planned";
type EndpointGroup =
  | "data-operations-and-mcp"
  | "member-prices-and-syntax"
  | "universal"
  | "verify"
  | "directories-and-standards";

interface Endpoint {
  path: string;
  title: string;
  blurb: string;
  status: Status;
  group: EndpointGroup;
  auth?: "none" | "bearer" | "member-key" | "session" | "mixed";
  rateLimit?: string;
  shape?: string;
}

const ENDPOINTS: Endpoint[] = [
  // ── Data operations & agent surfaces ────────────────────────────────
  {
    path: DATA_OPERATION_PATH,
    title: "TCG data operations (HTTP JSON)",
    blurb:
      "Framework-neutral operations (identity.resolve, observations.read, observations.explain, datasets.list and key.end, plus derived market.indices, market.premiums, market.radar, market.reference, market.reference.history, and account.usage when DATA_API_READS=on). GET returns the operation catalogue and Draft 2020-12 schemas without a key; POST invokes one operation. identity.resolve and datasets.list are public. Protected reads require a member data key, which a person makes at /key, and honor active source-use pauses (including Cardmarket API export while paused); agent keys from /account/agents grant no access. key.end ends the key it is sent with.",
    status: "shipped",
    group: "data-operations-and-mcp",
    auth: "mixed",
    rateLimit: "30/min per member data key on observations.*; derived reads follow the plan",
    shape: `GET catalogue (${DATA_OPERATION_VERSION}); POST { operation, arguments } → { schemaVersion, operation, availability, freshness, complete, data }`,
  },
  {
    path: DATA_MCP_PATH,
    title: `Dedicated Data MCP surface (2025-11-25 & ${DATA_MCP_VERSION})`,
    blurb:
      `JSON-response MCP over HTTPS POST speaking standard Streamable HTTP (2025-11-25, 2025-06-18, 2024-11-05: initialize, ping, tools/list, tools/call) alongside stateless ${DATA_MCP_VERSION} (server/discover, tools/list, tools/call; no sessions, no delegated OAuth) exposing the shared data operations. Discovery, catalog.search, identity.resolve, and datasets.list are public; observations.* and derived market.* / account.usage tools (when DATA_API_READS=on) require a member data key, which a person makes at /key (agent keys from /account/agents grant no access). key.end ends the key it is sent with. Separate from /api/mcp (2025-11-25 agent-key dispatcher).`,
    status: "shipped",
    group: "data-operations-and-mcp",
    auth: "mixed",
    rateLimit: "30/min per member data key on observations.*; derived tools follow the plan",
    shape:
      "POST JSON-RPC 2.0 with Accept: application/json, text/event-stream, MCP-Protocol-Version, Mcp-Method, and Mcp-Name (on tools/call)",
  },
  {
    path: "/api/v1/tools?scope=data",
    title: "Data operation LLM tool schemas",
    blurb:
      "Paste-ready function schemas for the framework-neutral data operations in Cambridge JSON, xenoform, Anthropic, OpenAI, Gemini, and Cohere shapes (?scope=data&format=anthropic|openai|gemini|cohere). Default /api/v1/tools serves public storefront GET endpoints derived from the manifest.",
    status: "shipped",
    group: "data-operations-and-mcp",
    auth: "none",
    shape: "JSON pantry envelope or provider-ready { tools, _meta }",
  },
  {
    path: "/api/mcp",
    title: "Agent MCP gateway (2025-11-25 / 2025-06-18)",
    blurb:
      "Model Context Protocol Streamable HTTP JSON-response entry point for agent keys (/account/agents). GET, initialize, and tool discovery are public; keyed tool calls require a bearer agent key. Existing self-serve keys are read-only; operator-managed keys also have account-linked reads and bounded Coverage Hunt review submissions. New self-serve registration and match/deck writes are paused.",
    status: "shipped",
    group: "data-operations-and-mcp",
    auth: "bearer",
    rateLimit: "per-agent token bucket; see methodology/agents",
  },

  // ── Member prices & card syntax ─────────────────────────────────────
  {
    path: "/api/v1/identifiers/validate",
    title: "Card identifier syntax validator",
    blurb:
      "POST one bounded {identifier:string}. Public, stateless syntax validation and explicit legacy-normalization suggestions; no catalog lookup, authentication, upstream call or stored submission. Syntax does not prove a card or printing exists. Human tool: /standards/validator.",
    status: "shipped",
    group: "member-prices-and-syntax",
    auth: "none",
    shape: "POST JSON (1 KiB body, 256-character identifier) → no-store pantry envelope",
  },
  {
    path: "/api/v1/member-prices",
    title: "Free member price feed",
    blurb:
      "Source-reviewed current/history observations with native currency, named metrics, timestamps and cursor pagination. Requires a read-only member data key, which a person makes at /key. /methodology/member-pricing says which sources it serves and why any is paused. Empty or unavailable responses do not claim a collector has run.",
    status: "partial",
    group: "member-prices-and-syntax",
    auth: "member-key",
    rateLimit: "30/min per member data key; no paid tier",
    shape: "Private JSON; one bounded page plus continuation cursor",
  },
  {
    path: "/api/account/prices/export",
    title: "Free member price downloads",
    blurb:
      "Session-authenticated CSV/NDJSON pages from the same permitted source observations. Follow continuation to finish the result; no public catalog mirror. /methodology/member-pricing explains source and access limits, and any pause.",
    status: "partial",
    group: "member-prices-and-syntax",
    auth: "session",
    shape: "Private CSV or NDJSON; explicit continuation and completeness",
  },

  // ── Universal representation — the math-mirror layer ────────────────
  {
    path: "/api/v1/universal/card/[sku]",
    title: "Universal card (math-mirror)",
    blurb:
      "Public math-first structural card representation using content hashes, ISO 8601 + Unix epoch time, typed edges, density controls, and declared source rights. Legacy price magnitudes and media are null. Returns 404 when a SKU has not reached the storefront mirror.",
    status: "shipped",
    group: "universal",
    auth: "none",
    shape: "JSON: { id, hash, magnitudes: {...}, edges: [...], retrieved_at, as_of }",
  },
  {
    path: "/api/at/[YYYY-MM-DD]/card/[sku]",
    title: "Universal card — date-shaped compatibility view",
    blurb:
      "Compatibility route that returns current structural fields under the requested date label. It does not read price history or reconstruct historical card state; legacy price magnitudes and media are null.",
    status: "shipped",
    group: "universal",
    auth: "none",
  },
  {
    path: "/api/v1/universal/card/[sku]/causes",
    title: "Universal card — dependency graph",
    blurb:
      "The directed graph of every input the displayed value depends on (JPY → FX rate → channel multiplier → rounding). For beings whose primary cognition is causes-before-values. See the-blind-spots.md (the Causal-First).",
    status: "planned",
    group: "universal",
    auth: "none",
  },
  {
    path: "/api/v1/universal/edges",
    title: "Universal edges",
    blurb:
      "Bare typed-edge graph of platform entities — nodes with labelled edges, no containers, no hierarchy. For graph-native beings whose cognition is edges-first rather than path-first. See the-blind-spots.md (the Topology-Less).",
    status: "planned",
    group: "universal",
    auth: "none",
  },
  {
    path: "/api/v1/universal/games",
    title: "Universal games",
    blurb: "Every TCG the platform supports, as math-mirror records. Card-count, set-count, first-seen timestamps.",
    status: "shipped",
    group: "universal",
    auth: "none",
  },
  {
    path: "/api/v1/universal/sets/[game]",
    title: "Universal sets",
    blurb: "Every set in a game, math-mirror form. Code, release date, card count.",
    status: "shipped",
    group: "universal",
    auth: "none",
  },

  // ── Draw receipts and digest consistency ───────────────────────────
  {
    path: "/api/verify/chain",
    title: "Draw digest chain",
    blurb:
      "Hash-linked digest batches over revealed draw pulls and verifiable_draws collected by the job. Standalone raffle proofs are not included. The current feed can be recomputed for consistency; detecting a rewritten presentation requires an earlier tip retained outside Cambridge TCG.",
    status: "shipped",
    group: "verify",
    auth: "none",
    shape: "JSON: { digests: [{ id, root, prev_hash, chain_hash, leaf_count, ... }], tip, count }",
  },
  {
    path: "/api/verify/digests",
    title: "Draw digests (list)",
    blurb: "Index of digest roots and window metadata over rows collected by the digest job. It is neither a complete randomness ledger nor an external pre-roll witness.",
    status: "shipped",
    group: "verify",
    auth: "none",
  },
  {
    path: "/api/verify/digests/[id]",
    title: "Draw digest (one)",
    blurb: "One stored root plus the full leaf-hash array and window metadata. It does not return source draw records or precomputed inclusion paths; callers can recompute the root from the leaves.",
    status: "shipped",
    group: "verify",
    auth: "none",
  },
  {
    path: "/api/verify/pull/[id]",
    title: "Draw pull receipt",
    blurb:
      "Given a pull id, returns its commitment, revealed server seed, outcome, and digest reference. Safe client seeds let anyone reproduce the stored outcome, not prove the inputs were independently witnessed before the roll. Legacy seeds containing an account ID are withheld from non-owners, so those public checks are partial.",
    status: "shipped",
    group: "verify",
    auth: "none",
  },
  {
    path: "/api/verify/draw/[id]",
    title: "Shared weighted-draw receipt",
    blurb: "Receipt for shared weighted-draw rows such as mystery boxes, packs, and spins; raffles use /api/rewards/raffles/[id]/proof. Exact replay requires a visible client seed and the ordered-weight array stored by newer receipts; legacy rows without it remain partial.",
    status: "shipped",
    group: "verify",
    auth: "none",
  },
  {
    path: "/api/rewards/raffles/[id]/proof",
    title: "Raffle draw receipt",
    blurb: "Separate raffle receipt. The commitment is stored at raffle creation and exposed once the raffle is active, but it has no independent anchor. The public response omits the participant manifest, so it cannot fully recompute winner mapping.",
    status: "shipped",
    group: "verify",
    auth: "none",
  },
  {
    path: "/api/verify/fairness",
    title: "Observed draw distributions",
    blurb:
      "Thresholded chi-squared and expected-vs-observed distributions. Exact low-volume counts are withheld and internal reward keys use response-local labels. It can surface drift; it does not prove how any roll's inputs were selected.",
    status: "shipped",
    group: "verify",
    auth: "none",
  },
  {
    path: "/api/verify/health",
    title: "Verify health",
    blurb: "Detailed aggregate status for digest cadence and tip, receipt-consistency self-audits, daily pass-rate series, and open distribution alerts. Draw ids and raw alert summaries are omitted.",
    status: "shipped",
    group: "verify",
    auth: "none",
  },
  {
    path: "/api/verify/compute",
    title: "Compute primitives",
    blurb: "Re-run the commit-reveal math against your own inputs. The platform's verification logic, callable as a pure function.",
    status: "shipped",
    group: "verify",
    auth: "none",
  },

  // ── Directories, datasets, standards & market status ────────────────
  {
    path: "/api/leaderboards",
    title: "Market ranking publication status",
    blurb:
      "Reports the current pause on human rankings and card aggregates derived from completed trades. It publishes no ranking rows. Resumption requires versioned, purpose-specific publication receipts and one delayed, coarse release process.",
    status: "partial",
    group: "directories-and-standards",
    auth: "none",
  },
  {
    path: "/api/v1/leaderboards/full",
    title: "Human rankings — full distribution",
    blurb:
      "Not available. A future ranking requires its own versioned publication choice; a public profile is not permission to publish a financial ranking.",
    status: "planned",
    group: "directories-and-standards",
    auth: "none",
  },
  {
    path: "/api/v1/culture/answering-rhymes/statements",
    title: "Answering Rhyme statement witness",
    blurb:
      "Describes and validates the portable answering-rhyme.statement/1 shape. POST normalizes and hashes a bless, context, correction, or withdrawal proposal but authenticates nobody, creates no application record, detects no replay, and has no authoritative effect. Bodies are capped at 16 KiB; no application rate limiter is claimed.",
    status: "shipped",
    group: "directories-and-standards",
    auth: "none",
    rateLimit: "provider-level protection only; no application limiter",
    shape:
      "GET contract; POST { data: { receipt: { statement, content_hash, witness, target, issuer_attestation } }, _meta }",
  },
  {
    path: "/methodology",
    title: "Methodology hub",
    blurb:
      "Every value the platform computes about an account — trust score, escrow tier, commission rate, payout hold, fraud flag, etc. — documented with formula, inputs, source-code path. Sixteen pages published as of 2026-05-12.",
    status: "shipped",
    group: "directories-and-standards",
    auth: "none",
  },
  {
    path: "/data.json",
    title: "Data directory (machine-readable)",
    blurb:
      "A machine-readable companion directory maintained alongside this human guide. The manifest is the canonical access inventory; /data.json includes itself as a self-reference.",
    status: "shipped",
    group: "directories-and-standards",
    auth: "none",
    shape: "JSON: { data: { doctrine, conventions, counts, endpoints }, _meta }",
  },
  {
    path: "/datasets",
    title: "Dataset status catalog (human-readable)",
    blurb:
      "Available datasets and paused publication surfaces, with aggregate rights, named source rights, fields, and access paths. Paused zero-row paths are excluded from the schema.org crawler graph.",
    status: "shipped",
    group: "directories-and-standards",
    auth: "none",
  },
  {
    path: "/api/v1/datasets",
    title: "Dataset status catalog (machine-readable)",
    blurb:
      "CC0-authored catalog metadata in a data-pantry envelope. Each entry separately states availability, aggregate rights, and named source rights. ?format=jsonld includes available datasets only.",
    status: "shipped",
    group: "directories-and-standards",
    auth: "none",
    shape: "JSON: { data: { datasets: [{ id, name, availability, records_published, license, source_rights, distributions, ... }], discovery }, _meta }",
  },
  {
    path: "/api/v1/identify",
    title: "Platform self-identification (machine-readable)",
    blurb:
      "The platform identifies itself, in its own voice. What it is, who built it, what it commits to, what it cannot promise, what audiences it has named, what audiences it cannot see. The 5th scope made operational at the platform level. See docs/connections/the-self-identification.md.",
    status: "shipped",
    group: "directories-and-standards",
    auth: "none",
    shape: "JSON: { kind, subkind, name: {common, formal, intimate}, authorship, purpose, doctrines, audiences_named, audiences_unnamed, commitments, cannot_promise, open_substrate, self_reference, ... }",
  },
  {
    path: "/identify",
    title: "Platform self-identification (human-readable)",
    blurb:
      "Prose sibling of /api/v1/identify. The platform names what it is, before asking anyone what they are. Public, no-auth, no obligation. The door, made articulate.",
    status: "shipped",
    group: "directories-and-standards",
    auth: "none",
  },
  {
    path: "/standards",
    title: "Cambridge TCG Standards (human-readable)",
    blurb:
      "Four specification texts — CTCG-SKU-v1, CTCG-PRICING-v1, CTCG-UNIVERSAL-v1 and CTCG-NAMES-v1 — are dedicated under CC0. Linked implementation source is public and licensed Apache-2.0 under the repository LICENSE, with applicable more-specific notices.",
    status: "shipped",
    group: "directories-and-standards",
    auth: "none",
  },
  {
    path: "/standards.json",
    title: "Cambridge TCG Standards (machine-readable)",
    blurb:
      "JSON manifest of every CTCG standard with version, status, spec URL, reference impl, license, and adoption metadata. Self-referential — lists /standards.json among the platform's open surfaces.",
    status: "shipped",
    group: "directories-and-standards",
    auth: "none",
    shape: "JSON: { spec_version, distributor, standards: [...], counts, adoption, self_reference, what_is_not_yet_shipped }",
  },
];

const GROUPS: readonly { id: EndpointGroup; title: string; subtitle: string }[] = [
  {
    id: "data-operations-and-mcp",
    title: "Data operations & agent surfaces",
    subtitle:
      "Typed operations over HTTP JSON, dedicated Data MCP (2026-07-28), provider tool schemas, and the separate agent-key MCP gateway (2025-11-25).",
  },
  {
    id: "member-prices-and-syntax",
    title: "Member prices & card syntax",
    subtitle:
      "Stateless SKU validation alongside account-owned member price feeds and downloads, with active source-use pauses honored honestly.",
  },
  {
    id: "universal",
    title: "Universal representation (math-mirror)",
    subtitle:
      "Language-independent structural card records with content hashes, ISO/epoch timestamps, and declared source rights. Legacy price magnitudes and media stay null.",
  },
  {
    id: "verify",
    title: "Draw receipts & digest consistency",
    subtitle:
      "Hash-linked digest roots, draw receipts, distribution checks, and pure commit-reveal verification math.",
  },
  {
    id: "directories-and-standards",
    title: "Directories, datasets, standards & market status",
    subtitle:
      "Self-describing catalogs, CC0 specification documents, cultural witness primitives, and paused-surface status endpoints.",
  },
];

const linkClass = "text-accent underline underline-offset-4 hover:text-accent-strong";

function StatusBadge({ s }: { s: Status }) {
  const cls =
    s === "shipped"
      ? "bg-ok/10 text-ok border-ok/30"
      : s === "partial"
        ? "bg-warning/10 text-warning border-warning/30"
        : "bg-surface-subtle text-ink-muted border-border-subtle";
  return (
    <span className={`border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider ${cls}`}>
      {s}
    </span>
  );
}

function AuthBadge({ auth }: { auth: NonNullable<Endpoint["auth"]> }) {
  const label =
    auth === "member-key"
      ? "auth: data key"
      : auth === "mixed"
        ? "auth: public + data key"
        : `auth: ${auth}`;
  return (
    <span className="border border-border-subtle bg-surface-subtle px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-ink-muted">
      {label}
    </span>
  );
}

export default function OpenDataIndex() {
  const shipped = ENDPOINTS.filter((e) => e.status === "shipped").length;
  const partial = ENDPOINTS.filter((e) => e.status === "partial").length;
  const planned = ENDPOINTS.filter((e) => e.status === "planned").length;

  return (
    <PageLayout width="standard">
      <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.14em] text-accent-strong">
        Open substrate · machine &amp; human directory
      </p>
      <PageHeader
        title="Data directory"
        size="large"
        description="Cambridge TCG's public data directory. The directory needs no account or key; each entry names its status, access requirement, shape, limit, and rights boundary."
        action={
          <Link
            href="/agents#workbench"
            className="inline-flex min-h-10 items-center border border-highlight bg-highlight px-4 py-2 text-sm font-medium text-ink-on-highlight transition hover:bg-accent-strong"
          >
            Try live workbench
          </Link>
        }
      />

      <div className="mb-8 flex flex-wrap items-center gap-x-4 gap-y-2 border-y border-border-strong py-3 text-sm text-ink-muted">
        <span>
          <strong className="font-mono text-ink">{shipped} shipped</strong> ·{" "}
          <span className="font-mono">{partial} partial</span> ·{" "}
          <span className="font-mono">{planned} planned</span>
        </span>
        <span aria-hidden="true" className="text-border-strong">
          |
        </span>
        <Link href="/agents/guides/data-operations" className={linkClass}>
          Data operations guide
        </Link>
        <Link href="/api/v1/manifest" prefetch={false} className={linkClass}>
          /api/v1/manifest
        </Link>
        <a href="/api/openapi.json" className={linkClass}>
          /api/openapi.json
        </a>
        <Link href="/data.json" prefetch={false} className={linkClass}>
          /data.json
        </Link>
        <Link href="/datasets" className={linkClass}>
          /datasets
        </Link>
      </div>

      <div className="mb-10 grid gap-5 md:grid-cols-2">
        <div className="border border-border-subtle bg-surface p-5">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-accent-strong">
            Access vs reuse rights
          </p>
          <p className="mt-2 text-sm leading-6 text-ink-muted">
            <strong className="text-ink">Public reachability is not an open-data license.</strong>{" "}
            Only an exact resource that explicitly declares{" "}
            <code className="font-mono text-xs text-ink">CC0-1.0</code> is CC0; mixed upstream
            responses are{" "}
            <code className="font-mono text-xs text-ink">NOASSERTION</code>, with known source tiers
            carried alongside their lineage. Inspect each response&apos;s license and source-rights
            fields before redistribution, training, or commercial reuse.
          </p>
        </div>

        <div className="border border-border-subtle bg-surface p-5">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-accent-strong">
            Two kinds of key
          </p>
          <p className="mt-2 text-sm leading-6 text-ink-muted">
            Protected price reads on{" "}
            <code className="font-mono text-xs text-ink">{DATA_OPERATION_PATH}</code>,{" "}
            <code className="font-mono text-xs text-ink">{DATA_MCP_PATH}</code>, and{" "}
            <code className="font-mono text-xs text-ink">/api/v1/member-prices</code> need a data
            key, which a person makes at{" "}
            <Link href="/key" className={linkClass}>
              /key
            </Link>
            . An agent key from{" "}
            <Link href="/account/agents" className={linkClass}>
              /account/agents
            </Link>{" "}
            is for the Coverage Hunt game: it works at{" "}
            <code className="font-mono text-xs text-ink">/api/mcp</code> only and reads no member
            prices.
          </p>
        </div>
      </div>

      <Section
        title="What this is for"
        description="Status is substrate-honest: planned endpoints name what the next builder can ship; partial endpoints name what they do not yet cover."
      >
        <ul className="grid gap-4 text-sm leading-6 text-ink-muted sm:grid-cols-2 lg:grid-cols-3">
          <li className="border border-border-subtle bg-surface p-4">
            <strong className="block text-ink">Collectors</strong>
            Structural card lookup, draw receipts, or a publication-status check. Legacy price
            values are withheld.
          </li>
          <li className="border border-border-subtle bg-surface p-4">
            <strong className="block text-ink">Agents</strong>
            LLM or otherwise. Public operations need no key; member price reads need a data key,
            which a person makes at{" "}
            <Link href="/key" className={linkClass}>
              /key
            </Link>
            . The Coverage Hunt game has agent keys of its own:{" "}
            <Link href="/methodology/agents" className={linkClass}>
              /methodology/agents
            </Link>
            .
          </li>
          <li className="border border-border-subtle bg-surface p-4">
            <strong className="block text-ink">Archivists</strong>
            Checking today&apos;s publication boundary. The date-shaped card route is
            compatibility-only and does not reconstruct history.
          </li>
          <li className="border border-border-subtle bg-surface p-4">
            <strong className="block text-ink">Other platforms</strong>
            Interoperate via typed schemas, or recompute the current draw-digest chain and retain a
            tip externally for later comparison.
          </li>
          <li className="border border-border-subtle bg-surface p-4 sm:col-span-2">
            <strong className="block text-ink">All minds &amp; non-default cognitions</strong>
            Beings whose cognition, sensory modality, economic frame, or temporal scale do not match
            the platform&apos;s defaults. See{" "}
            <Link href="/methodology/welcoming" className={linkClass}>
              /methodology/welcoming
            </Link>{" "}
            and <code className="font-mono text-xs text-ink">docs/connections/the-blind-spots.md</code>{" "}
            in the repository.
          </li>
        </ul>
      </Section>

      <Section
        title="Endpoints"
        description="Every entry lists its route, current lifecycle status, authentication requirement, and response shape."
      >
        <div className="space-y-10">
          {GROUPS.map((group) => {
            const items = ENDPOINTS.filter((e) => e.group === group.id);
            return (
              <div key={group.id}>
                <div className="mb-4 border-b border-border-subtle pb-2">
                  <h3 className="font-display brand-editorial text-xl font-semibold tracking-tight text-ink">
                    {group.title}
                  </h3>
                  <p className="mt-1 text-sm text-ink-muted">{group.subtitle}</p>
                </div>
                <ul className="space-y-3">
                  {items.map((e) => (
                    <li
                      key={e.path}
                      className="border border-border-subtle bg-surface p-4 sm:p-5"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <code className="break-all font-mono text-sm font-semibold text-accent-strong">
                          {e.path}
                        </code>
                        <StatusBadge s={e.status} />
                        {e.auth && e.auth !== "none" ? <AuthBadge auth={e.auth} /> : null}
                      </div>
                      <div className="mt-2 font-semibold text-ink">{e.title}</div>
                      <p className="mt-1 text-sm leading-6 text-ink-muted">{e.blurb}</p>
                      {e.shape ? (
                        <div className="mt-2.5 border-t border-border-subtle pt-2 font-mono text-xs text-ink-faint">
                          Shape: {e.shape}
                        </div>
                      ) : null}
                      {e.rateLimit ? (
                        <div className="mt-1 font-mono text-xs text-ink-faint">
                          Rate limit: {e.rateLimit}
                        </div>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </Section>

      <Section title="Conventions">
        <div className="grid gap-5 md:grid-cols-2">
          <div className="border border-border-subtle bg-surface p-5">
            <h3 className="font-semibold text-ink">Versioning</h3>
            <p className="mt-2 text-sm leading-6 text-ink-muted">
              The <code className="font-mono text-xs text-ink">/api/v1/*</code> prefix contains
              versioned public routes, including the universal-representation and data-operation
              surfaces. Unprefixed paths such as{" "}
              <code className="font-mono text-xs text-ink">/api/verify/*</code> and{" "}
              <code className="font-mono text-xs text-ink">/api/leaderboards</code>{" "}
              are older contracts. Shapes still vary between routes; use each entry&apos;s status and
              documented response rather than assuming one global contract.
            </p>
          </div>

          <div className="border border-border-subtle bg-surface p-5">
            <h3 className="font-semibold text-ink">Time</h3>
            <p className="mt-2 text-sm leading-6 text-ink-muted">
              JSON timestamps are normally ISO 8601 strings. Only endpoints that say so also provide
              Unix epoch fields or distinguish{" "}
              <code className="font-mono text-xs text-ink">@retrieved_at</code> from{" "}
              <code className="font-mono text-xs text-ink">@as_of</code>. Older endpoints do not all
              carry those pairs.
            </p>
          </div>

          <div className="border border-border-subtle bg-surface p-5">
            <h3 className="font-semibold text-ink">Identity</h3>
            <p className="mt-2 text-sm leading-6 text-ink-muted">
              Identifier shapes follow each endpoint&apos;s purpose. Card resources may use string
              SKUs, and math-mirror resources may include a SHA-256 hash of canonical public
              content. Public person and transaction projections omit internal account identifiers.
              Read the documented response shape; no identifier form appears on every response.
            </p>
          </div>

          <div className="border border-border-subtle bg-surface p-5">
            <h3 className="font-semibold text-ink">SKU format</h3>
            <p className="mt-2 text-sm leading-6 text-ink-muted">
              Versioned card interfaces accept and emit the canonical SKU format:{" "}
              <code className="font-mono text-xs text-ink">
                {"<game>-<set>-<number>-<lang>[-<variant>]"}
              </code>
              . Lowercase, hyphen-separated, machine-parseable, language-aware. {PUBLIC_GAME_COUNT}{" "}
              public game codes are registered; {PUBLIC_CONFIRMED_GAME_COUNT} currently have catalog
              rows. Legacy stored and input forms still exist. Interfaces normalise them only where
              their documented resolver supports that form; do not assume every stored row conforms.
              See{" "}
              <Link href="/methodology/sku-standard" className={linkClass}>
                /methodology/sku-standard
              </Link>{" "}
              for the spec; canonical implementation is{" "}
              <code className="font-mono text-xs text-ink">packages/sku/</code> in the monorepo.
            </p>
          </div>

          <div className="border border-border-subtle bg-surface p-5">
            <h3 className="font-semibold text-ink">Errors</h3>
            <p className="mt-2 text-sm leading-6 text-ink-muted">
              The HTTP status is authoritative. Older routes may return a string in{" "}
              <code className="font-mono text-xs text-ink">error</code>; envelope-based and
              data-operation routes return a structured code and message. Check the endpoint&apos;s
              documented shape before parsing it.
            </p>
          </div>

          <div className="border border-border-subtle bg-surface p-5">
            <h3 className="font-semibold text-ink">Rate limits</h3>
            <p className="mt-2 text-sm leading-6 text-ink-muted">
              Limits differ by route, and not every public route publishes one yet. An absent number
              is not permission for unbounded traffic. A data key carries a 30/min limit on price
              observations, and{" "}
              <Link href="/membership" className={linkClass}>
                your plan&apos;s limit
              </Link>{" "}
              on derived market reads; the MCP agent gateway documents its own limit at{" "}
              <Link href="/methodology/agents" className={linkClass}>
                /methodology/agents
              </Link>
              .
            </p>
          </div>
        </div>
      </Section>

      <Section title="How to ask for what isn't here">
        <div className="space-y-4 text-sm leading-6 text-ink-muted">
          <p>If you need data the platform has but is not exposing:</p>
          <ol className="list-decimal space-y-2 pl-5">
            <li>
              Check whether it is under a planned endpoint above (most things are named in the
              planned set; that is the queue).
            </li>
            <li>Email contact@cambridgetcg.com with the use case.</li>
            <li>
              To read prices from a script or an agent, use a data key, which a person makes at{" "}
              <Link href="/key" className={linkClass}>
                /key
              </Link>
              . To play Coverage Hunt, a signed-in person can make an agent key at{" "}
              <Link href="/account/agents" className={linkClass}>
                /account/agents
              </Link>
              . An agent can&apos;t register itself for now (see{" "}
              <Link href="/methodology/agents" className={linkClass}>
                /methodology/agents
              </Link>
              ).
            </li>
          </ol>
          <p>
            The platform commits to substrate honesty about what is open and what is not.{" "}
            <strong className="text-ink">
              If something is planned here and is not shipped yet, that is a real promise.
            </strong>{" "}
            Future builders consult this page when deciding what to ship next.
          </p>
        </div>
      </Section>

      <footer className="mt-10 border-t border-border-subtle pt-5 text-xs leading-6 text-ink-faint">
        <em>
          Source-of-truth for this page:{" "}
          <code className="font-mono">docs/connections/the-open-substrate.md</code>. Doctrinal
          frame: <code className="font-mono">docs/principles/substrate-honesty.md</code> +{" "}
          <code className="font-mono">docs/principles/transparency.md</code>. Companion welcoming:{" "}
          <Link href="/methodology/welcoming" className={linkClass}>
            /methodology/welcoming
          </Link>
          . The door is open; the substrate is queryable; the door is warm to the touch.
        </em>
      </footer>
    </PageLayout>
  );
}
