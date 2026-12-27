"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type {
  DataApiBillingInterval,
  DataApiPlan,
  DataApiPlanId,
} from "@/lib/data-api/plans";
import { BusinessUseBox } from "@/components/membership/BusinessUseBox";
import { BUSINESS_USE_NOTE } from "@/lib/data-api/business-use";
import type { DataApiSaleStatus } from "@/lib/data-api/posture";
import type { PortfolioRiskSummary } from "@/lib/portfolio/risk-digest";
import { Button, Card, ErrorAlert } from "@/lib/ui";

type PaidPlanId = Exclude<DataApiPlanId, "free">;

export interface PastDueGraceInfo {
  readonly planName: string;
  readonly graceDays: number;
  readonly graceEndsDate: string | null;
  /** The grace period has ended: the account is on Free until the payment goes through. */
  readonly graceOver: boolean;
}

interface AccountBillingPanelProps {
  readonly planId?: DataApiPlanId;
  readonly planName: string;
  readonly planSummary: string;
  readonly limits: {
    readonly rpm: number;
    readonly monthly: number;
    readonly historyDays: number | null;
    readonly maxKeys: number;
    readonly maxBatch: number;
  };
  readonly hasBillingCustomer: boolean;
  readonly hasOpenSubscription?: boolean;
  readonly canCheckout?: boolean;
  readonly annualCheckoutAvailable?: boolean;
  readonly saleStatus?: DataApiSaleStatus;
  readonly paidPlans?: readonly DataApiPlan[];
  /** Plans not taking new sign-ups; they stay listed, without a way to buy. */
  readonly pausedPlanIds?: readonly DataApiPlanId[];
  /** Plans sold only to a buyer who confirms it is for a business. */
  readonly businessUsePlanIds?: readonly DataApiPlanId[];
  readonly statusNote: string | null;
  readonly pastDueGrace?: PastDueGraceInfo | null;
  readonly monthlyUsage?: {
    readonly status: "ok" | "not-provisioned" | "unavailable";
    readonly monthStart: string;
    readonly used: number;
  };
  readonly billingComplete?: boolean;
  readonly checkoutSessionId?: string | null;
  readonly hasRiskDigest?: boolean;
  readonly derivedReadsPublished?: boolean;
}

type SyncState = "idle" | "syncing" | "refreshing" | "confirmed" | "failed";

function formatGbp(pence: number): string {
  const pounds = pence / 100;
  return Number.isInteger(pounds) ? `£${pounds}` : `£${pounds.toFixed(2)}`;
}

export function AccountBillingPanel({
  planId = "free",
  planName,
  planSummary,
  limits,
  hasBillingCustomer,
  hasOpenSubscription = false,
  canCheckout = false,
  annualCheckoutAvailable = true,
  saleStatus = "closed",
  paidPlans = [],
  pausedPlanIds = [],
  businessUsePlanIds = [],
  statusNote,
  pastDueGrace = null,
  monthlyUsage,
  billingComplete = false,
  checkoutSessionId = null,
  hasRiskDigest = false,
  derivedReadsPublished = false,
}: AccountBillingPanelProps) {
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [interval, setInterval] = useState<DataApiBillingInterval>("month");
  const [error, setError] = useState<string | null>(null);
  const [businessUse, setBusinessUse] = useState(false);

  const [syncState, setSyncState] = useState<SyncState>(
    billingComplete
      ? checkoutSessionId || planId === "free"
        ? "syncing"
        : "confirmed"
      : "idle",
  );
  const [syncMessage, setSyncMessage] = useState<string | null>(
    billingComplete
      ? checkoutSessionId
        ? "Confirming your Stripe subscription and updating plan limits…"
        : planId === "free"
          ? "Stripe has received your subscription. Checking for live entitlement update…"
          : `Your ${planName} subscription is active.`
      : null,
  );
  const syncStartedRef = useRef(false);

  const [digestLoading, setDigestLoading] = useState(false);
  const [digestError, setDigestError] = useState<string | null>(null);
  const [digestSummary, setDigestSummary] = useState<PortfolioRiskSummary | null>(null);

  useEffect(() => {
    if (!billingComplete || syncStartedRef.current) return;
    syncStartedRef.current = true;
    let cancelled = false;
    let timerId: ReturnType<typeof setTimeout> | null = null;

    const cleanUrl = () => {
      try {
        window.history.replaceState(null, "", "/account/data#membership-plan");
      } catch {
        // Ignore history API restrictions
      }
    };

    if (checkoutSessionId) {
      fetch("/api/data-api/sync", {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: checkoutSessionId }),
      })
        .then(async (res) => {
          const body = (await res.json().catch(() => ({}))) as {
            ok?: boolean;
            synced?: boolean;
            planId?: string | null;
            status?: string | null;
            error?: { message?: string };
          };
          if (cancelled) return;
          if (!res.ok || body.ok !== true) {
            setSyncState("failed");
            setSyncMessage(
              body.error?.message
                ?? "Stripe received your checkout, but automatic sync could not confirm it yet.",
            );
            return;
          }
          cleanUrl();
          if (body.synced || (body.planId && body.planId !== planId)) {
            setSyncState("refreshing");
            setSyncMessage("Subscription confirmed — refreshing your plan limits and quota…");
            window.location.reload();
          } else {
            setSyncState("confirmed");
            setSyncMessage(`Subscription confirmed (${planName}). Your limits and quota are up to date.`);
          }
        })
        .catch(() => {
          if (cancelled) return;
          setSyncState("failed");
          setSyncMessage("Could not reach the sync endpoint right now. Refresh in a moment to check your plan.");
        });
    } else if (planId === "free") {
      cleanUrl();
      timerId = setTimeout(() => {
        if (!cancelled) window.location.reload();
      }, 2500);
    } else {
      cleanUrl();
    }

    return () => {
      cancelled = true;
      if (timerId !== null) clearTimeout(timerId);
    };
  }, [billingComplete, checkoutSessionId, planId, planName]);

  async function openPortal() {
    if (busyAction) return;
    setBusyAction("portal");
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
      setBusyAction(null);
    }
  }

  async function startCheckout(plan: PaidPlanId) {
    if (busyAction) return;
    setBusyAction(plan);
    setError(null);
    try {
      const res = await fetch("/api/data-api/checkout", {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plan,
          interval,
          ...(businessUsePlanIds.includes(plan) ? { business_use: businessUse } : {}),
        }),
      });
      const body = (await res.json().catch(() => ({}))) as { url?: string; error?: { message?: string } };
      if (!res.ok || typeof body.url !== "string") {
        throw new Error(body.error?.message ?? "Could not start Stripe Checkout.");
      }
      window.location.assign(body.url);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not start Stripe Checkout.");
      setBusyAction(null);
    }
  }

  async function loadLiveDigest() {
    if (digestLoading) return;
    setDigestLoading(true);
    setDigestError(null);
    try {
      const res = await fetch("/api/account/portfolio/risk-digest", {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store",
      });
      const body = (await res.json().catch(() => ({}))) as {
        data?: PortfolioRiskSummary;
        error?: string;
      };
      if (!res.ok || !body.data) {
        throw new Error(body.error ?? "Could not load your portfolio risk digest.");
      }
      setDigestSummary(body.data);
    } catch (cause) {
      setDigestError(cause instanceof Error ? cause.message : "Could not load your portfolio risk digest.");
    } finally {
      setDigestLoading(false);
    }
  }

  const annualBlocked = interval === "year" && !annualCheckoutAvailable;

  return (
    <section id="membership-plan" className="space-y-4">
      {syncMessage && (
        <div
          role="status"
          aria-live="polite"
          className={`flex flex-wrap items-center justify-between gap-3 border p-4 text-sm ${
            syncState === "failed"
              ? "border-warning/50 bg-warning/10 text-ink"
              : "border-accent/40 bg-accent-wash/40 text-ink"
          }`}
        >
          <span>{syncMessage}</span>
          {(syncState === "failed" || syncState === "syncing") && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => window.location.reload()}
            >
              Refresh plan status
            </Button>
          )}
        </div>
      )}

      {pastDueGrace && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-4 border border-warning/60 bg-warning/10 p-4 text-sm text-ink"
        >
          <div className="space-y-1">
            <p className="font-semibold">
              {pastDueGrace.graceOver
                ? "Payment failed — your account is on Free limits"
                : `Payment failed — ${pastDueGrace.graceDays}-day grace period active`}
            </p>
            <p className="text-xs leading-5 text-ink-muted">
              Stripe could not collect the renewal payment for your {pastDueGrace.planName} plan.{" "}
              {pastDueGrace.graceOver ? (
                <>
                  The {pastDueGrace.graceDays}-day grace period has ended. Your subscription has not:
                  Stripe may try your card again for the full price, and your {pastDueGrace.planName}{" "}
                  limits come back once a payment goes through. You can pay now or update your card in the
                  billing portal. Your keys and portfolio data stay intact.
                </>
              ) : (
                <>
                  Your {pastDueGrace.planName} limits stay on during our {pastDueGrace.graceDays}-day
                  grace window{pastDueGrace.graceEndsDate ? ` (until ${pastDueGrace.graceEndsDate} UTC)` : ""}{" "}
                  while Stripe retries. Update your card to avoid stepping back to Free (your keys and
                  portfolio data stay intact).
                </>
              )}
            </p>
          </div>
          {hasBillingCustomer && (
            <Button
              type="button"
              variant="primary"
              size="sm"
              disabled={busyAction !== null}
              onClick={openPortal}
            >
              {busyAction === "portal" ? "Opening portal…" : "Update payment in Billing Portal"}
            </Button>
          )}
        </div>
      )}

      <Card className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-ink-faint">Current plan</p>
            <h2 className="font-display text-2xl font-semibold text-ink">{planName}</h2>
            <p className="mt-1 text-sm text-ink-muted">{planSummary}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {hasBillingCustomer && (
              <Button variant="secondary" size="sm" disabled={busyAction !== null} onClick={openPortal}>
                {busyAction === "portal" ? "Opening portal…" : "Manage subscription"}
              </Button>
            )}
            <Link
              href="/membership"
              className="inline-flex items-center border border-border-subtle bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:border-border-strong"
            >
              Compare plans →
            </Link>
          </div>
        </div>

        {statusNote && <p className="text-xs text-ink-muted">{statusNote}</p>}
        {error && <ErrorAlert description={error} />}

        <dl className="grid grid-cols-2 gap-3 border-t border-border-subtle pt-3 text-xs sm:grid-cols-3">
          <div>
            <dt className="text-ink-faint">Rate limit</dt>
            <dd className="font-mono text-ink">{limits.rpm.toLocaleString("en-GB")} req / min / key</dd>
          </div>
          <div>
            <dt className="text-ink-faint">Monthly quota</dt>
            <dd className="font-mono text-ink">
              {monthlyUsage?.status === "ok"
                ? `${monthlyUsage.used.toLocaleString("en-GB")} / ${limits.monthly.toLocaleString("en-GB")} req`
                : `${limits.monthly.toLocaleString("en-GB")} req / month`}
            </dd>
          </div>
          <div>
            <dt className="text-ink-faint">Derived history</dt>
            <dd className="font-mono text-ink">{limits.historyDays === null ? "Full" : `${limits.historyDays} days`}</dd>
          </div>
          <div>
            <dt className="text-ink-faint">Active keys</dt>
            <dd className="font-mono text-ink">Up to {limits.maxKeys}</dd>
          </div>
          <div>
            <dt className="text-ink-faint">Batch SKU resolve</dt>
            <dd className="font-mono text-ink">{limits.maxBatch.toLocaleString("en-GB")} / call</dd>
          </div>
        </dl>

        {/* Inline monthly / annual upgrade bar when checkout is open and user has no paid sub */}
        {!hasOpenSubscription && canCheckout && paidPlans.length > 0 && (
          <div className="space-y-3 border-t border-border-subtle pt-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-ink">Upgrade directly from your console</p>
                <p className="text-[11px] text-ink-faint">
                  GBP ex VAT; UK VAT calculated at Stripe Checkout.
                </p>
              </div>
              <div
                role="group"
                aria-label="Upgrade billing interval"
                className="inline-flex border border-border-subtle bg-page p-0.5"
              >
                <button
                  type="button"
                  aria-pressed={interval === "month"}
                  onClick={() => setInterval("month")}
                  className={`px-2.5 py-1 text-[11px] font-medium transition ${
                    interval === "month" ? "bg-ink text-page" : "text-ink-muted hover:text-ink"
                  }`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  aria-pressed={interval === "year"}
                  onClick={() => setInterval("year")}
                  className={`px-2.5 py-1 text-[11px] font-medium transition ${
                    interval === "year" ? "bg-ink text-page" : "text-ink-muted hover:text-ink"
                  }`}
                >
                  Annual (2 mo free)
                </button>
              </div>
            </div>

            {annualBlocked && (
              <p className="text-xs text-ink-muted">
                Annual Stripe price IDs are not active yet — switch to Monthly to upgrade now.
              </p>
            )}

            {businessUsePlanIds.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs leading-5 text-ink-muted">{BUSINESS_USE_NOTE.en}</p>
                <BusinessUseBox checked={businessUse} onChange={setBusinessUse} />
              </div>
            )}

            <div className="grid gap-2 sm:grid-cols-3">
              {paidPlans.map((p) => {
                const amount = interval === "year" ? p.annualPrice.amountPence : p.price.amountPence;
                const unit = interval === "year" ? "/yr" : "/mo";
                const paused = pausedPlanIds.includes(p.id);
                const unconfirmed = businessUsePlanIds.includes(p.id) && !businessUse;
                return (
                  <Button
                    key={p.id}
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={busyAction !== null || annualBlocked || paused || unconfirmed}
                    onClick={() => startCheckout(p.id as PaidPlanId)}
                    className="justify-between"
                  >
                    <span>
                      {paused
                        ? `${p.name}: new sign-ups paused`
                        : busyAction === p.id
                          ? "Opening…"
                          : saleStatus === "test-mode-operators-only"
                            ? `Test: ${p.name}`
                            : `Upgrade to ${p.name}`}
                    </span>
                    <span className="font-mono text-ink-muted">
                      {formatGbp(amount)}
                      {unit}
                    </span>
                  </Button>
                );
              })}
            </div>
          </div>
        )}

        {/* Weekly portfolio risk digest status / trigger */}
        <div className="space-y-3 border-t border-border-subtle pt-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-xs font-semibold text-ink">Weekly portfolio risk digest</p>
              {hasRiskDigest ? (
                <p className="text-xs text-ink-muted">
                  Included on {planName} — checks your tracked portfolio every Monday at 09:00 UTC
                  for set concentration and 30-day falls in set indices, and emails you when there
                  is something to report.
                </p>
              ) : (
                <p className="text-xs text-ink-muted">
                  <Link href="/membership" className="text-accent underline underline-offset-2">
                    Paid plans
                  </Link>{" "}
                  include a weekly check for set concentration and falls in set indices,
                  emailed when there is something to report, and an on-demand check.
                </p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/account/portfolio"
                className="inline-flex items-center border border-border-subtle bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:border-border-strong"
              >
                Portfolio holdings →
              </Link>
              {hasRiskDigest && derivedReadsPublished && (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={digestLoading}
                  onClick={loadLiveDigest}
                >
                  {digestLoading ? "Loading digest…" : "Run live digest check"}
                </Button>
              )}
            </div>
          </div>

          {digestError && <ErrorAlert description={digestError} />}

          {digestSummary && (
            <div className="space-y-3 border border-border-subtle bg-surface-subtle p-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 text-ink-muted">
                <span>
                  Tracked SKUs: <strong className="font-mono text-ink">{digestSummary.trackedSkus}</strong>
                  {digestSummary.pricedSkus > 0 && (
                    <>
                      {" "}· Priced: <strong className="font-mono text-ink">{digestSummary.pricedSkus}</strong>
                    </>
                  )}
                </span>
                <span className="font-mono text-[11px] text-ink-faint">
                  Generated {digestSummary.generatedAt.slice(0, 16).replace("T", " ")} UTC
                </span>
              </div>

              {digestSummary.trackedSkus === 0 ? (
                <p className="text-ink-muted">
                  No portfolio cards tracked yet. Add SKUs in{" "}
                  <Link href="/account/portfolio" className="text-accent underline underline-offset-2">
                    /account/portfolio
                  </Link>{" "}
                  to populate your weekly portfolio risk digest.
                </p>
              ) : (
                <>
                  {digestSummary.riskFlags.length > 0 && (
                    <ul className="space-y-1 text-ink">
                      {digestSummary.riskFlags.map((flag, i) => (
                        <li key={`${flag.kind}-${i}`}>
                          <strong>{flag.title}:</strong>{" "}
                          <span className="text-ink-muted">{flag.detail}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  {digestSummary.movers.length === 0 && digestSummary.riskFlags.length === 0 && (
                    <p className="text-ink-muted">
                      {digestSummary.setIndicesRead
                        ? "No warning applies to your cards."
                        : "Set indices could not be read just now, so falls were not checked. Please try again later."}
                    </p>
                  )}
                  {digestSummary.movers.length > 0 && (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left">
                        <thead className="border-b border-border-subtle text-ink-faint">
                          <tr>
                            <th className="py-1 pr-3 font-medium">Card</th>
                            <th className="py-1 pr-3 text-right font-medium">Derived GBP</th>
                            <th className="py-1 text-right font-medium">7d</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border-subtle/60">
                          {digestSummary.movers.slice(0, 5).map((m) => (
                            <tr key={m.sku}>
                              <td className="py-1 pr-3 text-ink">
                                {m.cardName ?? m.sku.toUpperCase()}{" "}
                                <span className="font-mono text-[11px] text-ink-faint">
                                  ({m.setCode.toUpperCase()} ×{m.quantity} · {m.asOf})
                                </span>
                              </td>
                              <td className="py-1 pr-3 text-right font-mono tabular-nums text-ink">
                                £{m.latestGbp.toFixed(2)}
                              </td>
                              <td className="py-1 text-right font-mono tabular-nums text-ink-muted">
                                {m.changePct7d === null
                                  ? "—"
                                  : `${m.changePct7d >= 0 ? "+" : ""}${m.changePct7d.toFixed(1)}%`}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </Card>
    </section>
  );
}
