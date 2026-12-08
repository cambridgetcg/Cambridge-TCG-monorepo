"use client";

import { useState } from "react";
import Link from "next/link";
import type { DataApiPlan, DataApiPlanId } from "@/lib/data-api/plans";
import type { DataApiSaleStatus } from "@/lib/data-api/posture";
import { Button, Card, ErrorAlert } from "@/lib/ui";

type PaidPlanId = Exclude<DataApiPlanId, "free">;

interface MembershipPlansClientProps {
  readonly plans: readonly DataApiPlan[];
  readonly currentPlanId: DataApiPlanId;
  readonly hasOpenSubscription: boolean;
  readonly hasBillingCustomer: boolean;
  readonly signedIn: boolean;
  readonly canCheckout: boolean;
  readonly saleStatus: DataApiSaleStatus;
  readonly subscriptionNotice: string | null;
}

function formatGbp(pence: number): string {
  if (pence === 0) return "£0";
  const pounds = pence / 100;
  return Number.isInteger(pounds) ? `£${pounds}` : `£${pounds.toFixed(2)}`;
}

function formatNumber(n: number): string {
  return n.toLocaleString("en-GB");
}

export function MembershipPlansClient({
  plans,
  currentPlanId,
  hasOpenSubscription,
  hasBillingCustomer,
  signedIn,
  canCheckout,
  saleStatus,
  subscriptionNotice,
}: MembershipPlansClientProps) {
  const [busyPlan, setBusyPlan] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function startCheckout(plan: PaidPlanId) {
    if (busyPlan) return;
    setBusyPlan(plan);
    setError(null);
    try {
      const res = await fetch("/api/data-api/checkout", {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan }),
      });
      const body = (await res.json().catch(() => ({}))) as { url?: string; error?: { message?: string } };
      if (!res.ok || typeof body.url !== "string") {
        throw new Error(body.error?.message ?? "Could not start Stripe Checkout.");
      }
      window.location.assign(body.url);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not start Stripe Checkout.");
      setBusyPlan(null);
    }
  }

  async function openPortal() {
    if (busyPlan) return;
    setBusyPlan("portal");
    setError(null);
    try {
      const res = await fetch("/api/data-api/portal", {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const body = (await res.json().catch(() => ({}))) as { url?: string; error?: { message?: string } };
      if (!res.ok || typeof body.url !== "string") {
        throw new Error(body.error?.message ?? "Could not open the billing portal.");
      }
      window.location.assign(body.url);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not open the billing portal.");
      setBusyPlan(null);
    }
  }

  return (
    <div className="space-y-6">
      {error && <ErrorAlert description={error} />}

      {subscriptionNotice && (
        <div className="border border-border-subtle bg-surface p-4 text-sm text-ink-muted flex flex-wrap items-center justify-between gap-3">
          <span>{subscriptionNotice}</span>
          {hasBillingCustomer && (
            <Button variant="secondary" size="sm" disabled={busyPlan !== null} onClick={openPortal}>
              {busyPlan === "portal" ? "Opening portal…" : "Manage billing in Stripe"}
            </Button>
          )}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {plans.map((plan) => {
          const isCurrent = signedIn && currentPlanId === plan.id;
          const isPaid = plan.id !== "free";
          return (
            <Card key={plan.id} className="flex flex-col justify-between space-y-5">
              <div className="space-y-3">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="font-display text-xl font-semibold text-ink">{plan.name}</h2>
                  {isCurrent && (
                    <span className="border border-accent/40 bg-accent/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-accent">
                      Current
                    </span>
                  )}
                </div>

                <div>
                  <span className="font-mono text-3xl font-semibold text-ink">
                    {formatGbp(plan.price.amountPence)}
                  </span>
                  <span className="ml-1 text-xs text-ink-faint">
                    {isPaid ? "/ month ex VAT" : "forever"}
                  </span>
                </div>

                <p className="text-sm leading-6 text-ink-muted">{plan.summary}</p>

                <dl className="space-y-1.5 border-t border-border-subtle pt-3 text-xs text-ink-muted">
                  <div className="flex justify-between gap-2">
                    <dt>API rate / key</dt>
                    <dd className="font-mono text-ink">{formatNumber(plan.requestsPerMinutePerKey)} / min</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt>Monthly requests</dt>
                    <dd className="font-mono text-ink">{formatNumber(plan.requestsPerMonthPerAccount)}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt>Derived history</dt>
                    <dd className="font-mono text-ink">
                      {plan.historyDays === null ? "Full" : `${plan.historyDays} days`}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt>Active API keys</dt>
                    <dd className="font-mono text-ink">{plan.maxActiveKeys}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt>Batch SKU resolve</dt>
                    <dd className="font-mono text-ink">{formatNumber(plan.maxBatchResolveSize)} / call</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt>Portfolio alerts</dt>
                    <dd className="font-mono text-ink">
                      {plan.maxActiveAlerts === null ? "Unlimited" : plan.maxActiveAlerts}
                    </dd>
                  </div>
                </dl>

                <p className="border-t border-border-subtle pt-3 text-xs leading-5 text-ink-faint">
                  <strong className="text-ink-muted">Permitted use:</strong> {plan.permittedUse}
                </p>
              </div>

              <div className="pt-2">
                {!isPaid ? (
                  signedIn ? (
                    <Link
                      href="/account/data"
                      className="inline-flex w-full items-center justify-center border border-border-subtle px-3 py-2 text-xs font-medium text-ink hover:border-border-strong"
                    >
                      {isCurrent ? "Open keys & usage" : "Included with every account"}
                    </Link>
                  ) : (
                    <Link
                      href="/login?return=%2Faccount%2Fdata"
                      className="inline-flex w-full items-center justify-center border border-border-subtle px-3 py-2 text-xs font-medium text-ink hover:border-border-strong"
                    >
                      Sign in for Free access
                    </Link>
                  )
                ) : !signedIn ? (
                  <Link
                    href="/login?return=%2Fmembership"
                    className="inline-flex w-full items-center justify-center bg-ink px-3 py-2 text-xs font-semibold text-page hover:opacity-90"
                  >
                    Sign in to choose {plan.name}
                  </Link>
                ) : hasOpenSubscription ? (
                  <Button
                    variant={isCurrent ? "secondary" : "primary"}
                    size="sm"
                    className="w-full"
                    disabled={busyPlan !== null || !hasBillingCustomer}
                    onClick={openPortal}
                  >
                    {busyPlan === "portal"
                      ? "Opening billing portal…"
                      : isCurrent
                        ? "Manage or cancel"
                        : `Switch to ${plan.name} in portal`}
                  </Button>
                ) : canCheckout ? (
                  <Button
                    variant="primary"
                    size="sm"
                    className="w-full"
                    disabled={busyPlan !== null}
                    onClick={() => startCheckout(plan.id as PaidPlanId)}
                  >
                    {busyPlan === plan.id
                      ? "Opening Stripe Checkout…"
                      : saleStatus === "test-mode-operators-only"
                        ? `Test checkout: ${plan.name}`
                        : `Subscribe to ${plan.name}`}
                  </Button>
                ) : (
                  <span className="inline-flex w-full items-center justify-center border border-dashed border-border-subtle px-3 py-2 text-xs text-ink-faint">
                    Checkout opening soon
                  </span>
                )}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
