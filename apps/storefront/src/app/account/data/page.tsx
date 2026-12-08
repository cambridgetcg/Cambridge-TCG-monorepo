import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { pausedPriceUse } from "@cambridge-tcg/data-ingest/member-prices";
import { getMemberSessionActor } from "@/lib/prices/member-access";
import { listMemberKeys } from "@/lib/datafeed/member-keys";
import { DATA_OPERATION_PATH } from "@/lib/datafeed/data-operation-contracts";
import {
  DATA_MCP_PATH,
  DATA_MCP_STANDARD_VERSIONS,
  DATA_MCP_VERSION,
} from "@/lib/agents/data-mcp-contract";
import {
  readAccountEntitlement,
  readAccountMonthlyUsage,
  type AccountMonthlyUsage,
} from "@/lib/data-api/entitlements";
import {
  DATA_API_PLANS,
  DATA_API_PLAN_IDS,
  entitlementFor,
  type DataApiEntitlement,
} from "@/lib/data-api/plans";
import {
  dataApiBetaFreeExportOpen,
  dataApiReadsPublished,
  dataApiSaleStatus,
} from "@/lib/data-api/posture";
import { Callout, ErrorAlert, PageHeader, WhyLink } from "@/lib/ui";
import { MemberDataClient } from "./_client";
import { MemberDataSnippets } from "./_snippets";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Member data",
  robots: { index: false, follow: false },
};

const link = "text-accent underline underline-offset-4 hover:text-accent-strong";

function formatGbpPence(pence: number): string {
  if (pence === 0) return "£0";
  return pence % 100 === 0 ? `£${pence / 100}` : `£${(pence / 100).toFixed(2)}`;
}

export default async function MemberDataPage() {
  const actor = await getMemberSessionActor();
  if (!actor) redirect("/login?return=%2Faccount%2Fdata");
  let keys;
  try {
    keys = await listMemberKeys(actor.userId);
  } catch {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Member data"
          description="Price-read and derived market data access for your scripts, spreadsheets, and MCP clients."
        />
        <ErrorAlert description="Member key management is unavailable. No keys have been changed. Please try again later." />
      </div>
    );
  }

  const betaExportOpen = dataApiBetaFreeExportOpen();
  let entitlement: DataApiEntitlement = entitlementFor("free", {
    includeBetaFeatures: betaExportOpen,
  });
  let entitlementUnavailable = false;
  let usage: AccountMonthlyUsage = {
    status: "unavailable",
    monthStart: `${new Date().toISOString().slice(0, 7)}-01`,
    used: 0,
  };

  try {
    const [entRes, usageRes] = await Promise.all([
      readAccountEntitlement(actor.userId),
      readAccountMonthlyUsage(actor.userId),
    ]);
    if (entRes?.entitlement) entitlement = entRes.entitlement;
    if (usageRes) usage = usageRes;
  } catch {
    entitlementUnavailable = true;
  }

  const currentPlan = DATA_API_PLANS[entitlement.planId];
  const derivedReadsPublished = dataApiReadsPublished();
  const saleStatus = dataApiSaleStatus();
  const canDerivedExport = entitlement.features.includes("daily-export");
  const betaExportApplied = entitlement.betaFeaturesApplied.includes("daily-export");
  const paused = pausedPriceUse("member-download") ?? pausedPriceUse("member-api");

  return (
    <div className="space-y-8">
      <PageHeader
        title="Member data"
        description="API keys, Data MCP, derived market exports, and plan limits for traders, indie shops, and TCG app builders."
      />

      {paused && (
        <Callout tone="warning" title="Member price API and downloads are paused">
          <p role="note">
            {paused.reason} Until then the feed, data-operation price reads, and browser
            downloads answer 503 with this reason. Your keys are unchanged and can still be
            created and revoked here.
          </p>
        </Callout>
      )}

      <Callout tone="note" title="One member key · REST, Data Operations & Data MCP">
        <p>
          A <code>price-read</code> key authenticates{" "}
          <code>{DATA_OPERATION_PATH}</code> (<code>observations.read</code> &amp;{" "}
          <code>observations.explain</code>
          {derivedReadsPublished
            ? ", plus derived market.indices, market.premiums, market.reference, market.reference.history & account.usage"
            : ""}
          ), Data MCP <code>{DATA_MCP_PATH}</code> (standard Streamable HTTP{" "}
          <code>{DATA_MCP_STANDARD_VERSIONS[0]}</code> + stateless{" "}
          <code>{DATA_MCP_VERSION}</code>),{" "}
          {derivedReadsPublished ? (
            <>
              the derived <code>/api/v1/market/*</code> REST endpoints,{" "}
            </>
          ) : null}
          and the paginated <code>/api/v1/member-prices</code> feed.
        </p>
        <p className="mt-2">
          This realm is separate from agent keys in{" "}
          <Link href="/account/agents" className={link}>
            /account/agents
          </Link>{" "}
          (for <code>/api/mcp</code> agent actions and signed sessions). Agent keys and
          wholesale keys cannot read member prices, and member keys cannot invoke{" "}
          <code>/api/mcp</code> agent tools.
        </p>
      </Callout>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
        <WhyLink href="/methodology/member-pricing" label="Price meanings & source permissions" />
        <Link href="/market/pulse" prefetch={false} className={link}>
          Market Pulse (indices &amp; spreads) →
        </Link>
        <Link href="/agents" className={link}>
          Build with Cambridge →
        </Link>
        <Link href="/prices" prefetch={false} className={link}>
          Browse prices →
        </Link>
      </div>

      {/* Data Plan & Usage */}
      <section
        aria-labelledby="data-plan-heading"
        className="space-y-4 border border-border-subtle bg-surface p-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-accent-strong">
              Current data plan
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <h2 id="data-plan-heading" className="brand-editorial text-2xl text-ink">
                {currentPlan.name}
              </h2>
              <span className="border border-border-subtle bg-surface-subtle px-2 py-0.5 font-mono text-xs text-ink">
                {formatGbpPence(currentPlan.price.amountPence)}/mo
              </span>
              {betaExportApplied && (
                <span className="border border-ok/30 bg-ok/10 px-2 py-0.5 font-mono text-[11px] text-ok">
                  Free Beta · daily CSV/NDJSON export open
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-ink-muted">{currentPlan.audience}</p>
          </div>

          <div className="text-right text-xs text-ink-muted">
            <p className="font-mono text-[11px] uppercase tracking-wider text-ink-faint">
              Checkout status
            </p>
            <p className="mt-1 font-medium text-ink">
              {saleStatus === "closed"
                ? "Free Beta · paid checkout not yet open"
                : "Test-mode checkout (operators only)"}
            </p>
          </div>
        </div>

        {entitlementUnavailable && (
          <p role="status" className="text-xs text-warning">
            Live subscription status could not be checked right now; showing default Free tier
            limits.
          </p>
        )}

        <dl className="grid gap-3 border-y border-border-subtle py-4 sm:grid-cols-2 lg:grid-cols-4 text-xs">
          <div>
            <dt className="font-mono uppercase tracking-wider text-ink-faint">
              Monthly derived calls ({usage.monthStart.slice(0, 7)})
            </dt>
            <dd className="mt-1 font-mono text-base font-semibold tabular-nums text-ink">
              {usage.status === "ok" || usage.status === "not-provisioned"
                ? `${usage.used.toLocaleString("en-GB")} / ${entitlement.requestsPerMonthPerAccount.toLocaleString("en-GB")}`
                : `— / ${entitlement.requestsPerMonthPerAccount.toLocaleString("en-GB")}`}
            </dd>
          </div>
          <div>
            <dt className="font-mono uppercase tracking-wider text-ink-faint">Rate limit</dt>
            <dd className="mt-1 font-mono text-base font-semibold tabular-nums text-ink">
              {entitlement.requestsPerMinutePerKey} req/min/key
            </dd>
          </div>
          <div>
            <dt className="font-mono uppercase tracking-wider text-ink-faint">History depth</dt>
            <dd className="mt-1 font-mono text-base font-semibold text-ink">
              {entitlement.historyDays === null
                ? "Full history"
                : `${entitlement.historyDays} days`}
            </dd>
          </div>
          <div>
            <dt className="font-mono uppercase tracking-wider text-ink-faint">
              Batch &amp; keys
            </dt>
            <dd className="mt-1 font-mono text-base font-semibold tabular-nums text-ink">
              {entitlement.maxBatchSkus} SKUs/req · {entitlement.maxActiveKeys} keys
            </dd>
          </div>
        </dl>

        <p className="text-xs leading-5 text-ink-muted">
          <strong className="text-ink">Permitted use:</strong> {currentPlan.permittedUse}
        </p>

        {/* 3-tier comparison table sourced from DATA_API_PLANS */}
        <details className="border-t border-border-subtle pt-3">
          <summary className="cursor-pointer py-1 text-xs font-semibold text-ink">
            Compare Free, Pro (£15/mo), and Builder (£49/mo) data plans
          </summary>
          <div className="mt-3 overflow-x-auto border border-border-subtle">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border-subtle bg-surface-subtle font-mono text-[11px] uppercase tracking-wider text-ink-faint">
                  <th className="px-3 py-2">Plan</th>
                  <th className="px-3 py-2">Price (ex VAT)</th>
                  <th className="px-3 py-2">Limits</th>
                  <th className="px-3 py-2">History &amp; batch</th>
                  <th className="px-3 py-2">Daily CSV / NDJSON</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {DATA_API_PLAN_IDS.map((planId) => {
                  const plan = DATA_API_PLANS[planId];
                  const isCurrent = plan.id === entitlement.planId;
                  return (
                    <tr
                      key={plan.id}
                      className={isCurrent ? "bg-accent-wash/40" : "bg-surface"}
                    >
                      <td className="px-3 py-2.5 align-top">
                        <p className="font-semibold text-ink">
                          {plan.name}{" "}
                          {isCurrent && (
                            <span className="ml-1 font-mono text-[10px] uppercase text-accent">
                              (current)
                            </span>
                          )}
                        </p>
                        <p className="mt-0.5 text-ink-muted">{plan.audience}</p>
                      </td>
                      <td className="px-3 py-2.5 align-top font-mono whitespace-nowrap text-ink">
                        {plan.price.amountPence === 0 ? (
                          "£0"
                        ) : (
                          <>
                            {formatGbpPence(plan.price.amountPence)}/mo
                            {plan.annualPrice && (
                              <span className="block text-[11px] text-ink-faint">
                                {formatGbpPence(plan.annualPrice.amountPence)}/yr
                              </span>
                            )}
                          </>
                        )}
                      </td>
                      <td className="px-3 py-2.5 align-top font-mono text-ink-muted">
                        {plan.requestsPerMonthPerAccount.toLocaleString("en-GB")}/mo
                        <span className="block text-[11px] text-ink-faint">
                          {plan.requestsPerMinutePerKey}/min · {plan.maxActiveKeys} keys
                        </span>
                      </td>
                      <td className="px-3 py-2.5 align-top font-mono text-ink-muted">
                        {plan.historyDays === null ? "Full history" : `${plan.historyDays}d`}
                        <span className="block text-[11px] text-ink-faint">
                          {plan.maxBatchSkus} SKUs/batch
                        </span>
                      </td>
                      <td className="px-3 py-2.5 align-top text-ink-muted">
                        {plan.features.includes("daily-export")
                          ? "Included"
                          : plan.betaFeatures.includes("daily-export") && betaExportOpen
                            ? "Open in Free Beta"
                            : "Pro & Builder"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-[11px] leading-5 text-ink-faint">
            Derived plans sell Cambridge-computed market data (<code>ctcg.market-derived/v1</code>)
            only — never raw provider prices. Not CC0 and not licensed for AI training. See{" "}
            <Link href="/terms/data-api" className={link}>
              Data API Terms
            </Link>
            .
          </p>
        </details>
      </section>

      <MemberDataClient
        initialKeys={keys}
        renderedAtIso={new Date().toISOString()}
        planName={currentPlan.name}
        maxActiveKeys={entitlement.maxActiveKeys}
        requestsPerMinutePerKey={entitlement.requestsPerMinutePerKey}
        requestsPerMonthPerAccount={entitlement.requestsPerMonthPerAccount}
      />

      <section
        aria-labelledby="quickstart-snippets"
        className="space-y-4 border-t border-border-strong pt-6"
      >
        <div>
          <h2 id="quickstart-snippets" className="brand-editorial text-2xl text-ink">
            Connect with a scoped environment
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-ink-muted">
            Send your key only in an{" "}
            <code>Authorization: Bearer &lt;key&gt;</code> header through your secret
            manager or a scoped process environment. Never place a key in a URL, public
            spreadsheet, CLI argument, or shared repository.
          </p>
        </div>

        <MemberDataSnippets
          dataOperationPath={DATA_OPERATION_PATH}
          dataMcpPath={DATA_MCP_PATH}
          dataMcpVersion={DATA_MCP_VERSION}
          standardMcpVersion={DATA_MCP_STANDARD_VERSIONS[0]}
          derivedReadsPublished={derivedReadsPublished}
          pausedNotice={paused?.reason ?? null}
        />
      </section>

      {/* Derived market exports (separate from raw Cardmarket downloads) */}
      <section
        aria-labelledby="derived-market-downloads"
        className="space-y-4 border-t border-border-subtle pt-6"
      >
        <div>
          <h2 id="derived-market-downloads" className="brand-editorial text-2xl text-ink">
            Derived market snapshots (CSV &amp; NDJSON)
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-ink-muted">
            Download Cambridge-derived GBP reference prices, set/game indices, and JP/US/EU
            cross-market ratios (<code>ctcg.market-derived/v1</code>) directly from your signed-in
            session via <code className="break-all">/api/account/market/export</code>. Contains
            only derived benchmarks — never raw provider prices.
          </p>
        </div>

        {!derivedReadsPublished ? (
          <p className="text-sm text-ink-muted">
            Derived market API routes and snapshot downloads are staged and will open once{" "}
            <code>DATA_API_READS=on</code> is enabled.
          </p>
        ) : !canDerivedExport ? (
          <p className="text-sm text-ink-muted">
            Daily CSV and NDJSON derived exports are included with Pro and Builder plans.
          </p>
        ) : (
          <ul className="grid gap-px overflow-hidden border border-border-subtle bg-border-subtle sm:grid-cols-2">
            <li className="bg-surface p-4">
              <a
                href="/api/account/market/export?format=csv"
                className={`${link} font-medium text-sm`}
              >
                Download derived CSV snapshot →
              </a>
              <p className="mt-1.5 text-xs leading-5 text-ink-muted">
                Spreadsheet-safe daily snapshot (references, indices, and premiums). Pass{" "}
                <code>&amp;date=YYYY-MM-DD</code> for an earlier day in your plan window.
              </p>
            </li>
            <li className="bg-surface p-4">
              <a
                href="/api/account/market/export?format=ndjson"
                className={`${link} font-medium text-sm`}
              >
                Download derived NDJSON snapshot →
              </a>
              <p className="mt-1.5 text-xs leading-5 text-ink-muted">
                Line-delimited JSON with manifest, FX quotes, and pagination continuation in{" "}
                <code>X-Next-Cursor</code>.
              </p>
            </li>
          </ul>
        )}
      </section>

      <section
        aria-labelledby="session-downloads"
        className="space-y-4 border-t border-border-subtle pt-6"
      >
        <div>
          <h2 id="session-downloads" className="brand-editorial text-2xl text-ink">
            Browser downloads (no key needed)
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-ink-muted">
            Your signed-in browser session downloads permitted observations directly via{" "}
            <code className="break-all">/api/account/prices/export?format=csv</code> or{" "}
            <code>format=ndjson</code>. Each download returns one bounded page, not the whole
            archive. Only sources permitted for download appear; display-only sources such as
            Scryfall stay out, and blocked or uncollected sources are not unlocked by signing
            in.
          </p>
        </div>

        {paused ? (
          <p className="text-sm text-ink-muted">
            Direct CSV and NDJSON downloads are temporarily hidden while the pause notice above
            is active. You can still{" "}
            <Link href="/prices" prefetch={false} className={link}>
              browse prices on HTML pages
            </Link>
            .
          </p>
        ) : (
          <ul className="grid gap-px overflow-hidden border border-border-subtle bg-border-subtle sm:grid-cols-2">
            <li className="bg-surface p-4">
              <a href="/api/account/prices/export?format=csv" className={`${link} font-medium text-sm`}>
                Download CSV page →
              </a>
              <p className="mt-1.5 text-xs leading-5 text-ink-muted">
                Spreadsheet-ready page. Continuation cursor in <code>X-Next-Cursor</code>; counts in{" "}
                <code>X-Price-Complete</code>, <code>X-Price-Count</code>, and{" "}
                <code>X-Price-Total</code>.
              </p>
            </li>
            <li className="bg-surface p-4">
              <a href="/api/account/prices/export?format=ndjson" className={`${link} font-medium text-sm`}>
                Download NDJSON page →
              </a>
              <p className="mt-1.5 text-xs leading-5 text-ink-muted">
                Line-delimited JSON with manifest and footer. <code>pageComplete</code> means
                that page arrived, not the full archive.
              </p>
            </li>
          </ul>
        )}
      </section>

      <section
        aria-labelledby="feed-instructions"
        className="space-y-3 border-t border-border-subtle pt-6 text-sm text-ink-muted"
      >
        <h2 id="feed-instructions" className="brand-editorial text-xl text-ink">
          Filters &amp; provenance rules
        </h2>
        <p>
          Supported filters: <code>q</code> (up to 120 characters), <code>source</code>,{" "}
          <code>game</code>, <code>set</code>, <code>sku</code>, <code>metric</code>,{" "}
          <code>mode=current|history</code>, <code>limit</code> (up to 500), and{" "}
          <code>cursor</code>. JSON returns a page under <code>data</code>. Repeat with the
          same filters and <code>data.nextCursor</code> until <code>data.complete</code> is
          true.
        </p>
        <p>
          Each request returns one bounded page, not the whole archive. Snapshot timestamps
          are not source freshness; every observation carries its own source time, retrieval
          time, metric, native currency, attribution, and permission evidence. Data is not
          collectively licensed CC0.
        </p>
      </section>
    </div>
  );
}
