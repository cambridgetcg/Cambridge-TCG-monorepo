import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getMemberSessionActor } from "@/lib/prices/member-access";
import { listMemberKeys } from "@/lib/datafeed/member-keys";
import { DATA_API_PLANS } from "@/lib/data-api/plans";
import { dataApiActiveBillingEnvironment } from "@/lib/data-api/posture";
import { readAccountEntitlement } from "@/lib/data-api/entitlements";
import { findDataApiCustomer, listOpenDataApiSubscriptions } from "@/lib/data-api/billing";
import { pausedPriceUse } from "@cambridge-tcg/data-ingest/member-prices";
import { Callout, PageHeader, WhyLink, ErrorAlert } from "@/lib/ui";
import { MemberDataClient } from "./_client";
import { AccountBillingPanel } from "./_billing";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Member data & plan", robots: { index: false, follow: false } };

export default async function MemberDataPage({
  searchParams,
}: {
  searchParams?: Promise<{ billing?: string }>;
}) {
  const params = searchParams ? await searchParams : {};
  const actor = await getMemberSessionActor();
  if (!actor) redirect("/login?return=%2Faccount%2Fdata");

  let keys;
  try { keys = await listMemberKeys(actor.userId); }
  catch { return <ErrorAlert description="Member key management is unavailable. No keys have been changed. Please try again later." />; }

  const billingEnv = dataApiActiveBillingEnvironment();
  let plan = DATA_API_PLANS.free;
  let hasBillingCustomer = false;
  let statusNote: string | null = null;

  try {
    const [entitlementRes, customerId, openSubs] = await Promise.all([
      readAccountEntitlement(actor.userId, undefined, billingEnv),
      findDataApiCustomer(actor.userId, { environment: billingEnv }).catch(() => null),
      listOpenDataApiSubscriptions(actor.userId, { environment: billingEnv }).catch(() => []),
    ]);
    plan = DATA_API_PLANS[entitlementRes.entitlement.planId];
    hasBillingCustomer = customerId !== null;
    const latest = openSubs[0];
    if (latest) {
      const endDate = latest.currentPeriodEnd ? latest.currentPeriodEnd.slice(0, 10) : null;
      statusNote = latest.cancelAtPeriodEnd && endDate
        ? `Subscription (${latest.status}) ends on ${endDate} UTC.`
        : endDate
          ? `Subscription (${latest.status}), renews ${endDate} UTC.`
          : `Subscription status: ${latest.status}.`;
    }
  } catch {
    // Keep free fallback when billing tables are not provisioned.
  }

  const paused = pausedPriceUse("member-download") ?? pausedPriceUse("member-api");

  return (
    <div className="space-y-6">
      <PageHeader
        title="Member data & plan"
        description="Manage your read-only API keys, membership tier, and derived market data access."
      />
      <WhyLink href="/methodology/member-pricing" />

      {params.billing === "complete" && (
        <Callout tone="note" title="Checkout complete">
          <p>
            Stripe has received your subscription. Entitlements update as soon as the Stripe webhook
            confirms payment (usually within seconds); refresh this page if your new plan does not appear
            immediately.
          </p>
        </Callout>
      )}

      <AccountBillingPanel
        planName={plan.name}
        planSummary={plan.summary}
        limits={{
          rpm: plan.requestsPerMinutePerKey,
          monthly: plan.requestsPerMonthPerAccount,
          historyDays: plan.historyDays,
          maxKeys: plan.maxActiveKeys,
          maxBatch: plan.maxBatchResolveSize,
          maxAlerts: plan.maxActiveAlerts,
        }}
        hasBillingCustomer={hasBillingCustomer}
        statusNote={statusNote}
      />

      {paused && (
        <p role="note" className="max-w-3xl text-sm text-ink">
          {paused.reason} Until then raw member price downloads answer 503 with this reason. Derived
          market endpoints (<code>/api/v1/market/*</code>) and batch SKU resolution
          (<code>/api/v1/identity/resolve/batch</code>) are separate and use your same key below.
        </p>
      )}

      <MemberDataClient initialKeys={keys} maxKeys={plan.maxActiveKeys} requestsPerMinute={plan.requestsPerMinutePerKey} />

      <section className="space-y-3 text-sm text-ink-muted" aria-labelledby="feed-instructions">
        <h2 id="feed-instructions" className="font-display text-xl text-ink">Using your API key</h2>
        <p>
          Send your key only as <code>Authorization: Bearer &lt;key&gt;</code>. Never put it in a URL, a
          public spreadsheet, or a shared repository. Agent and wholesale keys do not work here.
        </p>
        <p>
          Derived market endpoints: <code>/api/v1/market/reference</code>,{" "}
          <code>/api/v1/market/reference/history</code>, <code>/api/v1/market/indices</code>,{" "}
          <code>/api/v1/market/premiums</code>, <code>/api/v1/market/export</code>,{" "}
          <code>POST /api/v1/identity/resolve/batch</code>, and <code>/api/v1/account/usage</code>.
        </p>
        <p>
          Metering keeps minute and monthly aggregate counts only — never a history of what you read.
          Derived market data is not CC0 and is not licensed for AI training; see{" "}
          <Link href="/terms/data-api" className="text-accent underline">
            Membership &amp; Data-API Terms
          </Link>
          .
        </p>
        <p className="flex flex-wrap gap-4">
          {!paused && <a href="/api/account/prices/export?format=csv" className="text-accent underline">Download CSV page</a>}
          {!paused && <a href="/api/account/prices/export?format=ndjson" className="text-accent underline">Download NDJSON page</a>}
          <Link href="/prices" prefetch={false} className="text-accent underline">Browse prices</Link>
          <Link href="/membership" className="text-accent underline">Membership plans</Link>
        </p>
      </section>
    </div>
  );
}
