// Whose failure a Stripe error is. These kinds are ours: our key, what our
// key may do, or our connection. Everything else (a seller's closed or
// restricted account, say) has no kind and stays that one payout's failure.

export type StripeFailureKind = "authentication" | "permission" | "connection";

export function stripeFailureKind(err: unknown): StripeFailureKind | undefined {
  if (!(err instanceof Error)) return undefined;
  // getStripe() throws a plain Error when there is no key at all.
  if (/^STRIPE_SECRET_KEY is not |^Neither apiKey nor config\.authenticator/.test(err.message)) return "authentication";
  // By type, not instanceof: this runs in lib code that does not load the SDK.
  const { type, code } = err as { type?: unknown; code?: unknown };
  if (type === "StripeAuthenticationError") return "authentication";
  // account_invalid is a 403 about one connected account, not about our key.
  if (type === "StripePermissionError") return code === "account_invalid" ? undefined : "permission";
  if (type === "StripeConnectionError") return "connection";
  return undefined;
}
