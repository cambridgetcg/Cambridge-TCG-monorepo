import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { pausedPriceUse } from "@cambridge-tcg/data-ingest/member-prices";
import { auth } from "@/lib/auth";
import { getMemberSessionActor } from "@/lib/prices/member-access";
import { listMemberKeys } from "@/lib/datafeed/member-keys";
import { DATA_API_PLANS, DATA_API_PLAN_IDS } from "@/lib/data-api/plans";
import {
  dataApiActiveBillingEnvironment,
  dataApiAsksBusinessUse,
  dataApiReadsPublished,
  dataApiSaleStatus,
  dataApiSignUps,
} from "@/lib/data-api/posture";
import {
  DATA_API_PAST_DUE_GRACE_DAYS,
  readAccountEntitlement,
  readAccountMonthlyUsage,
  type AccountMonthlyUsage,
} from "@/lib/data-api/entitlements";
import {
  findDataApiCustomer,
  inspectDataApiBillingConfig,
  listOpenDataApiSubscriptions,
} from "@/lib/data-api/billing";
import { subscriptionToDescribe } from "@/lib/data-api/billing/events";
import { DATA_OPERATION_PATH } from "@/lib/datafeed/data-operation-contracts";
import {
  DATA_MCP_PATH,
  DATA_MCP_STANDARD_VERSIONS,
  DATA_MCP_VERSION,
} from "@/lib/agents/data-mcp-contract";
import { Callout, ErrorAlert, PageHeader, WhyLink } from "@/lib/ui";
import { AccountBillingPanel, type PastDueGraceInfo } from "./_billing";
import { MemberDataClient } from "./_client";
import { MemberDataSnippets } from "./_snippets";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Member data & plan",
  robots: { index: false, follow: false },
};

const link = "text-accent underline underline-offset-4 hover:text-accent-strong";

export default async function MemberDataPage({
  searchParams,
}: {
  searchParams?: Promise<{ billing?: string; session_id?: string }>;
} = {}) {
  const params = searchParams ? await searchParams : {};
  const actor = await getMemberSessionActor();
  if (!actor) redirect("/login?return=%2Faccount%2Fdata");
  let keys;
  try {
    keys = await listMemberKeys(actor.userId);
  } catch {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Member data & plan"
          description="Manage your read-only API keys, membership tier, and derived market data access."
        />
        <ErrorAlert description="Member key management is unavailable. No keys have been changed. Please try again later." />
      </div>
    );
  }

  const billingEnv = dataApiActiveBillingEnvironment();
  const saleStatus = dataApiSaleStatus();
  const derivedReadsPublished = dataApiReadsPublished();
  const billingConfig = inspectDataApiBillingConfig();
  const annualCheckoutAvailable = billingConfig.ok && billingConfig.config.annualPrices !== null;
  const isAdmin = saleStatus === "test-mode-operators-only"
    ? (await auth().catch(() => null))?.user?.role === "admin"
    : false;
  const canCheckout = saleStatus === "live" || (saleStatus === "test-mode-operators-only" && isAdmin);

  let plan = DATA_API_PLANS.free;
  let planUnread = false;
  let hasBillingCustomer = false;
  let hasOpenSubscription = false;
  let statusNote: string | null = null;
  let pastDueGrace: PastDueGraceInfo | null = null;
  let monthlyUsage: AccountMonthlyUsage = {
    status: "unavailable",
    monthStart: `${new Date().toISOString().slice(0, 7)}-01`,
    used: 0,
  };

  try {
    const [entitlementRes, usageRes, customerId, openSubs] = await Promise.all([
      readAccountEntitlement(actor.userId, undefined, billingEnv),
      readAccountMonthlyUsage(actor.userId).catch(() => monthlyUsage),
      findDataApiCustomer(actor.userId, { environment: billingEnv }).catch(() => null),
      listOpenDataApiSubscriptions(actor.userId, { environment: billingEnv }).catch(() => []),
    ]);
    plan = DATA_API_PLANS[entitlementRes.entitlement.planId];
    monthlyUsage = usageRes;
    hasBillingCustomer = customerId !== null;
    hasOpenSubscription = openSubs.length > 0;
    const latest = subscriptionToDescribe(openSubs, plan.id);
    if (latest) {
      const endDate = latest.currentPeriodEnd ? latest.currentPeriodEnd.slice(0, 10) : null;
      if (latest.status === "past_due") {
        const endMs = latest.currentPeriodEnd ? Date.parse(latest.currentPeriodEnd) : Number.NaN;
        const graceEndsDate = Number.isFinite(endMs)
          ? new Date(endMs + DATA_API_PAST_DUE_GRACE_DAYS * 86_400_000).toISOString().slice(0, 16).replace("T", " ")
          : null;
        pastDueGrace = {
          planName: DATA_API_PLANS[latest.planId].name,
          graceDays: DATA_API_PAST_DUE_GRACE_DAYS,
          graceEndsDate,
          graceOver: plan.id === "free",
        };
      }
      statusNote = !endDate || !["active", "trialing", "past_due"].includes(latest.status)
        ? `Subscription status: ${latest.status}.`
        : latest.status === "past_due"
          ? `Subscription (${latest.status}), payment late since ${endDate} UTC.${latest.cancelAtPeriodEnd ? " It is set to end and will not renew." : ""}`
          : latest.cancelAtPeriodEnd
            ? `Subscription (${latest.status}) ends on ${endDate} UTC.`
            : `Subscription (${latest.status}), renews ${endDate} UTC.`;
    }
  } catch {
    // Keep the Free fallback, but don't tell a member what their plan leaves out.
    planUnread = true;
  }

  const paidPlans = DATA_API_PLAN_IDS
    .filter((id): id is Exclude<typeof id, "free"> => id !== "free")
    .map((id) => DATA_API_PLANS[id]);
  const checkoutSessionId = typeof params.session_id === "string" && params.session_id.trim()
    ? params.session_id.trim()
    : null;
  const paused = pausedPriceUse("member-download") ?? pausedPriceUse("member-api");

  return (
    <div className="space-y-8">
      <PageHeader
        title="Member data & plan"
        description="Manage your read-only API keys, membership tier, and derived market data access."
      />

      <AccountBillingPanel
        planId={plan.id}
        planName={plan.name}
        planSummary={plan.summary}
        limits={{
          rpm: plan.requestsPerMinutePerKey,
          monthly: plan.requestsPerMonthPerAccount,
          historyDays: plan.historyDays,
          maxKeys: plan.maxActiveKeys,
          maxBatch: plan.maxBatchResolveSize,
        }}
        hasBillingCustomer={hasBillingCustomer}
        hasOpenSubscription={hasOpenSubscription}
        canCheckout={canCheckout}
        annualCheckoutAvailable={annualCheckoutAvailable}
        saleStatus={saleStatus}
        paidPlans={paidPlans}
        pausedPlanIds={paidPlans.filter((p) => dataApiSignUps(p.id) === "paused").map((p) => p.id)}
        businessUsePlanIds={paidPlans.filter((p) => dataApiAsksBusinessUse(p.id)).map((p) => p.id)}
        statusNote={statusNote}
        pastDueGrace={pastDueGrace}
        monthlyUsage={monthlyUsage}
        billingComplete={params.billing === "complete"}
        checkoutSessionId={checkoutSessionId}
        hasRiskDigest={plan.features.includes("portfolio-risk-digest")}
        derivedReadsPublished={derivedReadsPublished}
      />

      {paused && (
        <Callout tone="warning" title="Member price API and downloads are paused">
          <p role="note">
            {paused.reason} Until then raw member price downloads, the feed, and data-operation price reads
            answer 503 with this reason. Derived market endpoints (<code>/api/v1/market/*</code>) and batch
            SKU resolution (<code>/api/v1/identity/resolve/batch</code>) are separate and use your same key
            below. Your keys are unchanged and can still be created and revoked here.
          </p>
        </Callout>
      )}

      <Callout tone="note" title="One member key · three supported surfaces">
        <p>
          A <code>price-read</code> key authenticates{" "}
          <code>{DATA_OPERATION_PATH}</code> (<code>observations.read</code> &amp;{" "}
          <code>observations.explain</code>), Data MCP <code>{DATA_MCP_PATH}</code>{" "}
          (protocol <code>{DATA_MCP_VERSION}</code>), derived market endpoints (
          <code>/api/v1/market/*</code> &amp; <code>POST /api/v1/identity/resolve/batch</code>), and
          the paginated <code>/api/v1/member-prices</code> feed.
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
        <Link href="/membership" className={link}>
          Membership plans →
        </Link>
        <Link href="/terms/data-api" className={link}>
          Data-API terms →
        </Link>
        <Link href="/agents" className={link}>
          Build with Cambridge →
        </Link>
        <Link href="/market/pulse" prefetch={false} className={link}>
          Market Pulse →
        </Link>
        <Link href="/prices" prefetch={false} className={link}>
          Browse prices →
        </Link>
      </div>

      <MemberDataClient
        initialKeys={keys}
        renderedAtIso={new Date().toISOString()}
        maxKeys={plan.maxActiveKeys}
        requestsPerMinute={plan.requestsPerMinutePerKey}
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

      <section
        aria-labelledby="derived-market-downloads"
        className="space-y-4 border-t border-border-subtle pt-6"
      >
        <div>
          <h2 id="derived-market-downloads" className="brand-editorial text-2xl text-ink">
            Derived market snapshots (CSV &amp; NDJSON)
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-ink-muted">
            Download Cambridge-derived set/game indices (<code>ctcg.market-derived/v1</code>)
            directly from your signed-in session via{" "}
            <code className="break-all">/api/account/market/export</code>. Days up to about 3 January
            2027 can also hold GBP reference prices and cross-market ratios. Contains only derived
            benchmarks — never raw provider prices.
          </p>
        </div>

        {!derivedReadsPublished ? (
          <p className="text-sm text-ink-muted">
            Derived market downloads open automatically once <code>DATA_API_READS=on</code> is
            enabled in production. Meanwhile, see{" "}
            <Link href="/membership" className={link}>
              /membership
            </Link>{" "}
            and{" "}
            <Link href="/terms/data-api" className={link}>
              /terms/data-api
            </Link>
            .
          </p>
        ) : !planUnread && !plan.features.includes("daily-export") ? (
          <p className="text-sm text-ink-muted">
            These downloads are included on{" "}
            <Link href="/membership" className={link}>
              Collector and above
            </Link>
            .
          </p>
        ) : (
          <ul className="grid gap-px overflow-hidden border border-border-subtle bg-border-subtle sm:grid-cols-2">
            <li className="bg-surface p-4">
              <a
                href="/api/account/market/export?format=csv"
                className={`${link} text-sm font-medium`}
              >
                Download derived CSV snapshot →
              </a>
              <p className="mt-1.5 text-xs leading-5 text-ink-muted">
                Formula-safe CSV with provenance, method version, and rights columns for today&apos;s
                latest derived batch. Pass <code>&amp;date=YYYY-MM-DD</code> for prior days in your
                plan window.
              </p>
            </li>
            <li className="bg-surface p-4">
              <a
                href="/api/account/market/export?format=ndjson"
                className={`${link} text-sm font-medium`}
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
                <code>X-Price-Total</code> (absent when a history read was not counted).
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
          Derived endpoints, filters &amp; provenance rules
        </h2>
        <p>
          Derived market endpoints: <code>/api/v1/market/reference</code>,{" "}
          <code>/api/v1/market/reference/history</code>, <code>/api/v1/market/indices</code>,{" "}
          <code>/api/v1/market/premiums</code>, <code>/api/v1/market/export</code>,{" "}
          <code>POST /api/v1/identity/resolve/batch</code>, and <code>/api/v1/account/usage</code>.
        </p>
        <p>
          Supported member-price filters: <code>q</code> (up to 120 characters), <code>source</code>,{" "}
          <code>game</code>, <code>set</code>, <code>sku</code>, <code>metric</code>,{" "}
          <code>mode=current|history</code>, <code>limit</code> (up to 500), and{" "}
          <code>cursor</code>. JSON returns a page under <code>data</code>. Repeat with the
          same filters and <code>data.nextCursor</code> until <code>data.complete</code> is
          true.
        </p>
        <p>
          Each request returns one bounded page, not the whole archive. Snapshot timestamps
          are not source freshness; every observation carries its own source time, retrieval
          time, metric, native currency, attribution, and permission evidence. Derived market
          data is not CC0 and is not licensed for AI training; see{" "}
          <Link href="/terms/data-api" className={link}>
            Membership &amp; Data-API Terms
          </Link>
          .
        </p>
      </section>
    </div>
  );
}
