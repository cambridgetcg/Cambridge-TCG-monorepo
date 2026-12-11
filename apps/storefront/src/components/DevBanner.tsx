/**
 * DevBanner — temporary site-wide notice (remove when storefront is ready).
 *
 * To find and remove: search for "temporary" in git log, or delete this file
 * and remove <DevBanner /> + the cookies/headers logic from src/app/layout.tsx.
 *
 * Behaviour:
 * - Server-rendered: never flashes in late.
 * - Hidden on /admin paths: layout.tsx reads middleware-forwarded x-pathname header
 *   before deciding whether to render this component at all.
 * - Dismissible per session: dismiss button sets a session cookie
 *   (no max-age → expires on browser close). On the next visit the banner re-appears.
 * - Steps aside on a page whose own notice says the same (the card page),
 *   from the md width up, where that notice is in the first screen: it
 *   carries `data-replaces-site-notice`, and globals.css hides #dev-banner.
 */

import Link from "next/link";
import DevBannerDismiss from "./DevBannerDismiss";

// Single source of truth — edit copy here.
//
// Consolidated Membership & Data API plans are live at /membership (legacy
// retail/marketplace/wholesale checkout stays 410-gated in code; existing
// records & remedies remain in /account).
export const BANNER_COPY =
  "Cambridge TCG Data API, Data MCP & Cross-Market Radar are live — explore Free, Collector, Pro & Business plans at /membership or try our free TCG calculators at /tools.";

// Must match the cookie name used in DevBannerDismiss.
export const BANNER_COOKIE = "banner-dev-notice";

export default function DevBanner() {
  return (
    <div
      id="dev-banner"
      role="region"
      aria-label="Site notice"
      aria-live="polite"
      className="w-full bg-surface-subtle border-b border-border-subtle px-4 py-2.5 text-ink"
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2">
        {/* Single line on desktop (truncates with tooltip); wraps on mobile */}
        <p
          className="min-w-0 flex-1 text-sm font-medium leading-snug
                     sm:truncate sm:whitespace-nowrap"
          title={BANNER_COPY}
        >
          Derived TCG Data API, Data MCP &amp; Cross-Market Radar are live —{" "}
          <Link
            href="/membership"
            prefetch={false}
            className="text-accent underline underline-offset-4 hover:text-accent-strong"
          >
            Membership &amp; Data API plans
          </Link>{" "}
          ·{" "}
          <Link
            href="/tools"
            prefetch={false}
            className="text-accent underline underline-offset-4 hover:text-accent-strong"
          >
            Free Market Calculators
          </Link>
        </p>

        <DevBannerDismiss />
      </div>
    </div>
  );
}
