import type { Metadata } from "next";
import Link from "next/link";
import { getMemberSessionActor } from "@/lib/prices/member-access";
import { readAccountEntitlement } from "@/lib/data-api/entitlements";
import { DATA_API_PLANS } from "@/lib/data-api/plans";
import { dataApiReadsPublished } from "@/lib/data-api/posture";
import { readMarketIndices, readMarketPremiums } from "@/lib/data-api/reads";
import { readCrossMarketRadar } from "@/lib/data-api/radar";
import { Callout, PageHeader, PageLayout } from "@/lib/ui";
import { DerivedPulseDesk } from "./DerivedPulseDesk";
import { LegacyOrderBookPulse } from "./LegacyOrderBookPulse";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Market Pulse — indices & cross-market spreads — Cambridge TCG",
  description:
    "Cambridge-derived TCG market indices, 7/30/90-day movers, and JP/US/EU cross-market spreads for traders, indie shops, and app builders.",
};

const PULSE_GAMES = [
  { slug: "one-piece", label: "One Piece" },
  { slug: "pokemon", label: "Pokémon" },
] as const;

const link = "text-accent underline underline-offset-4 hover:text-accent-strong";

export default async function MarketPulsePage({
  searchParams,
}: {
  searchParams?: Promise<{ game?: string | string[] }>;
}) {
  const sp = searchParams ? await searchParams : {};
  const rawGame = Array.isArray(sp.game) ? sp.game[0] : sp.game;
  const game = PULSE_GAMES.some((g) => g.slug === rawGame) ? rawGame! : "one-piece";

  const published = dataApiReadsPublished();
  let actor: { userId: string } | null = null;
  let authFailed = false;
  if (published) {
    try {
      actor = await getMemberSessionActor();
    } catch {
      authFailed = true;
    }
  }

  let deskContent: React.ReactNode;

  if (!published) {
    deskContent = (
      <Callout tone="note" title="Derived Market Pulse is staged behind DATA_API_READS">
        <p>
          Daily collectors and market derivations run on schedule, and this Market Pulse desk
          publishes live set indices, 7/30/90-day movers, and JP/US/EU spreads as soon as{" "}
          <code>DATA_API_READS=on</code> is enabled.
        </p>
        <p className="mt-2">
          Meanwhile, signed-in members can{" "}
          <Link href="/prices" prefetch={false} className={link}>
            browse attributed source prices
          </Link>{" "}
          or set up{" "}
          <Link href="/account/data" prefetch={false} className={link}>
            member API &amp; Data MCP keys
          </Link>
          .
        </p>
      </Callout>
    );
  } else if (authFailed) {
    deskContent = (
      <Callout tone="warning" title="Member sign-in unavailable">
        <p>
          We could not verify your account right now, so derived market series have not been read.
          Please try again shortly.
        </p>
      </Callout>
    );
  } else if (!actor) {
    const returnUrl = `/market/pulse${game !== "one-piece" ? `?game=${encodeURIComponent(game)}` : ""}`;
    deskContent = (
      <div className="border border-border-subtle bg-surface p-6 space-y-4">
        <h2 className="brand-editorial text-2xl text-ink">
          Sign in for live indices &amp; cross-market spreads
        </h2>
        <p className="max-w-2xl text-sm leading-6 text-ink-muted">
          Free member accounts get live set and game index movers across Cardmarket (EU),
          TCGplayer (US), and CardRush (JP), JP-vs-West cross-market premiums, 365-day history,
          and Data MCP / REST API access.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href={`/login?return=${encodeURIComponent(returnUrl)}`}
            prefetch={false}
            className="inline-flex min-h-10 items-center bg-ink px-4 py-2 text-sm font-semibold text-page transition hover:opacity-90"
          >
            Sign in for free access
          </Link>
          <Link href="/agents" className={`${link} text-sm`}>
            Inspect API &amp; MCP contracts →
          </Link>
        </div>
      </div>
    );
  } else {
    let entitlement;
    let loadError: string | null = null;
    try {
      ({ entitlement } = await readAccountEntitlement(actor.userId));
    } catch {
      loadError = "Account plan information is unavailable right now.";
    }

    if (loadError || !entitlement) {
      deskContent = (
        <Callout tone="warning" title="Market Pulse unavailable">
          <p>{loadError ?? "Derived market data could not be loaded."}</p>
        </Callout>
      );
    } else {
      const canRadar = entitlement.features.includes("cross-market-radar");
      const [gameSeries, setSeries, premiums, radar] = await Promise.all([
        readMarketIndices(actor, entitlement, { game, limit: 30 }),
        readMarketIndices(actor, entitlement, { game, scope: "sets", limit: 200 }),
        readMarketPremiums(actor, entitlement, { game, limit: 100 }),
        canRadar
          ? readCrossMarketRadar(actor, entitlement, {
              game,
              minSkus: 10,
              minSpreadPct: 0,
              sort: "spread",
              limit: 50,
            })
          : Promise.resolve(null),
      ]);

      const notProvisioned =
        gameSeries.status === "not-provisioned" ||
        setSeries.status === "not-provisioned" ||
        premiums.status === "not-provisioned" ||
        radar?.status === "not-provisioned";
      const unavailable =
        gameSeries.status === "unavailable" ||
        setSeries.status === "unavailable" ||
        premiums.status === "unavailable" ||
        radar?.status === "unavailable";

      if (notProvisioned) {
        deskContent = (
          <Callout tone="warning" title="Derived market storage is not provisioned">
            <p>
              Derived tables do not exist on this database yet. Apply migrations 0139–0146 and run
              the daily derivation job.
            </p>
          </Callout>
        );
      } else if (unavailable) {
        deskContent = (
          <Callout tone="warning" title="Derived market data is temporarily unavailable">
            <p>Could not read derived market series just now. Please retry shortly.</p>
          </Callout>
        );
      } else {
        // Pick the latest point per game-level index key.
        const latestGameMap = new Map<string, (typeof gameSeries.items)[number]>();
        for (const entry of gameSeries.items) {
          const prev = latestGameMap.get(entry.point.indexKey);
          if (!prev || entry.point.asOf > prev.point.asOf) {
            latestGameMap.set(entry.point.indexKey, entry);
          }
        }
        const latestGameIndices = [...latestGameMap.values()];
        const allDates = [
          ...latestGameIndices.map((e) => e.point.asOf),
          ...setSeries.items.map((e) => e.point.asOf),
          ...premiums.items.map((p) => p.asOf),
        ].sort();
        const latestExportDate = allDates.at(-1) ?? null;

        deskContent = (
          <DerivedPulseDesk
            game={game}
            planName={DATA_API_PLANS[entitlement.planId].name}
            historyDays={entitlement.historyDays}
            canExport={entitlement.features.includes("daily-export")}
            canRadar={canRadar}
            radarItems={radar?.items ?? []}
            latestExportDate={latestExportDate}
            gameIndices={latestGameIndices}
            setIndices={setSeries.items}
            premiums={premiums.items}
          />
        );
      }
    }
  }

  return (
    <PageLayout width="standard">
      <div lang="en" className="space-y-8">
        <PageHeader
          size="large"
          title="Market Pulse"
          description="Set & game indices, 7/30/90-day movers, and JP / US / EU cross-market spreads computed from permitted price sources."
          action={
            <div className="flex flex-wrap gap-2">
              <Link
                href="/prices"
                prefetch={false}
                className="inline-flex min-h-10 items-center border border-border-subtle bg-surface px-3.5 py-2 text-xs font-medium text-ink transition hover:border-border-strong"
              >
                Source prices
              </Link>
              <Link
                href="/account/portfolio"
                prefetch={false}
                className="inline-flex min-h-10 items-center border border-border-subtle bg-surface px-3.5 py-2 text-xs font-medium text-ink transition hover:border-border-strong"
              >
                Portfolio / Stock
              </Link>
            </div>
          }
        />

        {/* Game tabs */}
        <nav aria-label="Market Pulse games" className="flex flex-wrap gap-2">
          {PULSE_GAMES.map((item) => (
            <Link
              key={item.slug}
              href={item.slug === "one-piece" ? "/market/pulse" : `/market/pulse?game=${item.slug}`}
              prefetch={false}
              aria-current={game === item.slug ? "page" : undefined}
              className={`min-h-9 border px-3.5 py-1.5 text-sm font-medium transition ${
                game === item.slug
                  ? "border-ink bg-ink text-page"
                  : "border-border-subtle bg-surface text-ink-muted hover:border-border-strong hover:text-ink"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {deskContent}

        <details className="border-t border-border-subtle pt-5">
          <summary className="cursor-pointer py-1 text-sm font-semibold text-ink">
            Retired P2P open-order spreads (historical record)
          </summary>
          <div className="mt-4">
            <LegacyOrderBookPulse />
          </div>
        </details>
      </div>
    </PageLayout>
  );
}
