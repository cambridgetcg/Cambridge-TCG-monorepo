import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { pausedPriceUse } from "@cambridge-tcg/data-ingest/member-prices";
import { getMemberSessionActor } from "@/lib/prices/member-access";
import { listMemberKeys } from "@/lib/datafeed/member-keys";
import { DATA_OPERATION_PATH } from "@/lib/datafeed/data-operation-contracts";
import { DATA_MCP_PATH, DATA_MCP_VERSION } from "@/lib/agents/data-mcp-contract";
import { Callout, ErrorAlert, PageHeader, WhyLink } from "@/lib/ui";
import { MemberDataClient } from "./_client";
import { MemberDataSnippets } from "./_snippets";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Member data",
  robots: { index: false, follow: false },
};

const link = "text-accent underline underline-offset-4 hover:text-accent-strong";

export default async function MemberDataPage() {
  const actor = await getMemberSessionActor();
  if (!actor) redirect("/login?return=%2Faccount%2Fdata");
  let keys;
  try {
    keys = await listMemberKeys(actor.userId);
  } catch {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Member data"
          description="Free price-read access for your scripts, spreadsheets, and agent integrations."
        />
        <ErrorAlert description="Member key management is unavailable. No keys have been changed. Please try again later." />
      </div>
    );
  }

  const paused = pausedPriceUse("member-download") ?? pausedPriceUse("member-api");

  return (
    <div className="space-y-8">
      <PageHeader
        title="Member data"
        description="Free price access for your scripts, spreadsheets, and data clients. No subscription, paid tier, or agent identity needed."
      />

      {paused && (
        <Callout tone="warning" title="Member price API and downloads are paused">
          <p role="note">
            {paused.reason} Until then the feed, data-operation price reads, and browser
            downloads answer 503 with this reason. Your keys are unchanged and can still be
            created and revoked here.
          </p>
        </Callout>
      )}

      <Callout tone="note" title="One member key · three supported surfaces">
        <p>
          A <code>price-read</code> key authenticates{" "}
          <code>{DATA_OPERATION_PATH}</code> (<code>observations.read</code> &amp;{" "}
          <code>observations.explain</code>), Data MCP <code>{DATA_MCP_PATH}</code>{" "}
          (protocol <code>{DATA_MCP_VERSION}</code>), and the paginated{" "}
          <code>/api/v1/member-prices</code> feed.
        </p>
        <p className="mt-2">
          This realm is separate from agent keys in{" "}
          <Link href="/account/agents" className={link}>
            /account/agents
          </Link>{" "}
          (for <code>/api/mcp</code> agent actions and signed sessions). Agent keys and
          wholesale keys cannot read member prices, and member keys cannot invoke{" "}
          <code>/api/mcp</code> agent tools.
        </p>
      </Callout>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
        <WhyLink href="/methodology/member-pricing" label="Price meanings & source permissions" />
        <Link href="/agents" className={link}>
          Build with Cambridge →
        </Link>
        <Link href="/prices" prefetch={false} className={link}>
          Browse prices →
        </Link>
      </div>

      <MemberDataClient initialKeys={keys} renderedAtIso={new Date().toISOString()} />

      <section
        aria-labelledby="quickstart-snippets"
        className="space-y-4 border-t border-border-strong pt-6"
      >
        <div>
          <h2 id="quickstart-snippets" className="brand-editorial text-2xl text-ink">
            Connect with a scoped environment
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-ink-muted">
            Send your key only in an{" "}
            <code>Authorization: Bearer &lt;key&gt;</code> header through your secret
            manager or a scoped process environment. Never place a key in a URL, public
            spreadsheet, CLI argument, or shared repository.
          </p>
        </div>

        <MemberDataSnippets
          dataOperationPath={DATA_OPERATION_PATH}
          dataMcpPath={DATA_MCP_PATH}
          dataMcpVersion={DATA_MCP_VERSION}
          pausedNotice={paused?.reason ?? null}
        />
      </section>

      <section
        aria-labelledby="session-downloads"
        className="space-y-4 border-t border-border-subtle pt-6"
      >
        <div>
          <h2 id="session-downloads" className="brand-editorial text-2xl text-ink">
            Browser downloads (no key needed)
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-ink-muted">
            Your signed-in browser session downloads permitted observations directly via{" "}
            <code className="break-all">/api/account/prices/export?format=csv</code> or{" "}
            <code>format=ndjson</code>. Each download returns one bounded page, not the whole
            archive. Only sources permitted for download appear; display-only sources such as
            Scryfall stay out, and blocked or uncollected sources are not unlocked by signing
            in.
          </p>
        </div>

        {paused ? (
          <p className="text-sm text-ink-muted">
            Direct CSV and NDJSON downloads are temporarily hidden while the pause notice above
            is active. You can still{" "}
            <Link href="/prices" prefetch={false} className={link}>
              browse prices on HTML pages
            </Link>
            .
          </p>
        ) : (
          <ul className="grid gap-px overflow-hidden border border-border-subtle bg-border-subtle sm:grid-cols-2">
            <li className="bg-surface p-4">
              <a href="/api/account/prices/export?format=csv" className={`${link} font-medium text-sm`}>
                Download CSV page →
              </a>
              <p className="mt-1.5 text-xs leading-5 text-ink-muted">
                Spreadsheet-ready page. Continuation cursor in <code>X-Next-Cursor</code>; counts in{" "}
                <code>X-Price-Complete</code>, <code>X-Price-Count</code>, and{" "}
                <code>X-Price-Total</code>.
              </p>
            </li>
            <li className="bg-surface p-4">
              <a href="/api/account/prices/export?format=ndjson" className={`${link} font-medium text-sm`}>
                Download NDJSON page →
              </a>
              <p className="mt-1.5 text-xs leading-5 text-ink-muted">
                Line-delimited JSON with manifest and footer. <code>pageComplete</code> means
                that page arrived, not the full archive.
              </p>
            </li>
          </ul>
        )}
      </section>

      <section
        aria-labelledby="feed-instructions"
        className="space-y-3 border-t border-border-subtle pt-6 text-sm text-ink-muted"
      >
        <h2 id="feed-instructions" className="brand-editorial text-xl text-ink">
          Filters &amp; provenance rules
        </h2>
        <p>
          Supported filters: <code>q</code> (up to 120 characters), <code>source</code>,{" "}
          <code>game</code>, <code>set</code>, <code>sku</code>, <code>metric</code>,{" "}
          <code>mode=current|history</code>, <code>limit</code> (up to 500), and{" "}
          <code>cursor</code>. JSON returns a page under <code>data</code>. Repeat with the
          same filters and <code>data.nextCursor</code> until <code>data.complete</code> is
          true.
        </p>
        <p>
          Each request returns one bounded page, not the whole archive. Snapshot timestamps
          are not source freshness; every observation carries its own source time, retrieval
          time, metric, native currency, attribution, and permission evidence. Data is not
          collectively licensed CC0.
        </p>
      </section>
    </div>
  );
}
