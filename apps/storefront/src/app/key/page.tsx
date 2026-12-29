import type { Metadata } from "next";
import Link from "next/link";
import { pausedPriceUse } from "@cambridge-tcg/data-ingest/member-prices";
import { JumpLink } from "@/components/keys/JumpLink";
import { FOR_YOU } from "@/components/keys/labels";
import { MemberKeys } from "@/components/keys/MemberKeys";
import { dataMcpClientNamed } from "@/lib/agents/data-mcp-clients";
import { getSessionUser } from "@/lib/auth/realms";
import { dataApiReadsPublished } from "@/lib/data-api/posture";
import { listMemberKeys } from "@/lib/datafeed/member-keys";
import { getMemberSessionActor } from "@/lib/prices/member-access";
import { isAccountAdmissionOpen, NEW_ACCOUNTS_CLOSED } from "@/lib/release/production-gates";
import { Card, ErrorAlert, LinkButton, PageHeader, PageLayout } from "@/lib/ui";
import { agentNameFromLink } from "./agent-name";

// One person's own keys: made for each request and sent no-store, like /account/data.
export const dynamic = "force-dynamic";
// The name in the link stays out of this, or a shared link could put anyone's
// words on a cambridgetcg.com card.
export const metadata: Metadata = {
  title: "A key for your agent — Cambridge TCG",
  description: "Make a key that lets your agent read Cambridge TCG’s price figures.",
  robots: { index: false, follow: false },
};

const link = "text-accent underline underline-offset-4 hover:text-accent-strong";
const boxHeading = "text-base font-semibold text-ink";
const list = "mt-2 list-disc space-y-1 pl-5";

/** What a key opens today: the operations it can call, in
 * lib/datafeed/data-operation-contracts.ts, said in plain words. */
function whatAKeyReads() {
  const derived = dataApiReadsPublished();
  const paused = pausedPriceUse("member-api");
  return {
    can: [
      ...(derived
        ? [
            "How the prices of a game or a set have moved (price indices)",
            "How US and Japanese prices compared in the past (price ratios)",
            "Our own guide prices in pounds (no new ones after about 3 January 2027)",
            "Your plan, and how much of it you have used",
          ]
        : []),
      ...(paused ? [] : ["Card prices from the sources that let us pass them on"]),
    ],
    // Why a source is paused is on /account/data, for whoever wants to know.
    notNow: derived ? null : "Our own figures (indices, ratios and guide prices) are switched off at the moment.",
  };
}

/** Whoever is signed in, with their keys; null when nobody is. */
async function readMember() {
  const actor = await getMemberSessionActor();
  if (!actor) return null;
  const [user, keys] = await Promise.all([getSessionUser(), listMemberKeys(actor.userId)]);
  return { email: user?.email, keys };
}

export default async function KeyPage({ searchParams }: { searchParams: Promise<{ for?: string | string[] }> }) {
  const name = agentNameFromLink((await searchParams).for);
  // Anyone can write a link, so the heading takes only the names of apps we know.
  const app = dataMcpClientNamed(name)?.label;
  const here = name ? `/key?for=${encodeURIComponent(name)}` : "/key";
  const { can, notNow } = whatAKeyReads();
  const member = await readMember().catch(() => "unread" as const);

  return (
    <PageLayout width="reading">
      <div lang="en" className="space-y-6 text-ink-muted wrap-anywhere">
        <PageHeader
          size="large"
          title={`A key for ${app ?? "your agent"}`}
          description={
            <>
              An agent is an AI app that does things for you, such as Claude Code. A key is a long code that lets it read
              our price figures. You choose how long it works, and you can end it at any time.
              {name && !app && <span className="mt-2 block text-sm leading-6">The name “{name}” is only what the link says. Anyone can write such a link.</span>}
              {member !== "unread" && <span className="mt-2 block">Do this on the computer your agent runs on. <JumpLink to="member-keys">Make the key</JumpLink></span>}
            </>
          }
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Card>
            <h2 className={boxHeading}>What it can read</h2>
            {can.length > 0 ? (
              <ul className={list}>{can.map((what) => <li key={what}>{what}</li>)}</ul>
            ) : (
              <p className="mt-2">Nothing just now. You can still make a key, and it reads prices if they come back before it ends.</p>
            )}
          </Card>
          <Card>
            <h2 className={boxHeading}>What it can’t do</h2>
            <ul className={list}>
              <li>See your collection, orders, messages, address or payments</li>
              <li>Buy, sell, post or change anything, except end itself</li>
            </ul>
            <h2 className={`mt-4 ${boxHeading}`}>How it ends</h2>
            <p className="mt-2">When its time is up, when you press End, or when your agent ends it. We can end one too, for example if it got out.</p>
          </Card>
        </div>

        <div className="space-y-2 text-sm leading-6">
          <p>
            A key is free. How much it reads, and how far back, depends on <Link href="/membership" className={link}>your plan</Link>.
            Looking up cards needs no key at all.
          </p>
          {notNow && <p>{notNow}</p>}
        </div>

        {member === "unread" ? (
          <ErrorAlert title="Your keys can’t be shown right now" description="None of them was changed. Please try again later." />
        ) : member ? (
          <>
            <p>You’re signed in as <strong className="font-semibold text-ink">{member.email}</strong>. A key you make here belongs to that account.</p>
            <MemberKeys initialKeys={member.keys} renderedAt={new Date().toISOString()} suggestedName={name} />
            <p className="text-sm"><Link href="/account/data" className={link}>All your keys, and your plan</Link></p>
          </>
        ) : (
          <div id="member-keys">
            <Card padding="lg" className="space-y-3">
              <h2 className="brand-editorial text-2xl text-ink">Make the key</h2>
              <p>Sign in first. You come straight back to this page.</p>
              {!isAccountAdmissionOpen() && <p>{NEW_ACCOUNTS_CLOSED.en}</p>}
              <LinkButton href={`/login?return=${encodeURIComponent(here)}`}>Sign in</LinkButton>
              <p className="text-sm">{FOR_YOU}</p>
            </Card>
          </div>
        )}
      </div>
    </PageLayout>
  );
}
