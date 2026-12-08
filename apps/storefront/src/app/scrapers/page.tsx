/**
 * /scrapers — the welcome for web crawlers and HTML harvesters.
 *
 * Where /agents serves apps and autonomous agents through the shared
 * data operations and MCP doors, this page welcomes web crawlers and
 * scrapers: prefer structured JSON routes over scraping HTML, and if
 * you must crawl HTML, use robots.txt, sitemap.xml and JSON-LD accurately.
 *
 * Filed for kingdom-082 (the-hospitality.md). Phase B.
 */

import type { Metadata } from "next";
import Link from "next/link";
import { audienceMetadata } from "@/lib/ui/Audience";
import { PageLayout } from "@/lib/ui/PageLayout";
import { PageHeader } from "@/lib/ui/PageHeader";
import { DATA_OPERATION_PATH } from "@/lib/datafeed/data-operation-contracts";
import { FEEDBACK_OPEN_CHECK, FEEDBACK_READ_AIM } from "@/lib/feedback/promise";
import { repoDocRef } from "@/lib/repository";
import { CopyCodeBlock } from "@/components/agents/CopyCodeBlock";

export const metadata: Metadata = {
  title: "Welcome — web scrapers — Cambridge TCG",
  description:
    "Cambridge TCG's scraper door. Prefer /api/v1/data/operations and /api/v1/* (JSON) over HTML scraping. If you must crawl HTML, use robots.txt, sitemap.xml, schema.org JSON-LD and polite cadence.",
  other: audienceMetadata("scraper", ["welcome", "scraper", "discovery"]),
};

const link = "text-accent underline underline-offset-4 hover:text-accent-strong";
const section = "border-t border-border-strong py-8";

const scraperQuickstart = `curl https://cambridgetcg.com${DATA_OPERATION_PATH} \\
  -H 'Content-Type: application/json' \\
  -H 'User-Agent: my-crawler/1.0 (ops@example.com)' \\
  -d '{"operation":"datasets.list","arguments":{}}'`;

const STRUCTURED_ROUTES = [
  {
    label: "Shared data operations (preferred)",
    path: DATA_OPERATION_PATH,
    note: "Public datasets.list and identity.resolve; member key and active source permission for observations.",
  },
  {
    label: "Structural card lookup (prices withheld)",
    path: "/api/v1/universal/card/[sku]",
    note: "Keyed math-mirror fields with explicit source_license.",
  },
  {
    label: "Card list (per set)",
    path: "/api/v1/universal/set/[code]",
    note: "Bounded set listing without scraping catalog pages.",
  },
  {
    label: "Bulk publication status (0 card rows)",
    path: "/data/catalog.jsonl",
    note: "Honest paused-status door rather than a silent empty dump.",
  },
  {
    label: "Sets per game",
    path: "/api/v1/universal/sets/[game]",
    note: "Stable game set directory.",
  },
  {
    label: "Every game",
    path: "/api/v1/universal/games",
    note: "Confirmed game codes and names.",
  },
] as const;

const DISCOVERY_FILES = [
  {
    path: "/robots.txt",
    description:
      "What is allowed, Crawl-delay: 2, sitemap pointer and per-bot directives.",
  },
  {
    path: "/sitemap.xml",
    description:
      "Public page, reference and guide URLs with verified lastModified dates where known (unknown dates stay absent rather than invented).",
  },
  {
    path: "/.well-known/cambridge-tcg.json",
    description:
      "Machine-readable project declaration with resource status, access classes and methodology links.",
  },
  {
    path: "/.well-known/mcp-config.json",
    description:
      "Streamable HTTP MCP connection details for /api/mcp and the data_service at /api/mcp/data.",
  },
  {
    path: "/llms.txt",
    description:
      "Compact plain-text index of discovery pointers, guides and resource access boundaries.",
  },
] as const;

export default async function ScrapersWelcomePage() {
  return (
    <PageLayout width="standard">
      <div lang="en">
        <p className="mb-3 inline-block border-l-2 border-accent pl-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
          Hospitality in codes · for web crawlers &amp; scrapers
        </p>

        <PageHeader
          title="We’d rather give you the JSON."
          size="large"
          description="HTML scraping is a fragile contract for both of us: layouts evolve, parsers break and HTML costs far more to serve than structured JSON. Use the shared data operations or keyed /api/v1/* endpoints instead."
          action={
            <Link
              href="/agents"
              className="inline-flex min-h-10 items-center border border-highlight bg-highlight px-4 py-2 text-sm font-medium text-ink-on-highlight transition hover:bg-accent-strong"
            >
              Open data workbench
            </Link>
          }
        />

        {/* Preferred structured API */}
        <section aria-labelledby="scrapers-json" className={section}>
          <div className="mb-5">
            <h2
              id="scrapers-json"
              className="font-display brand-editorial text-2xl tracking-[-0.02em] text-ink"
            >
              If you&rsquo;re here to collect data, use these routes instead
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-ink-muted">
              Public reach is not a blanket CC0 grant. Cambridge-authored catalog descriptions may
              carry CC0; mixed catalog data carries <code>NOASSERTION</code>. Preserve{" "}
              <code>_meta.license</code> and <code>_meta.source_license</code> on every response.
            </p>
          </div>

          <div className="mb-6">
            <CopyCodeBlock
              code={scraperQuickstart}
              label={`Quickstart · POST ${DATA_OPERATION_PATH}`}
              caption="Discover available datasets, paused doors and their exact access/reuse terms before crawling."
            />
          </div>

          <div className="grid gap-px border border-border-subtle bg-border-subtle md:grid-cols-2">
            {STRUCTURED_ROUTES.map((route) => (
              <div key={route.path} className="bg-surface p-4 sm:p-5">
                <p className="text-xs font-medium text-ink-muted">{route.label}</p>
                <p className="mt-1 font-mono text-sm font-semibold text-ink">{route.path}</p>
                <p className="mt-1.5 text-xs leading-5 text-ink-faint">{route.note}</p>
              </div>
            ))}
          </div>

          <p className="mt-4 text-xs leading-6 text-ink-faint">
            See{" "}
            <Link href="/api/v1/welcome" prefetch={false} className={link}>
              /api/v1/welcome
            </Link>{" "}
            for the full resource directory,{" "}
            <Link href="/agents/guides/data-operations" className={link}>
              the data operations guide
            </Link>{" "}
            for HTTP/MCP examples, or{" "}
            <Link href="/agents/guides/mirror-the-catalog" className={link}>
              the paused bulk-catalog guide
            </Link>{" "}
            for polite refresh discipline.
          </p>
        </section>

        {/* HTML crawl discovery */}
        <section aria-labelledby="scrapers-html" className={section}>
          <h2 id="scrapers-html" className="font-display brand-editorial mb-2 text-2xl text-ink">
            If you must crawl HTML
          </h2>
          <p className="mb-5 max-w-3xl text-sm leading-6 text-ink-muted">
            Archive crawlers, accessibility auditors and search indexers have legitimate reasons to
            inspect rendered HTML. Start with these machine-readable discovery files rather than
            guessing paths.
          </p>
          <div className="grid gap-px border border-border-subtle bg-border-subtle">
            {DISCOVERY_FILES.map((file) => (
              <div key={file.path} className="bg-surface p-4">
                <Link href={file.path} prefetch={false} className={`${link} font-mono text-sm`}>
                  {file.path}
                </Link>
                <p className="mt-1 text-sm leading-6 text-ink-muted">{file.description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Crawl etiquette */}
        <section aria-labelledby="scrapers-etiquette" className={section}>
          <h2 id="scrapers-etiquette" className="font-display brand-editorial mb-4 text-2xl text-ink">
            Crawl etiquette
          </h2>
          <ul className="space-y-3 border border-border-subtle bg-surface p-5 text-sm leading-6 text-ink-muted">
            <li>
              <strong className="text-ink">User-Agent:</strong> send{" "}
              <code className="font-mono text-ink">
                &lt;project&gt;/&lt;version&gt; (&lt;contact-email&gt;)
              </code>
              . A contact makes communication possible; it does not promise outreach before an
              infrastructure or security control acts.
            </li>
            <li>
              <strong className="text-ink">
                Honour <code className="font-mono">Crawl-delay: 2</code>
              </strong>{" "}
              from <code>/robots.txt</code>. See advisory per-resource cadence at{" "}
              <Link href="/api/v1/rate-limits" prefetch={false} className={link}>
                /api/v1/rate-limits
              </Link>
              .
            </li>
            <li>
              <strong className="text-ink">Cache when permitted:</strong> respect{" "}
              <code>Cache-Control</code> and response freshness metadata rather than re-fetching
              unchanged pages.
            </li>
            <li>
              <strong className="text-ink">Honour HTTP 429:</strong> check <code>Retry-After</code>{" "}
              and back off on repeated responses even when no machine-readable delay is present.
            </li>
            <li>
              <strong className="text-ink">Respect source rights:</strong> do not bulk re-export
              records marked <code className="font-mono">internal-only</code> or assume{" "}
              <code className="font-mono">NOASSERTION</code> grants reuse rights. Legacy
              CardRush-derived values are withheld rather than gated behind login.
            </li>
          </ul>
        </section>

        {/* Schema.org */}
        <section aria-labelledby="scrapers-schema" className={section}>
          <h2 id="scrapers-schema" className="font-display brand-editorial mb-3 text-2xl text-ink">
            Structured-data markup on HTML pages
          </h2>
          <p className="max-w-3xl text-sm leading-6 text-ink-muted">
            Selected Cambridge TCG pages emit{" "}
            <a href="https://schema.org" className={link}>
              schema.org
            </a>{" "}
            JSON-LD blocks where accurate — including <code>Product</code> identity (without
            retired first-party <code>Offer</code> blocks), <code>DataCatalog</code> on{" "}
            <Link href="/datasets" className={link}>
              /datasets
            </Link>
            , <code>BreadcrumbList</code> and <code>DefinedTermSet</code> on{" "}
            <Link href="/glossary" className={link}>
              /glossary
            </Link>
            . Parse <code>application/ld+json</code> rather than brittle CSS selectors.
          </p>
          <p className="mt-3 text-xs text-ink-faint">
            schema.org coverage is ongoing; gaps are tracked in{" "}
            <code>{repoDocRef("docs/principles/substrate-honesty-audit.md")}</code>.
          </p>
        </section>

        {/* Contact & doors */}
        <footer className="space-y-2 border-t border-border-subtle pt-6 text-xs text-ink-faint">
          <p>
            Feedback channel:{" "}
            <Link href="/api/v1/feedback" prefetch={false} className={link}>
              POST /api/v1/feedback
            </Link>
            . {FEEDBACK_OPEN_CHECK} {FEEDBACK_READ_AIM} Or email{" "}
            <code className="font-mono text-ink-muted">contact@cambridgetcg.com</code>.
          </p>
          <p>
            Other doors:{" "}
            <Link href="/agents" className={link}>
              /agents
            </Link>{" "}
            (builder workbench) ·{" "}
            <Link href="/agents/guides" className={link}>
              /agents/guides
            </Link>{" "}
            (walkthroughs) ·{" "}
            <Link href="/datasets" className={link}>
              /datasets
            </Link>{" "}
            (dataset status catalog) ·{" "}
            <Link href="/welcome-all" className={link}>
              /welcome-all
            </Link>{" "}
            (umbrella) ·{" "}
            <Link href="/platform" className={link}>
              /platform
            </Link>{" "}
            (human positioning)
          </p>
        </footer>
      </div>
    </PageLayout>
  );
}
