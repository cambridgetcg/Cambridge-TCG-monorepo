/**
 * Hourly Stripe reconciliation cron.
 *
 * Sweeps paid Stripe sessions in the last 48h, routes each locally owned
 * market Session through the settlement ledger, and inserts only retail
 * Sessions that aren't yet in customer_orders. See vercel.json for schedule.
 *
 * Authenticated via CRON_SECRET (same convention as maintenance cron).
 */

import { NextResponse } from "next/server";
import { reconcileStripeOrders } from "@/lib/orders/reconcile";
import { reconcileDataApiSubscriptions } from "@/lib/data-api/billing";
import { requireCronAuth } from "@/lib/cron-auth";
import { recordedRun, workedOutcome } from "@/lib/observability/job-outcomes";

export const dynamic = "force-dynamic";
export const maxDuration = 60; // sec — list+retrieve loop on a few hundred sessions

export async function GET(request: Request) {
  const denied = requireCronAuth(request);
  if (denied) return denied;
  return recordedRun("reconcile/stripe", reconcile, workedOutcome);
}

/** Its outcome is recorded (ops_job_outcomes), never its counts: with few
 * payments, a count of them can describe one person's. */
async function reconcile(observe: (worked: boolean) => void) {
  try {
    // Orders and plans use different Stripe keys. Both finish before this
    // answers, or a refused order key would end the run mid-way through
    // repairing a paying member's plan.
    const [orders, dataApi] = await Promise.all([
      reconcileStripeOrders().then(
        (summary) => ({ summary }),
        (error: unknown) => ({ error }),
      ),
      reconcileDataApiSubscriptions().catch((err) => {
        console.error("[cron/reconcile-stripe] data-api reconcile failed:", err instanceof Error ? err.name : "UnknownError");
        return {
          ran: true,
          checkedSessions: 0,
          checkedSubscriptions: 0,
          synced: 0,
          unchanged: 0,
          errors: 1,
        };
      }),
    ]);
    if ("error" in orders) {
      console.error("[cron/reconcile-stripe] orders failed:", orders.error);
      return NextResponse.json(
        { ok: false, error: orders.error instanceof Error ? orders.error.message : "unknown", dataApi },
        { status: 500 },
      );
    }
    const { summary } = orders;
    const totalErrors = summary.errors + dataApi.errors;
    observe(totalErrors === 0);
    console.log("[cron/reconcile-stripe]", { ...summary, dataApi });
    if (totalErrors > 0) {
      return NextResponse.json({ ok: false, ...summary, dataApi }, { status: 503 });
    }
    return NextResponse.json({ ok: true, ...summary, dataApi });
  } catch (err) {
    console.error("[cron/reconcile-stripe] failed:", err);
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "unknown" },
      { status: 500 },
    );
  }
}
