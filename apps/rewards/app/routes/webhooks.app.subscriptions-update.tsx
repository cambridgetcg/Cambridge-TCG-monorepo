/**
 * app_subscriptions/update webhook (Sprint 1 Shopify Billing):
 * Keeps `merchant_plan` synchronized whenever a merchant approves, upgrades,
 * freezes, or cancels a RewardsPro Shopify Billing subscription.
 */
import type { ActionFunctionArgs } from "react-router";
import { parseSubscriptionName } from "~/lib/billing";
import { syncMerchantSubscription } from "~/lib/billing.server";
import { findConnection } from "~/lib/merchant.server";
import { authenticatedWebhook, webhookFailed } from "~/lib/webhook-helpers.server";
import { fetchActiveMerchantSubscription } from "~/shopify/billing.server";
import { authenticate } from "../shopify.server";

const TOPIC = "app_subscriptions/update";

export const config = { maxDuration: 300 };

type Rec = Record<string, unknown>;
const asRecord = (v: unknown): Rec | null => (typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Rec) : null);

function mapPayloadStatus(status: unknown): "active" | "pending" | "frozen" | "cancelled" {
  switch (String(status ?? "").toUpperCase()) {
    case "ACTIVE":
      return "active";
    case "PENDING":
      return "pending";
    case "FROZEN":
      return "frozen";
    default:
      return "cancelled";
  }
}

export const action = async ({ request }: ActionFunctionArgs) => {
  const { topic, shop, payload, admin } = await authenticatedWebhook(TOPIC, () => authenticate.webhook(request));
  if (topic !== "APP_SUBSCRIPTIONS_UPDATE") return new Response(null, { status: 400 });

  try {
    const conn = await findConnection(shop);
    if (!conn) return new Response();

    // Prefer authoritative Admin API read (carries exact usage line item ID + capped amount).
    if (admin) {
      const live = await fetchActiveMerchantSubscription(admin);
      if (live) {
        await syncMerchantSubscription(conn.merchantId, live);
        return new Response();
      }
    }

    // Fallback to webhook payload when no active subscription remains (e.g. cancelled/declined/expired).
    const sub = asRecord(asRecord(payload)?.app_subscription);
    const name = typeof sub?.name === "string" ? sub.name : "";
    const parsed = parseSubscriptionName(name);
    const status = mapPayloadStatus(sub?.status);
    const shopifySubscriptionId = typeof sub?.admin_graphql_api_id === "string" ? sub.admin_graphql_api_id : null;
    const capped = typeof sub?.capped_amount === "string" && sub.capped_amount !== "" ? sub.capped_amount : null;
    const currency = typeof sub?.currency === "string" ? sub.currency : null;

    await syncMerchantSubscription(conn.merchantId, {
      planKey: status === "cancelled" || !parsed ? "free" : parsed.planKey,
      status,
      billingInterval: status === "cancelled" || !parsed ? null : parsed.interval,
      shopifySubscriptionId: status === "cancelled" ? null : shopifySubscriptionId,
      shopifyUsageLineItemId: null,
      usageCappedAmount: status === "cancelled" ? null : capped,
      usageCurrency: status === "cancelled" ? null : currency,
      currentPeriodEndsAt: null,
    });
    return new Response();
  } catch (error) {
    return webhookFailed(TOPIC, `Subscription update for ${shop} failed`, error);
  }
};
