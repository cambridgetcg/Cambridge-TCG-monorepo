import Stripe from "stripe";

// The one place the site's main Stripe client is made (the Data-API plans have
// their own, lib/data-api/billing/client.server.ts). It is made on first use,
// not at import: page-data collection in `next build` has no secrets.
//
// The key comes from one of two places:
//
//   STRIPE_CONNECTOR   the name of a managed Stripe key that Vercel Connect
//                      holds, such as "stripe/cambridgetcg-storefront". Vercel
//                      hands it over at run time, so rotating it needs neither
//                      a new environment variable nor a redeploy.
//   STRIPE_SECRET_KEY  a stored key. Used on its own when no connector is
//                      named, and otherwise only while Vercel cannot hand over
//                      the managed one.
//
// How to set up and rotate: docs/ops-deploy-runbook.md, "The Stripe key".

const API_VERSION = "2026-02-25.clover";
const APP = { subject: { type: "app" as const } };
/** Vercel's client sets no limit of its own on this lookup. */
const LOOKUP_MS = 5_000;

let cached: { source: string; client: Stripe } | null = null;

/** Throws only when no key is set at all. A webhook needs this client to check
 * a signature, which works whatever state the key is in. */
export function getStripe(): Stripe {
  const connector = process.env.STRIPE_CONNECTOR?.trim();
  const stored = process.env.STRIPE_SECRET_KEY?.trim();
  if (!connector && !stored) {
    throw new Error(
      "STRIPE_SECRET_KEY is not configured. Set it in .env.local (dev) or " +
      "the Vercel project's environment (prod) before invoking Stripe routes.",
    );
  }
  const source = connector ? `connector:${connector}` : stored!;
  if (cached?.source !== source) {
    cached = {
      source,
      client: connector
        ? new Stripe("supplied-per-request", { apiVersion: API_VERSION, httpClient: withManagedKey(connector) })
        : new Stripe(stored!, { apiVersion: API_VERSION }),
    };
  }
  return cached.client;
}

/** Whether there is a key Stripe could accept. A publishable key (pk_), which
 * was once stored here, never is. Ask before anything that cannot be undone. */
export function stripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_CONNECTOR?.trim()) || isSecretKey(process.env.STRIPE_SECRET_KEY?.trim());
}

/** For the daily check: whether a named managed key can be had. True when none is named. */
export async function managedStripeKeyAnswers(): Promise<boolean> {
  const connector = process.env.STRIPE_CONNECTOR?.trim();
  if (!connector) return true;
  return managedKey(connector).then(isSecretKey, () => false);
}

function isSecretKey(key: string | undefined): key is string {
  return /^(?:sk|rk)_/.test(key ?? "");
}

/** Vercel's client keeps the key in memory and asks again about every quarter
 * of an hour. The replaced key works for up to a day, so nobody waits on that. */
async function managedKey(connector: string, refused = false): Promise<string> {
  const { deleteTokenCacheEntry, getToken } = await import("@vercel/connect");
  if (refused) deleteTokenCacheEntry(connector, APP);
  let timer: ReturnType<typeof setTimeout>;
  const late = new Promise<never>((_, fail) => { timer = setTimeout(() => fail(new Error("no answer in time")), LOOKUP_MS); });
  return Promise.race([getToken(connector, APP), late]).finally(() => clearTimeout(timer));
}

async function currentKey(connector: string): Promise<string> {
  try {
    return await managedKey(connector);
  } catch (error) {
    const stored = process.env.STRIPE_SECRET_KEY?.trim();
    const usable = isSecretKey(stored);
    console.error(`[stripe] Vercel did not hand over the managed key (${reason(error)}); ${usable ? "using STRIPE_SECRET_KEY" : "there is no stored key to use instead"}`);
    if (usable) return stored;
    throw error;
  }
}

/** The error's name, and Vercel's own code and status. Never its message. */
function reason(error: unknown): string {
  if (!(error instanceof Error)) return "UnknownError";
  const { code, status } = error as { code?: unknown; status?: unknown };
  return [error.name, status, code].filter(part => typeof part === "string" || typeof part === "number").join(" ");
}

/**
 * Puts the current key on each request as it is sent.
 *
 * Not done with the SDK's `authenticator` option: when that fails (stripe
 * 20.4.1), the SDK throws where nothing catches it and the caller waits for
 * ever. A failure here reaches the caller as a StripeConnectionError.
 */
function withManagedKey(connector: string): Stripe.HttpClient {
  const http = Stripe.createNodeHttpClient();
  return {
    getClientName: () => http.getClientName(),
    async makeRequest(host, port, path, method, headers, body, protocol, timeout) {
      const send = (key: string) =>
        http.makeRequest(host, port, path, method, { ...headers, Authorization: `Bearer ${key}` }, body, protocol, timeout);

      const key = await currentKey(connector);
      const response = await send(key);
      if (response.getStatusCode() !== 401) return response;

      // The key in memory was expired before we asked again. Stripe turns a key
      // away before it does anything, so sending once more cannot act twice.
      const fresh = await managedKey(connector, true).catch(() => key);
      if (fresh === key) return response;
      await response.toJSON().catch(() => undefined); // frees the connection
      return send(fresh);
    },
  };
}
