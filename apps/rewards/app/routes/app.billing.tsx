import { useEffect, useState } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { data, useFetcher, useLoaderData } from "react-router";

import { formatDay, formatMoney } from "~/admin/format";
import { privatePageHeaders } from "~/admin/headers";
import { requireMerchant } from "~/admin/require-merchant.server";
import type { BadgeTone } from "~/admin/words";
import {
  type BillingInterval,
  DEFAULT_USAGE_CAP_USD,
  type PlanBillingStatus,
  type PlanDefinition,
  type PlanKey,
  formatFeeBps,
} from "~/lib/billing";
import { getBillingPageData, getMerchantPlanSummary, syncMerchantSubscription } from "~/lib/billing.server";
import { createMerchantSubscription, fetchActiveMerchantSubscription, updateMerchantUsageCap } from "~/shopify/billing.server";

/**
 * Plan and billing (Sprint 1): Shopify Billing subscription management for
 * Free ($0/mo + 6% VIP Pass fee), Growth ($29/mo or $290/yr + 3% VIP Pass fee),
 * and Pro ($79/mo or $790/yr + 1.5% VIP Pass fee).
 *
 * Reached from Settings -> Plan and billing so the 5-item admin menu stays
 * uncluttered. Plan approvals and usage-cap updates open Shopify's confirmation
 * screen at top level via App Bridge (`open(url, "_top")`), and returning to
 * `/app/billing?sync=1` syncs immediately from Shopify before reading state.
 */

const MIN_USAGE_CAP_USD = 50;
const MAX_USAGE_CAP_USD = 100_000;

const PLAN_STATUS_LABEL: Record<PlanBillingStatus, string> = {
  active: "Active",
  pending: "Pending approval",
  frozen: "Frozen",
  cancelled: "Cancelled",
};

const PLAN_STATUS_TONE: Record<PlanBillingStatus, BadgeTone> = {
  active: "success",
  pending: "info",
  frozen: "warning",
  cancelled: "neutral",
};

/**
 * Current-state Sprint 1 plan copy (Shopify App Store Req 1.1.4 truth posture):
 * purchasable plan cards describe only capabilities live today. Sprint 2/3
 * modules (missions, bonus campaigns, tag sync, prize draws) are added when shipped.
 */
const SPRINT1_PLAN_COPY: Record<PlanKey, { tagline: string; features: readonly string[] }> = {
  free: {
    tagline: "Unlimited orders, automatic Shopify Store Credit cashback, unlimited VIP tiers, and Markets multi-currency.",
    features: [
      "Unlimited orders & automatic store-credit cashback",
      "Unlimited spend-based VIP tiers",
      "Shopify Markets multi-currency support",
      "Sellable Paid VIP Pass products ($0 upfront, 6% fee on net sales)",
    ],
  },
  growth: {
    tagline: "Cut your Paid VIP Pass fee in half from 6% to 3% of net pass sales.",
    features: [
      "Everything in Free",
      "3% Paid VIP Pass fee (half the Free rate)",
      "Breaks even around $967/mo in VIP Pass sales",
    ],
  },
  pro: {
    tagline: "Lowest 1.5% Paid VIP Pass fee for high-volume Paid VIP Pass stores.",
    features: [
      "Everything in Growth",
      "1.5% Paid VIP Pass fee (lowest rate)",
      "Breaks even around $3,334/mo in VIP Pass sales vs Growth",
    ],
  },
};

const isPlanKey = (v: unknown): v is PlanKey => v === "free" || v === "growth" || v === "pro";
const isInterval = (v: unknown): v is BillingInterval => v === "monthly" || v === "annual";
const safeConfirmationUrl = (url: string): boolean => /^https:\/\/[^\s]+$/i.test(url);

/**
 * Embedded Shopify apps must return merchants to Shopify Admin's embedded app
 * URL after top-level Billing approval so Shopify supplies `shop`, `host`, and
 * an App Bridge session token instead of landing unauthenticated on `/auth/login`.
 */
export function billingReturnUrl(shop: string, request: Request): string {
  const apiKey = process.env.SHOPIFY_API_KEY?.trim();
  const trimmedShop = shop.trim();
  const cleanShop = trimmedShop.replace(/\.myshopify\.com$/i, "");
  if (apiKey && /\.myshopify\.com$/i.test(trimmedShop) && /^[a-z0-9][a-z0-9-]*$/i.test(cleanShop)) {
    return `https://admin.shopify.com/store/${encodeURIComponent(cleanShop)}/apps/${encodeURIComponent(apiKey)}/app/billing?sync=1`;
  }
  const configured = process.env.SHOPIFY_APP_URL?.trim().replace(/\/+$/, "");
  const origin = configured || new URL(request.url).origin;
  return `${origin}/app/billing?sync=1&shop=${encodeURIComponent(trimmedShop)}`;
}

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin, conn } = await requireMerchant(request);
  const url = new URL(request.url);
  const shouldSync = url.searchParams.has("charge_id") || url.searchParams.get("sync") === "1";

  let synced = false;
  let syncWarning: string | null = null;
  if (shouldSync) {
    try {
      const active = await fetchActiveMerchantSubscription(admin);
      if (active) {
        await syncMerchantSubscription(conn.merchantId, active);
        synced = true;
      }
    } catch (error) {
      if (error instanceof Response) throw error;
      console.error(`[billing] Could not sync active subscription for ${conn.shop}:`, error);
      syncWarning = "We couldn't refresh your plan from Shopify just now. Reload in a moment.";
    }
  }

  const billing = await getBillingPageData(conn.merchantId);
  return {
    ...billing,
    timezone: conn.timezone,
    synced,
    syncWarning,
  };
};

type ActionResult =
  | { ok: true; confirmationUrl?: string; synced?: boolean }
  | { ok: false; error: string };

export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin, conn } = await requireMerchant(request);
  const form = await request.formData();
  const intent = form.get("intent");

  if (intent === "select_plan") {
    const planKey = form.get("planKey");
    const rawInterval = form.get("interval") ?? "monthly";
    if (!isPlanKey(planKey) || !isInterval(rawInterval)) {
      return data({ ok: false, error: "Choose a valid plan and billing interval." } satisfies ActionResult, { status: 400 });
    }
    const rawCap = form.get("usageCapUsd");
    const parsedCap = rawCap ? Number(rawCap) : DEFAULT_USAGE_CAP_USD;
    const usageCapUsd =
      Number.isFinite(parsedCap) && parsedCap >= MIN_USAGE_CAP_USD && parsedCap <= MAX_USAGE_CAP_USD
        ? parsedCap
        : DEFAULT_USAGE_CAP_USD;
    try {
      const created = await createMerchantSubscription(admin, {
        planKey,
        interval: rawInterval,
        returnUrl: billingReturnUrl(conn.shop, request),
        usageCapUsd,
      });
      return { ok: true, confirmationUrl: created.confirmationUrl } satisfies ActionResult;
    } catch (error) {
      if (error instanceof Response) throw error;
      console.error(`[billing] appSubscriptionCreate failed for ${conn.shop}:`, error);
      return data({ ok: false, error: "Shopify couldn't start this plan change. Try again." } satisfies ActionResult, { status: 502 });
    }
  }

  if (intent === "update_usage_cap") {
    const cappedAmountUsd = Number(form.get("cappedAmountUsd"));
    if (!Number.isFinite(cappedAmountUsd) || cappedAmountUsd < MIN_USAGE_CAP_USD || cappedAmountUsd > MAX_USAGE_CAP_USD) {
      return data(
        { ok: false, error: `Enter a monthly cap between $${MIN_USAGE_CAP_USD} and $${MAX_USAGE_CAP_USD.toLocaleString("en-US")}.` } satisfies ActionResult,
        { status: 400 },
      );
    }
    const summary = await getMerchantPlanSummary(conn.merchantId);
    if (!summary.shopifyUsageLineItemId) {
      return data(
        { ok: false, error: "Approve a plan with Paid VIP Pass billing before changing the monthly cap." } satisfies ActionResult,
        { status: 400 },
      );
    }
    try {
      const updated = await updateMerchantUsageCap(admin, {
        usageLineItemId: summary.shopifyUsageLineItemId,
        cappedAmountUsd,
      });
      return { ok: true, confirmationUrl: updated.confirmationUrl } satisfies ActionResult;
    } catch (error) {
      if (error instanceof Response) throw error;
      console.error(`[billing] updateMerchantUsageCap failed for ${conn.shop}:`, error);
      return data({ ok: false, error: "Shopify couldn't update your monthly cap. Try again." } satisfies ActionResult, { status: 502 });
    }
  }

  if (intent === "sync_plan") {
    try {
      const active = await fetchActiveMerchantSubscription(admin);
      if (active) {
        await syncMerchantSubscription(conn.merchantId, active);
      }
      return { ok: true, synced: active !== null } satisfies ActionResult;
    } catch (error) {
      if (error instanceof Response) throw error;
      console.error(`[billing] sync_plan failed for ${conn.shop}:`, error);
      return data({ ok: false, error: "Shopify didn't return your subscription details. Try again." } satisfies ActionResult, { status: 502 });
    }
  }

  return data({ ok: false, error: "Unknown billing action." } satisfies ActionResult, { status: 400 });
};

function planPriceLabel(plan: PlanDefinition, interval: BillingInterval): string {
  if (plan.key === "free") return "$0 / month";
  if (interval === "annual") return `$${plan.annualPriceUsd} / year ($${(plan.annualPriceUsd / 12).toFixed(2)}/mo)`;
  return `$${plan.monthlyPriceUsd} / month`;
}

export default function Billing() {
  const d = useLoaderData<typeof loader>();
  const planFetcher = useFetcher<typeof action>();
  const capFetcher = useFetcher<typeof action>();
  const syncFetcher = useFetcher<typeof action>();

  const [interval, setInterval] = useState<BillingInterval>(d.plan.billingInterval ?? "monthly");
  const [capInput, setCapInput] = useState<string>(d.plan.usageCappedAmount ?? String(DEFAULT_USAGE_CAP_USD));

  useEffect(() => {
    setCapInput(d.plan.usageCappedAmount ?? String(DEFAULT_USAGE_CAP_USD));
  }, [d.plan.usageCappedAmount]);

  // Redirect at top level via App Bridge when Shopify returns a Billing confirmation URL.
  const pendingUrl =
    (planFetcher.state === "idle" && planFetcher.data?.ok && planFetcher.data.confirmationUrl) ||
    (capFetcher.state === "idle" && capFetcher.data?.ok && capFetcher.data.confirmationUrl) ||
    null;

  useEffect(() => {
    if (pendingUrl && safeConfirmationUrl(pendingUrl)) {
      window.open(pendingUrl, "_top");
    }
  }, [pendingUrl]);

  const actionError =
    (planFetcher.data && !planFetcher.data.ok ? planFetcher.data.error : null) ??
    (capFetcher.data && !capFetcher.data.ok ? capFetcher.data.error : null) ??
    (syncFetcher.data && !syncFetcher.data.ok ? syncFetcher.data.error : null);

  const planBusy = planFetcher.state !== "idle";
  const capBusy = capFetcher.state !== "idle";
  const syncBusy = syncFetcher.state !== "idle";
  const selectedKey = planFetcher.formData?.get("planKey");

  const startPlanChange = (planKey: PlanKey, chosenInterval: BillingInterval = interval) => {
    if (planBusy) return;
    planFetcher.submit({ intent: "select_plan", planKey, interval: chosenInterval }, { method: "post" });
  };

  const money = (amount: string) => formatMoney(amount, d.usageThisCycle.currency);
  const capMoney = (amount: string) => formatMoney(amount, d.plan.usageCurrency ?? "USD");
  const hasBanners = Boolean(d.synced || d.syncWarning || actionError || d.upgradeSavings);

  return (
    <s-page heading="Plan and billing" inlineSize="base">
      <s-link slot="breadcrumb-actions" href="/app/settings">
        Settings
      </s-link>

      {hasBanners ? (
        <s-stack slot="supplemental-start" gap="base">
          {d.synced ? <s-banner tone="success">Your plan is synced with Shopify.</s-banner> : null}
          {d.syncWarning ? <s-banner tone="warning">{d.syncWarning}</s-banner> : null}
          {actionError ? <s-banner tone="critical">{actionError}</s-banner> : null}
          {d.upgradeSavings ? (
            <s-banner tone="info" heading={`Save with ${d.upgradeSavings.recommendedPlanName}`}>
              {`Switching to ${d.upgradeSavings.recommendedPlanName} ($${d.upgradeSavings.monthlyPlanPriceUsd}/mo) lowers your Paid VIP Pass fee from ${formatFeeBps(d.upgradeSavings.currentFeeBps)} to ${formatFeeBps(d.upgradeSavings.recommendedFeeBps)}, saving an estimated ${money(d.upgradeSavings.estimatedNetMonthlySavings)}/mo net on your current pass volume.`}
              <s-button
                slot="secondary-actions"
                loading={planBusy && selectedKey === d.upgradeSavings.recommendedPlan}
                disabled={planBusy}
                onClick={() => startPlanChange(d.upgradeSavings!.recommendedPlan, interval)}
              >
                {`Switch to ${d.upgradeSavings.recommendedPlanName}`}
              </s-button>
            </s-banner>
          ) : null}
        </s-stack>
      ) : null}

      <s-section heading="Current plan">
        <s-stack gap="base">
          <s-stack direction="inline" gap="small-200" alignItems="center">
            <s-heading>{d.plan.planName}</s-heading>
            <s-badge tone={PLAN_STATUS_TONE[d.plan.status]}>{PLAN_STATUS_LABEL[d.plan.status]}</s-badge>
            {d.plan.billingInterval ? (
              <s-text color="subdued">{d.plan.billingInterval === "annual" ? "Billed annually" : "Billed every 30 days"}</s-text>
            ) : (
              <s-text color="subdued">$0 / month</s-text>
            )}
          </s-stack>

          <s-text>
            {`Paid VIP Pass fee: ${d.plan.membershipFeePercentLabel} of net pass sales ($0 upfront).`}
            {d.plan.currentPeriodEndsAt ? ` Current billing cycle ends ${formatDay(d.plan.currentPeriodEndsAt, d.timezone)}.` : ""}
          </s-text>

          <s-grid gap="base" gridTemplateColumns="repeat(auto-fit, minmax(150px, 1fr))">
            <s-box border="base" borderRadius="base" padding="base">
              <s-stack gap="small-300">
                <s-text color="subdued">VIP Pass sales (30 days)</s-text>
                <s-heading>{String(d.usageThisCycle.passSalesCount)}</s-heading>
              </s-stack>
            </s-box>
            <s-box border="base" borderRadius="base" padding="base">
              <s-stack gap="small-300">
                <s-text color="subdued">Gross pass sales (30 days)</s-text>
                <s-heading>{money(d.usageThisCycle.grossAmount)}</s-heading>
              </s-stack>
            </s-box>
            <s-box border="base" borderRadius="base" padding="base">
              <s-stack gap="small-300">
                <s-text color="subdued">RewardsPro usage fee (30 days)</s-text>
                <s-heading>{money(d.usageThisCycle.feeAmount)}</s-heading>
              </s-stack>
            </s-box>
            <s-box border="base" borderRadius="base" padding="base">
              <s-stack gap="small-300">
                <s-text color="subdued">Monthly usage cap</s-text>
                <s-heading>{d.usageThisCycle.cappedAmount ? capMoney(d.usageThisCycle.cappedAmount) : "Not approved yet"}</s-heading>
              </s-stack>
            </s-box>
          </s-grid>

          <s-stack direction="inline" gap="small-200" alignItems="center">
            <s-link href="/app/memberships">Manage Paid VIP Passes</s-link>
            <s-button
              variant="tertiary"
              loading={syncBusy}
              disabled={syncBusy}
              onClick={() => syncFetcher.submit({ intent: "sync_plan" }, { method: "post" })}
            >
              Refresh from Shopify
            </s-button>
          </s-stack>
        </s-stack>
      </s-section>

      <s-section heading="Plans">
        <s-stack gap="base">
          <s-choice-list
            label="Billing interval"
            name="billingInterval"
            onChange={(event) => {
              const [chosen] = event.currentTarget.values;
              if (isInterval(chosen)) setInterval(chosen);
            }}
          >
            <s-choice value="monthly" selected={interval === "monthly"}>
              Monthly
            </s-choice>
            <s-choice value="annual" selected={interval === "annual"}>
              Annual (2 months free)
            </s-choice>
          </s-choice-list>

          <s-grid gap="base" gridTemplateColumns="repeat(auto-fit, minmax(220px, 1fr))">
            {d.catalog.map((plan) => {
              const isCurrentPlan =
                d.plan.planKey === plan.key &&
                (plan.key === "free" ? Boolean(d.plan.shopifyUsageLineItemId) : d.plan.billingInterval === interval);

              const buttonLabel =
                plan.key === "free"
                  ? isCurrentPlan
                    ? "Current plan"
                    : d.plan.planKey === "free"
                      ? "Approve 6% VIP Pass billing"
                      : "Switch to Free"
                  : isCurrentPlan
                    ? "Current plan"
                    : `Choose ${plan.name}`;

              return (
                <s-box key={plan.key} border="base" borderRadius="base" padding="base">
                  <s-stack gap="small-200">
                    <s-stack direction="inline" gap="small-200" alignItems="center">
                      <s-heading>{plan.name}</s-heading>
                      {d.plan.planKey === plan.key ? <s-badge tone="success">Current</s-badge> : null}
                    </s-stack>
                    <s-text>
                      <strong>{planPriceLabel(plan, interval)}</strong>
                    </s-text>
                    <s-text color="subdued">{`Paid VIP Pass fee: ${plan.membershipFeePercentLabel} of net sales ($0 upfront)`}</s-text>
                    <s-paragraph color="subdued">{SPRINT1_PLAN_COPY[plan.key].tagline}</s-paragraph>
                    <s-unordered-list>
                      {SPRINT1_PLAN_COPY[plan.key].features.map((feature) => (
                        <s-list-item key={feature}>{feature}</s-list-item>
                      ))}
                    </s-unordered-list>
                    <s-button
                      variant={plan.key === "growth" && !isCurrentPlan ? "primary" : "secondary"}
                      disabled={isCurrentPlan || planBusy}
                      loading={planBusy && selectedKey === plan.key}
                      onClick={() => startPlanChange(plan.key, interval)}
                    >
                      {buttonLabel}
                    </s-button>
                  </s-stack>
                </s-box>
              );
            })}
          </s-grid>

          <s-text color="subdued">
            Downgrading never deletes your VIP tiers, never claws back store credit, and never revokes active customer VIP Passes.
          </s-text>
        </s-stack>
      </s-section>

      {d.plan.shopifyUsageLineItemId ? (
        <s-section heading="Monthly VIP Pass fee cap">
          <s-stack gap="base">
            <s-paragraph color="subdued">
              Shopify caps monthly Paid VIP Pass usage charges at this limit. Raise it anytime if your pass sales grow; Shopify will ask you to approve the new cap.
            </s-paragraph>
            <s-money-field
              label="Monthly cap (USD)"
              name="cappedAmountUsd"
              currencyCode="USD"
              min={MIN_USAGE_CAP_USD}
              max={MAX_USAGE_CAP_USD}
              value={capInput}
              onInput={(event) => setCapInput(event.currentTarget.value)}
            />
            <s-stack direction="inline" gap="small-200">
              <s-button
                loading={capBusy}
                disabled={capBusy}
                onClick={() => capFetcher.submit({ intent: "update_usage_cap", cappedAmountUsd: capInput }, { method: "post" })}
              >
                Update cap in Shopify
              </s-button>
            </s-stack>
          </s-stack>
        </s-section>
      ) : null}
    </s-page>
  );
}

export const headers = privatePageHeaders;
