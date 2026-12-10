/**
 * The engine's way to one store from a scheduled job (spec 6.1): the payout
 * rail and the order source of a connection, on its offline session through
 * unauthenticated.admin (which refreshes an expiring token first).
 */
import prisma from "~/db.server";
import type { BillingRailFor } from "~/lib/billing.server";
import type { RailFor } from "~/lib/ports";
import { vipPassProductIdsForMerchant } from "~/lib/vip-pass.server";
import { unauthenticated } from "../shopify.server";
import { createShopifyBillingRail } from "./billing.server";
import { createShopifyOrderSource } from "./order-source.server";
import { RenewalBusyError } from "./renewal-busy";
import { createStoreCreditRail } from "./store-credit-rail.server";

/**
 * The rail and order source for an active connection; null for one that is
 * unknown or uninstalled, whose store has no usable session (none stored,
 * or its token could not be refreshed), logged by shop domain; "busy" while
 * another renewal of its token runs (Ruling 85: the job reaches it next run).
 */
export const railFor: RailFor = async (connectionId) => {
  const connection = await prisma.connection.findUnique({
    where: { id: connectionId },
    select: { merchantId: true, externalAccountId: true, status: true },
  });
  if (!connection || connection.status !== "active") return null;
  const shop = connection.externalAccountId;
  try {
    const [{ admin }, excludedProductIds] = await Promise.all([
      unauthenticated.admin(shop),
      vipPassProductIdsForMerchant(connection.merchantId),
    ]);
    return { rail: createStoreCreditRail(admin), orders: createShopifyOrderSource(admin, { excludedProductIds }) };
  } catch (error) {
    if (error instanceof RenewalBusyError) {
      console.warn(`[rail-for] Another renewal of ${shop}'s token is running; the store is reached next run`);
      return "busy";
    }
    // A thrown Response is the library's answer to a refresh that failed
    const reason = error instanceof Response ? `HTTP ${error.status}` : error instanceof Error ? `${error.name}: ${error.message}` : String(error);
    console.error(`[rail-for] No usable session for ${shop}: ${reason}`);
    return null;
  }
};

/**
 * Billing rail for an active merchant's Shopify store (used by hourly usage-charge billing).
 */
export const billingRailFor: BillingRailFor = async (merchantId) => {
  const connection = await prisma.connection.findFirst({
    where: { merchantId, status: "active" },
    select: { externalAccountId: true },
  });
  if (!connection) return null;
  const shop = connection.externalAccountId;
  try {
    const { admin } = await unauthenticated.admin(shop);
    return { rail: createShopifyBillingRail(admin) };
  } catch (error) {
    if (error instanceof RenewalBusyError) {
      console.warn(`[rail-for] Another renewal of ${shop}'s token is running; billing waits for next run`);
      return "busy";
    }
    const reason = error instanceof Response ? `HTTP ${error.status}` : error instanceof Error ? `${error.name}: ${error.message}` : String(error);
    console.error(`[rail-for] No usable billing session for ${shop}: ${reason}`);
    return null;
  }
};
