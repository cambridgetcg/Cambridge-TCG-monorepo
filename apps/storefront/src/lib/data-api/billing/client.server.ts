import "server-only";
import Stripe from "stripe";
import { readDataApiBillingConfig, type DataApiBillingConfig } from "./config.server";

export function createDataApiStripeClient(config: DataApiBillingConfig): Stripe {
  return new Stripe(config.secretKey, {
    apiVersion: config.apiVersion,
    maxNetworkRetries: 2,
    appInfo: {
      name: config.livemode ? "Cambridge TCG membership billing" : "Cambridge TCG membership test billing",
      version: "1",
    },
  });
}

let cached: { readonly identity: string; readonly client: Stripe } | undefined;

/** Lazy, so builds and other routes never need or share this key. */
export function getDataApiStripeClient(config: DataApiBillingConfig = readDataApiBillingConfig()): Stripe {
  const identity = `${config.environment}:${config.apiVersion}:${config.secretKey}`;
  if (cached?.identity === identity) return cached.client;
  const client = createDataApiStripeClient(config);
  cached = { identity, client };
  return client;
}

/** Backwards-compatible aliases kept for test fixtures and callers. */
export const createDataApiStripeTestClient = createDataApiStripeClient;
export const getDataApiStripeTestClient = getDataApiStripeClient;
