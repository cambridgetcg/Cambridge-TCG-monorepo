"use client";

import { useState } from "react";
import Link from "next/link";
import { Button, Card, ErrorAlert } from "@/lib/ui";

interface AccountBillingPanelProps {
  readonly planName: string;
  readonly planSummary: string;
  readonly limits: {
    readonly rpm: number;
    readonly monthly: number;
    readonly historyDays: number | null;
    readonly maxKeys: number;
    readonly maxBatch: number;
    readonly maxAlerts: number | null;
  };
  readonly hasBillingCustomer: boolean;
  readonly statusNote: string | null;
  readonly monthlyUsage?: {
    readonly status: "ok" | "not-provisioned" | "unavailable";
    readonly monthStart: string;
    readonly used: number;
  };
}

export function AccountBillingPanel({
  planName,
  planSummary,
  limits,
  hasBillingCustomer,
  statusNote,
  monthlyUsage,
}: AccountBillingPanelProps) {
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function openPortal() {
    if (opening) return;
    setOpening(true);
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
      setOpening(false);
    }
  }

  return (
    <section id="membership-plan">
      <Card className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-ink-faint">Current plan</p>
          <h2 className="font-display text-2xl font-semibold text-ink">{planName}</h2>
          <p className="mt-1 text-sm text-ink-muted">{planSummary}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {hasBillingCustomer && (
            <Button variant="secondary" size="sm" disabled={opening} onClick={openPortal}>
              {opening ? "Opening portal…" : "Manage subscription"}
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
        <div>
          <dt className="text-ink-faint">Portfolio alerts</dt>
          <dd className="font-mono text-ink">{limits.maxAlerts === null ? "Unlimited" : `Up to ${limits.maxAlerts}`}</dd>
        </div>
      </dl>
      </Card>
    </section>
  );
}
