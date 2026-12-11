import type { Metadata } from "next";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { DATA_API_PLANS, DATA_API_PLAN_IDS, type DataApiPlanId } from "@/lib/data-api/plans";
import { dataApiActiveBillingEnvironment, dataApiSaleStatus } from "@/lib/data-api/posture";
import { DATA_API_PAST_DUE_GRACE_DAYS, readAccountEntitlement } from "@/lib/data-api/entitlements";
import {
  findDataApiCustomer,
  inspectDataApiBillingConfig,
  listOpenDataApiSubscriptions,
} from "@/lib/data-api/billing";
import { Audience, Callout, PageHeader, PageLayout, audienceMetadata } from "@/lib/ui";
import { MembershipPlansClient } from "./_client";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Membership & data plans — Cambridge TCG",
  description:
    "Free forever for card search, 0% P2P commission, and a 25,000 req/mo Data API & MCP floor. Paid Collector (£7/mo), Pro (£19/mo), and Business (£79/mo) plans — or annual with 2 months free — scale derived market data, weekly portfolio risk digests, Cross-Market Spread Radar, and commercial redisplay.",
  other: audienceMetadata("consumer", ["seller", "documentation", "builder"]),
};

export default async function MembershipPage({
  searchParams,
}: {
  searchParams?: Promise<{ billing?: string }>;
}) {
  const params = searchParams ? await searchParams : {};
  const session = await auth();
  const userId = session?.user?.id ?? null;
  const isAdmin = session?.user?.role === "admin";
  const saleStatus = dataApiSaleStatus();
  const billingEnv = dataApiActiveBillingEnvironment();
  const billingConfig = inspectDataApiBillingConfig();
  const annualCheckoutAvailable = billingConfig.ok && billingConfig.config.annualPrices !== null;

  let currentPlanId: DataApiPlanId = "free";
  let hasOpenSubscription = false;
  let hasBillingCustomer = false;
  let isPastDue = false;
  let subscriptionNotice: string | null = null;

  if (userId) {
    try {
      const [entitlementRes, customerId, openSubs] = await Promise.all([
        readAccountEntitlement(userId, undefined, billingEnv),
        findDataApiCustomer(userId, { environment: billingEnv }).catch(() => null),
        listOpenDataApiSubscriptions(userId, { environment: billingEnv }).catch(() => []),
      ]);
      currentPlanId = entitlementRes.entitlement.planId;
      hasBillingCustomer = customerId !== null;
      hasOpenSubscription = openSubs.length > 0;
      const latest = openSubs[0];
      if (latest) {
        const planName = DATA_API_PLANS[latest.planId].name;
        const endDate = latest.currentPeriodEnd ? latest.currentPeriodEnd.slice(0, 10) : null;
        isPastDue = latest.status === "past_due";
        if (isPastDue) {
          subscriptionNotice = `Payment failed on your ${planName} subscription — your ${planName} limits remain active during the ${DATA_API_PAST_DUE_GRACE_DAYS}-day grace period while Stripe retries. Update your card in the Stripe billing portal to avoid stepping down to Free.`;
        } else {
          subscriptionNotice = latest.cancelAtPeriodEnd && endDate
            ? `Your ${planName} subscription (${latest.status}) is scheduled to end on ${endDate} UTC.`
            : endDate
              ? `Active subscription: ${planName} (${latest.status}), current period through ${endDate} UTC.`
              : `Subscription on file: ${planName} (${latest.status}).`;
        }
      }
    } catch {
      // Fall back cleanly to free display if billing storage is not yet provisioned.
    }
  }

  const canCheckout = saleStatus === "live" || (saleStatus === "test-mode-operators-only" && isAdmin);
  const plans = DATA_API_PLAN_IDS.map((id) => DATA_API_PLANS[id]);

  return (
    <PageLayout width="standard">
      <Audience kind="consumer" contexts={["seller", "builder"]} />
      <div className="space-y-8" data-replaces-site-notice="">
        <PageHeader
          size="large"
          title="Membership & data plans"
          description="Free floor for collectors and indie builders; predictable fixed monthly or annual tiers (2 months free on annual) for full derived history, weekly portfolio mover & risk digests, Cross-Market Spread Radar, and commercial redisplay."
        />

        <div className="grid gap-4 md:grid-cols-2">
          <Callout tone="note" title="What stays free — and what never goes into a paid API">
            <p>
              P2P marketplace commission remains <strong>0%</strong> (new paid retail and marketplace
              commerce stays retired). Card search, browser calculators, condition guides, and{" "}
              <code>/mekiki</code> stay free. Paid plans sell{" "}
              <strong>Cambridge-derived market data</strong> (<code>ctcg.market-derived/v1</code>),
              Cambridge SKU crosswalk resolution, and active portfolio monitoring — never raw third-party
              CardRush, TCGplayer, or paused Cardmarket price feeds, and never AI-training rights on derived
              market series.
            </p>
          </Callout>

          <Callout tone="note" title="Honest live coverage today">
            <p>
              <strong>One Piece TCG (live today):</strong>{" "}
              JP (CardRush), US (TCGplayer), and EU (Cardmarket) derived set &amp; game indices,
              cross-market spreads, and SKU reference benchmarks are live on{" "}
              <Link href="/market/pulse" className="text-accent underline underline-offset-2">
                /market/pulse
              </Link>{" "}
              and the Data API.
            </p>
            <p className="mt-2">
              <strong>Pokémon TCG (expanding):</strong>{" "}
              US (TCGplayer) and EU (Cardmarket) set crosswalks are active; Japanese (CardRush)
              Pokémon collector ingestion &amp; crosswalk parity is still expanding, so full
              3-market Pokémon spread coverage is not yet claimed.
            </p>
          </Callout>
        </div>

        {params.billing === "cancelled" && (
          <Callout tone="warning" title="Checkout cancelled">
            <p>No charge was made. Your current plan is unchanged.</p>
          </Callout>
        )}

        {saleStatus === "closed" && (
          <Callout tone="note" title="Paid checkout is currently closed">
            <p>
              The Free tier is open to every signed-in account. Live Stripe checkout opens once billing
              configuration and migration <code>0153</code> are activated in production.
            </p>
          </Callout>
        )}

        {saleStatus === "test-mode-operators-only" && (
          <Callout tone="warning" title="Stripe test mode (operators only)">
            <p>
              {isAdmin
                ? "Checkout is running in Stripe test mode for operator verification. Test subscriptions do not grant live entitlements."
                : "Billing is currently in operator test mode. Live subscriptions will open to all accounts shortly."}
            </p>
          </Callout>
        )}

        <MembershipPlansClient
          plans={plans}
          currentPlanId={currentPlanId}
          hasOpenSubscription={hasOpenSubscription}
          hasBillingCustomer={hasBillingCustomer}
          signedIn={userId !== null}
          canCheckout={canCheckout}
          annualCheckoutAvailable={annualCheckoutAvailable}
          saleStatus={saleStatus}
          isPastDue={isPastDue}
          subscriptionNotice={subscriptionNotice}
        />

        <section className="grid gap-6 border-t border-border-subtle pt-6 text-sm text-ink-muted md:grid-cols-2">
          <div className="space-y-2">
            <h2 className="font-display text-lg font-semibold text-ink">Predictable fixed billing &amp; UK VAT</h2>
            <p>
              Every paid tier is a fixed monthly or annual GBP subscription (ex VAT; UK VAT calculated at
              Stripe Checkout, with business VAT ID collection supported) with hard request caps — no
              surprise overage invoices, no GMV cut, and no portfolio-value tax. Annual plans save two
              months compared to monthly billing. If a renewal payment fails, paid limits stay active for
              a {DATA_API_PAST_DUE_GRACE_DAYS}-day grace period while Stripe retries. Cancel or switch
              tiers any time in the Stripe billing portal; cancellation takes effect at the end of your
              paid billing period and never locks you out of exporting your own collection.
            </p>
          </div>
          <div className="space-y-2">
            <h2 className="font-display text-lg font-semibold text-ink">Terms, rights &amp; Shopify shops</h2>
            <p>
              Read the plain-language{" "}
              <Link href="/terms/data-api" className="text-accent underline underline-offset-2">
                Membership &amp; Data-API Terms
              </Link>{" "}
              and{" "}
              <Link href="/methodology/member-pricing" className="text-accent underline underline-offset-2">
                price source permissions
              </Link>
              . Running a Shopify TCG shop? RewardsPro loyalty &amp; cashback stays separately managed
              through Shopify Billing.
            </p>
          </div>
        </section>
      </div>
    </PageLayout>
  );
}
