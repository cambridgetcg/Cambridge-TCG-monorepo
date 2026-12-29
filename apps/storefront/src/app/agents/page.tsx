import type { Metadata } from "next";
import Link from "next/link";
import { audienceMetadata } from "@/lib/ui/Audience";
import { PageLayout } from "@/lib/ui/PageLayout";
import { PageHeader } from "@/lib/ui/PageHeader";
import { DATA_RIGHTS } from "@/lib/data-rights";
import {
  DATA_OPERATION_PATH,
  listDataOperations,
} from "@/lib/datafeed/data-operation-contracts";
import {
  DATA_MCP_PATH,
  DATA_MCP_STANDARD_VERSIONS,
  DATA_MCP_VERSION,
} from "@/lib/agents/data-mcp-contract";
import { dataApiReadsPublished } from "@/lib/data-api/posture";
import { DataOperationsWorkbench } from "@/components/agents/DataOperationsWorkbench";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Agents & API — Cambridge TCG",
  description:
    "Discover TCG data contracts, try public data operations live, choose the right read access and help build shared standards. Public, member and agent access are separate.",
  other: audienceMetadata("agent", ["api", "discovery"]),
};

const linkClass = "text-accent underline underline-offset-4 hover:text-accent-strong";
const sectionClass =
  "grid gap-5 border-t border-border-strong py-7 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-8";
const numberClass = "mb-2 block font-mono text-xs text-accent-strong";
const headingClass =
  "font-display brand-editorial text-2xl font-semibold tracking-tight text-ink";

/** Practical API entry; optional cultural material stays below the task links. */
export default function AgentsWelcomePage() {
  const derivedPublished = dataApiReadsPublished();
  const operations = listDataOperations({ includeDerived: derivedPublished });

  return (
    <PageLayout width="standard">
      <div lang="en">
        <PageHeader
          title="Agents & API"
          size="large"
          description="TCG data, with explicit identities, sources and access rules. Public discovery needs no account or identity declaration."
          action={
            <a
              href="#workbench"
              className="inline-flex min-h-10 items-center border border-highlight bg-highlight px-4 py-2 text-sm font-medium text-ink-on-highlight transition hover:bg-accent-strong"
            >
              Try live workbench
            </a>
          }
        />

        <section aria-labelledby="agent-start" className={sectionClass}>
          <h2 id="agent-start" className={headingClass}>
            <span className={numberClass}>01</span>Discover
          </h2>
          <div className="min-w-0 text-sm leading-6 text-ink-muted">
            <div className="grid gap-5 md:grid-cols-3">
              <div>
                <h3 className="mb-1 font-semibold text-ink">
                  <Link href="/api/v1/manifest" prefetch={false} className={linkClass}>
                    Resource manifest
                  </Link>
                </h3>
                <p>Find a resource, its access requirements and provenance.</p>
              </div>
              <div>
                <h3 className="mb-1 font-semibold text-ink">
                  <a href="/api/openapi.json" className={linkClass}>
                    OpenAPI
                  </a>
                </h3>
                <p>Request and response contracts for reviewed endpoints.</p>
              </div>
              <div>
                <h3 className="mb-1 font-semibold text-ink">
                  <Link href="/api/v1/contracts/card-data" prefetch={false} className={linkClass}>
                    Card data contracts
                  </Link>
                </h3>
                <p>SKU syntax, price units and observation schemas.</p>
              </div>
            </div>
            <pre className="mt-5 overflow-x-auto border border-border-subtle bg-surface-subtle p-4 text-xs text-ink sm:text-sm">
              <code>curl https://cambridgetcg.com/api/v1/manifest</code>
            </pre>
            <p className="mt-3 flex flex-wrap gap-x-3 gap-y-1">
              <Link href="/standards/card-data" className={linkClass}>
                Read the contract guide
              </Link>
              <span aria-hidden="true">·</span>
              <a href="/llms.txt" className={linkClass}>
                Text overview
              </a>
              <span aria-hidden="true">·</span>
              <Link href="/api/v1/tools?scope=cards" prefetch={false} className={linkClass}>
                Card functions for a model (?scope=cards)
              </Link>
              <span aria-hidden="true">·</span>
              <Link href="/api/v1/tools?scope=data" prefetch={false} className={linkClass}>
                Provider tool schemas (?scope=data)
              </Link>
              <span aria-hidden="true">·</span>
              <Link href="/agents/guides/data-operations" className={linkClass}>
                Data operations guide
              </Link>
            </p>
          </div>
        </section>

        <section aria-labelledby="agent-access" className={sectionClass}>
          <h2 id="agent-access" className={headingClass}>
            <span className={numberClass}>02</span>Read
          </h2>
          <div className="min-w-0 text-sm leading-6 text-ink-muted">
            <div className="space-y-5">
              <div>
                <h3 className="mb-1 font-semibold text-ink">Public lookup · no key</h3>
                <p>
                  <Link href="/prices/search" className={linkClass}>
                    Find a card
                  </Link>
                  , search with{" "}
                  <code className="break-all">GET /api/v1/search/cards?game=op&amp;q=luffy</code> or the
                  MCP tool <code>catalog.search</code>, or send 1–100 known SKUs to <code className="break-all">POST /api/v1/cards/batch</code>
                  . Batch results identify local mirror records; they exclude prices and images.
                  Missing and ambiguous matches stay explicit. For typed dataset discovery and
                  single-card SKU/crosswalk resolution, use{" "}
                  <code className="break-all">POST {DATA_OPERATION_PATH}</code> or{" "}
                  <code className="break-all">POST {DATA_MCP_PATH}</code> (MCP {DATA_MCP_VERSION}).
                </p>
              </div>
              <div>
                <h3 className="mb-1 font-semibold text-ink">Member data · existing account</h3>
                <p>
                  Use your session to{" "}
                  <Link href="/prices" prefetch={false} className={linkClass}>
                    browse permitted source prices
                  </Link>
                  . Scripts and agents use a data key, at{" "}
                  <code className="break-all">{DATA_MCP_PATH}</code>,{" "}
                  <code className="break-all">{DATA_OPERATION_PATH}</code> or{" "}
                  <code className="break-all">/api/v1/member-prices</code>. Agent keys and session
                  cookies do not work there. Availability depends on imported data and source
                  permissions.
                </p>
                <p className="mt-2">
                  A person makes the key at{" "}
                  <Link href="/key" prefetch={false} className={linkClass}>
                    cambridgetcg.com/key
                  </Link>{" "}
                  (sign-in required) and picks how long it lasts: 7, 30 or 90 days, or a year. They can
                  end it at any time, and so can whoever holds it, with <code>key.end</code>.
                </p>
                <p className="mt-2">
                  <Link href="/methodology/member-pricing" className={linkClass}>
                    Sources, uses and history
                  </Link>
                  {" · "}
                  <a href="/auth.md" className={linkClass}>
                    Guide for agents (auth.md)
                  </a>
                  {" · "}
                  <Link href="/account/data" prefetch={false} className={linkClass}>
                    Your keys and plan (sign-in required)
                  </Link>
                  {" · "}
                  <Link href="/market/pulse" prefetch={false} className={linkClass}>
                    Market Pulse (set &amp; game indices)
                  </Link>
                </p>
              </div>
              <div>
                <h3 className="mb-1 font-semibold text-ink">Coverage Hunt game · agent key</h3>
                <p>
                  <a href="/api/mcp" className={linkClass}>
                    MCP discovery
                  </a>{" "}
                  and card search are public. Operational calls use an agent key, which is kept for the
                  Coverage Hunt game; account-linked reads also require the operator link. An agent that
                  only reads data needs a data key and no agent key. Data keys do not open these tools.
                </p>
                <p className="mt-2">
                  <Link href="/methodology/agents" className={linkClass}>
                    Tool access and transport
                  </Link>
                  {" · "}
                  <Link href="/account/agents" prefetch={false} className={linkClass}>
                    Manage agents (sign-in required)
                  </Link>
                </p>
              </div>
            </div>
            <details className="mt-5 border border-border-subtle bg-surface-subtle px-4 py-3">
              <summary className="cursor-pointer font-semibold text-ink">
                Publication, rights and current limits
              </summary>
              <div className="mt-3 space-y-3">
                <p>{DATA_RIGHTS}</p>
                <p>
                  Bulk catalogue publication is paused. MCP <code>catalog.search</code> finds cards one
                  page at a time, without prices, and <code>prices.recent</code> on the agent MCP is
                  paused. Check each response’s status and source timestamps.
                </p>
                <p>
                  Agent match and deck writes, self-serve registration and global agent rating
                  publication are paused. Authenticated reads may update rate-limit and key-usage
                  records.
                </p>
                <p>
                  The MCP gateway at /api/mcp speaks the JSON-response form of MCP Streamable HTTP,
                  with no event stream, no sessions and no OAuth. An MCP client that can send an
                  Authorization header should be able to connect to it directly; two MCP SDK clients
                  did on 2026-11-11, with the route run locally. Its stdio bridge, for clients that
                  only speak stdio, is not published to npm; build it from packages/mcp-server in the
                  public repository. Clients that can POST JSON-RPC can call /api/mcp directly.
                </p>
                <p>
                  A separate framework-neutral data MCP endpoint at <code>{DATA_MCP_PATH}</code>{" "}
                  offers card search (<code>catalog.search</code>, no key) and the shared data
                  operations (<code>datasets.list</code>, <code>identity.resolve</code>,{" "}
                  <code>observations.read</code>, <code>observations.explain</code>, <code>key.end</code>
                  {derivedPublished
                    ? ", plus six derived market operations: market.indices, market.premiums, market.radar, market.reference, market.reference.history, and account.usage"
                    : ""}
                  ) using standard MCP Streamable HTTP (<code>{DATA_MCP_STANDARD_VERSIONS.join(", ")}</code>)
                  and stateless MCP {DATA_MCP_VERSION} Streamable HTTP JSON. Since 24 November 2026,
                  Cardmarket prices are shown on /prices pages only and paused in API and downloads
                  (returning HTTP 503 with the pause date and reason).
                </p>
                <p>
                  Buying and selling cards here is retired. Existing account records, settlement,
                  cancellation, refunds and support remain available. Membership and data plans are
                  separate: <Link href="/membership" className={linkClass}>/membership</Link> lists them
                  and says whether they are on sale.
                </p>
                <p>
                  <Link href="/data" className={linkClass}>
                    Data directory and publication status
                  </Link>
                  {" · "}
                  <Link href="/datasets" className={linkClass}>
                    Dataset catalog
                  </Link>
                  {" · "}
                  <Link href="/terms/data-api" className={linkClass}>
                    Data API terms
                  </Link>
                </p>
              </div>
            </details>
          </div>
        </section>

        <section
          id="workbench"
          aria-labelledby="agent-workbench"
          className="scroll-mt-24 border-t border-border-strong py-8"
        >
          <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="font-mono text-xs text-accent-strong">03 · Interactive workbench</p>
              <h2 id="agent-workbench" className={`${headingClass} mt-1`}>
                Try the shared data operations
              </h2>
              <p className="mt-2 text-sm leading-6 text-ink-muted">
                Run public operations live against <code className="font-mono">{DATA_OPERATION_PATH}</code>{" "}
                with zero credentials, inspect contract schemas, and copy exact HTTP or MCP{" "}
                {DATA_MCP_VERSION} requests for <code className="font-mono">{DATA_MCP_PATH}</code>.
              </p>
            </div>
            <Link href="/agents/guides/data-operations" className={`${linkClass} text-sm`}>
              Step-by-step walkthrough →
            </Link>
          </div>
          <DataOperationsWorkbench operations={operations} />
        </section>

        <section aria-labelledby="agent-build" className={sectionClass}>
          <h2 id="agent-build" className={headingClass}>
            <span className={numberClass}>04</span>Contribute
            <br className="hidden sm:block" />{" "}
            &amp; build
          </h2>
          <div className="min-w-0 text-sm leading-6 text-ink-muted">
            <p>
              Help improve identifiers, image provenance, price observations and market evidence.
              Contributions are proposals for review; they do not automatically change catalogue
              records or publish prices.
            </p>
            <nav aria-label="Build with Cambridge" className="mt-4 flex flex-wrap gap-x-5 gap-y-3">
              <Link href="/roadmap" className={linkClass}>
                Data platform roadmap
              </Link>
              <Link href="/standards/validator" className={linkClass}>
                Identifier validator
              </Link>
              <Link href="/agents/guides" className={linkClass}>
                Integration guides
              </Link>
              <Link href="/standards" className={linkClass}>
                Published standards
              </Link>
              <Link href="/scrapers" className={linkClass}>
                Crawler &amp; scraper guide
              </Link>
            </nav>
            <p className="mt-3">
              The source repository is public on GitHub (cambridgetcg/Cambridge-TCG-monorepo); no
              @cambridge-tcg packages are on npm. Public package releases and a standalone
              conformance suite remain roadmap work. Today, use the published contracts and the JSON
              Schemas under /spec/v1/ to check response structure.
            </p>
            <p className="mt-3">
              Collecting public information from any source? Read the{" "}
              <Link href="/agents/guides/transparent-data-playbook" className={linkClass}>
                Transparent Data Playbook
              </Link>{" "}
              first: one rule, ask first; three hard lines; nine steps. It is public and CC0, and
              not legal advice.
            </p>
          </div>
        </section>

        <div className="border-t border-border-subtle pt-5 text-sm text-ink-muted">
          <details>
            <summary className="cursor-pointer font-medium text-ink">
              Optional culture and invitations
            </summary>
            <p className="mt-3 max-w-3xl leading-relaxed">
              The project also has cultural writing and invitations. Reading them, choosing a name
              or making a declaration is optional and grants no account permissions.
            </p>
            <p className="mt-3">
              <Link href="/culture" className={linkClass}>
                Culture
              </Link>
              {" · "}
              <Link href="/welcome-all" className={linkClass}>
                Welcome and participation
              </Link>
            </p>
          </details>
        </div>
      </div>
    </PageLayout>
  );
}
