import "server-only";
import { query } from "@/lib/db";
import { DATA_API_PLANS, DATA_API_PLAN_IDS, entitlementFor, type DataApiEntitlement, type DataApiPlanId } from "./plans";
import { dataApiActiveBillingEnvironment, type DataApiBillingMode } from "./posture";

/**
 * An account's membership & data-API entitlement: the strongest plan among its
 * active-environment subscriptions ('live' or 'test') that Stripe reports
 * active or trialing and whose paid period has not ended; otherwise free.
 * Status is mirrored from verified events only (migrations 0142/0153), so
 * nothing here grants a plan by itself.
 */

/** Predicate over data_api_subscriptions aliased `s`, parameterized by environment. */
export function entitlingSubscriptionFor(environmentParam: string): string {
  return `s.environment = ${environmentParam} AND s.status IN ('active', 'trialing') AND s.current_period_end > NOW()`;
}

/** Predicate for diagnostics and legacy callers. */
export const ENTITLING_SUBSCRIPTION = "s.status IN ('active', 'trialing') AND s.current_period_end > NOW()";

/** Operators find an account holding more than one entitling subscription in the same environment. */
export const DUPLICATE_ENTITLING_SUBSCRIPTIONS_SQL = `SELECT s.user_id, s.environment, count(*) AS entitling FROM data_api_subscriptions s
  WHERE ${ENTITLING_SUBSCRIPTION} GROUP BY s.user_id, s.environment HAVING count(*) > 1`;

/** The plan catalogue's ranks and request limits, as the bearer statement reads them: one source of truth, plans.ts. */
export function planLimitsParam(): string {
  return JSON.stringify(DATA_API_PLAN_IDS.map((id, rank) => ({
    plan_id: id,
    rank,
    per_minute: DATA_API_PLANS[id].requestsPerMinutePerKey,
    per_month: DATA_API_PLANS[id].requestsPerMonthPerAccount,
  })));
}

export interface PlanHolding { planId: string; count: number }
export interface HeldEntitlement { entitlement: DataApiEntitlement; entitlingSubscriptions: number }

/** Strongest held plan, or free. More than one entitling subscription is a
 * billing anomaly to repair, not a reason to refuse the account: it is
 * logged (without the account) and the strongest plan is served. An unknown
 * plan id throws, as entitlementFor does, rather than quietly changing plan. */
export function entitlementFromHoldings(holdings: readonly PlanHolding[]): HeldEntitlement {
  let strongest: DataApiPlanId | null = null;
  let entitlingSubscriptions = 0;
  for (const holding of holdings) {
    if (!Number.isSafeInteger(holding.count) || holding.count < 1) throw new TypeError("Invalid data-API subscription count.");
    const rank = (DATA_API_PLAN_IDS as readonly string[]).indexOf(holding.planId);
    if (rank < 0) throw new TypeError(`Unknown data-API plan: ${String(holding.planId)}`);
    entitlingSubscriptions += holding.count;
    if (strongest === null || rank > DATA_API_PLAN_IDS.indexOf(strongest)) strongest = holding.planId as DataApiPlanId;
  }
  if (entitlingSubscriptions > 1) {
    console.warn(`[data-api] an account holds ${entitlingSubscriptions} entitling subscriptions; serving the strongest plan. Find it with DUPLICATE_ENTITLING_SUBSCRIPTIONS_SQL in lib/data-api/entitlements.ts.`);
  }
  return { entitlement: entitlementFor(strongest), entitlingSubscriptions };
}

export type AccountEntitlement =
  | ({ status: "ok" } & HeldEntitlement)
  /** 0142 is not applied: no subscription can exist, so the account is free. */
  | ({ status: "not-provisioned" } & HeldEntitlement);

type Run = (sql: string, params?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }>;
const HOLDINGS_SQL = `SELECT s.plan_id AS "planId", count(*)::int AS count FROM data_api_subscriptions s
  WHERE s.user_id = $1 AND ${entitlingSubscriptionFor("$2")} GROUP BY s.plan_id`;
const MONTHLY_USAGE_SQL = `SELECT to_char((date_trunc('month', NOW() AT TIME ZONE 'UTC'))::date, 'YYYY-MM-DD') AS "monthStart",
  COALESCE((SELECT u.request_count FROM data_api_usage_months u
    WHERE u.user_id = $1 AND u.month = (date_trunc('month', NOW() AT TIME ZONE 'UTC'))::date), 0)::int AS used`;

export interface AccountMonthlyUsage {
  status: "ok" | "not-provisioned" | "unavailable";
  monthStart: string;
  used: number;
}

export function isUndefinedTable(error: unknown): boolean {
  return Boolean(error && typeof error === "object" && (error as { code?: unknown }).code === "42P01");
}

/** Outside a transaction. Reads only the active billing environment ('live' or
 * 'test'). Any failure other than a missing table propagates. */
export async function readAccountEntitlement(
  userId: string,
  run: Run = query,
  environment: DataApiBillingMode = dataApiActiveBillingEnvironment(),
): Promise<AccountEntitlement> {
  try {
    const result = await run(HOLDINGS_SQL, [userId, environment]);
    return { status: "ok", ...entitlementFromHoldings(result.rows as unknown as PlanHolding[]) };
  } catch (error) {
    if (isUndefinedTable(error)) return { status: "not-provisioned", entitlement: entitlementFor(null), entitlingSubscriptions: 0 };
    throw error;
  }
}

/** Read-only aggregate monthly count for the signed-in account console (does not increment usage). */
export async function readAccountMonthlyUsage(userId: string, run: Run = query, now: Date = new Date()): Promise<AccountMonthlyUsage> {
  const fallbackMonthStart = `${now.toISOString().slice(0, 7)}-01`;
  try {
    const result = await run(MONTHLY_USAGE_SQL, [userId]);
    const row = result.rows[0];
    return {
      status: "ok",
      monthStart: typeof row?.monthStart === "string" ? row.monthStart : fallbackMonthStart,
      used: Number(row?.used ?? 0),
    };
  } catch (error) {
    if (isUndefinedTable(error)) return { status: "not-provisioned", monthStart: fallbackMonthStart, used: 0 };
    console.error("[data-api] monthly usage unavailable", error instanceof Error ? error.name : "unknown");
    return { status: "unavailable", monthStart: fallbackMonthStart, used: 0 };
  }
}

/** Inside a caller's transaction: a missing table would abort it, so the read
 * runs under a savepoint and only an undefined table rolls back to free. */
export async function readAccountEntitlementInTransaction(
  tx: Run,
  userId: string,
  environment: DataApiBillingMode = dataApiActiveBillingEnvironment(),
): Promise<AccountEntitlement> {
  await tx("SAVEPOINT data_api_entitlement");
  try {
    const result = await tx(HOLDINGS_SQL, [userId, environment]);
    await tx("RELEASE SAVEPOINT data_api_entitlement");
    return { status: "ok", ...entitlementFromHoldings(result.rows as unknown as PlanHolding[]) };
  } catch (error) {
    if (!isUndefinedTable(error)) throw error;
    await tx("ROLLBACK TO SAVEPOINT data_api_entitlement");
    return { status: "not-provisioned", entitlement: entitlementFor(null), entitlingSubscriptions: 0 };
  }
}
