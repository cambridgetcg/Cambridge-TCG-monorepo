/**
 * Pure SQL predicates for membership & data-API entitlements (migrations 0142/0153).
 *
 * Kept free of database and server-only imports so observability checks
 * (lib/observability/daily-check.ts) can import the exact same single source
 * of truth even when DATABASE_URL is absent.
 */

/** Grace period (days past current_period_end) during which a past_due
 * subscription retains its tier while Stripe Smart Retries and dunning run.
 * A past_due row's current_period_end is when the payment became late, not the
 * end of the unpaid period (billing/store.server.ts). */
export const DATA_API_PAST_DUE_GRACE_DAYS = 3 as const;

/** Predicate over data_api_subscriptions aliased `s`, parameterized by environment. */
export function entitlingSubscriptionFor(environmentParam: string): string {
  return `s.environment = ${environmentParam} AND ((s.status IN ('active', 'trialing') AND s.current_period_end > NOW()) OR (s.status = 'past_due' AND s.current_period_end > NOW() - INTERVAL '${DATA_API_PAST_DUE_GRACE_DAYS} days'))`;
}

/** Predicate for diagnostics and legacy callers. */
export const ENTITLING_SUBSCRIPTION = `((s.status IN ('active', 'trialing') AND s.current_period_end > NOW()) OR (s.status = 'past_due' AND s.current_period_end > NOW() - INTERVAL '${DATA_API_PAST_DUE_GRACE_DAYS} days'))`;

/** Operators find an account holding more than one entitling subscription in the same environment. */
export const DUPLICATE_ENTITLING_SUBSCRIPTIONS_SQL = `SELECT s.user_id, s.environment, count(*) AS entitling FROM data_api_subscriptions s
  WHERE ${ENTITLING_SUBSCRIPTION} GROUP BY s.user_id, s.environment HAVING count(*) > 1`;
