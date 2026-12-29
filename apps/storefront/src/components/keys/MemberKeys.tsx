"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import type { MemberKeySummary } from "@/lib/datafeed/member-keys";
import { AppSteps } from "./AppSteps";
import { AskAgain, type Outcome } from "./AskAgain";
import { KeyForm, type Problem } from "./KeyForm";
import { KeyList } from "./KeyList";
import { howItEnds, isOver } from "./labels";
import { NewKey, type MadeKey } from "./NewKey";

const KEYS = "/api/account/data/keys";
const PLANS = "cambridgetcg.com/membership";
const heading = "brand-editorial text-2xl text-ink";
const link = "text-accent underline underline-offset-4 hover:text-accent-strong";

/** `at` is the server's clock, because a page can stay open past a key's last day. */
type Answer<T> = { ok: true; body: T; at: number } | { ok: false; status: number; why: ReactNode };

/** The sign-in page, which leads back to this one. */
const signIn = (first = "") => `/login?${first}return=${encodeURIComponent(window.location.pathname + window.location.search)}`;

/** Why the server said no, with a link to the page that helps. */
function reason(status: number, words: string): ReactNode {
  if (status === 401) return <>You’re signed out here. <Link href={signIn()} className={link}>Sign in again</Link>, and you come back to this page.</>;
  const [before, after] = words.split(PLANS);
  return after === undefined ? words : <>{before}<Link href="/membership" className={link}>{PLANS}</Link>{after}</>;
}

/** What the server said, or null when nothing came back that says whether it
 * was done. */
async function ask<T>(method: "GET" | "POST" | "DELETE", path: string, body?: object): Promise<Answer<T> | null> {
  try {
    const response = await fetch(path, {
      method,
      credentials: "same-origin",
      cache: "no-store",
      ...(body ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}),
    });
    const said = await response.json();
    if (response.ok) return { ok: true, body: said, at: Date.parse(response.headers.get("date") ?? "") || Date.now() };
    return typeof said.error === "string" ? { ok: false, status: response.status, why: reason(response.status, said.error) } : null;
  } catch {
    return null;
  }
}

/** When to press a button that ends more than one thing, and the button. */
function Row({ when, children }: { when: ReactNode; children: ReactNode }) {
  return (
    <li className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
      <p className="max-w-prose text-sm leading-6 text-ink-muted">{when}</p>
      <div className="shrink-0 sm:max-w-xs">{children}</div>
    </li>
  );
}

/** Where a person makes, sees and ends their keys. /key lists only the keys
 * that work. /account/data gives `plan`, and gets every key and the two
 * buttons that end more than one thing. */
export function MemberKeys({ initialKeys, renderedAt, suggestedName = "", plan }: {
  initialKeys: readonly MemberKeySummary[];
  renderedAt: string;
  suggestedName?: string;
  /** `forSources`: how often a key can ask for prices from other sources, on every plan. */
  plan?: { maxKeys: number; requestsPerMinute: number; forSources: number };
}) {
  const id = useId();
  const [now, setNow] = useState(() => Date.parse(renderedAt));
  const [keys, setKeys] = useState(initialKeys);
  const [made, setMade] = useState<MadeKey | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [nextName, setNextName] = useState(suggestedName);
  // An object, so that the same words twice are news twice.
  const [news, setNews] = useState<{ text: string } | null>(null);
  const newsLine = useRef<HTMLParagraphElement>(null);
  // The button that was pressed has just left the page, so the reader's place
  // on it moves to the news.
  useEffect(() => { if (news) newsLine.current?.focus(); }, [news]);

  // Moves on with each question about the list and each change to it. An answer
  // to an earlier question is old by then, and would undo what the page shows.
  const turn = useRef(0);
  const refresh = useCallback(async () => {
    const mine = ++turn.current;
    const answer = await ask<{ keys: MemberKeySummary[] }>("GET", KEYS);
    if (answer?.ok && turn.current === mine) {
      setKeys(answer.body.keys);
      setNow(answer.at);
      // A new key that is over already is nothing to save.
      setMade((current) => (answer.body.keys.some((key) => key.id === current?.key.id && isOver(key, answer.at)) ? null : current));
    }
  }, []);
  /** Shows what just happened, then asks for the list, which may know more:
   * another tab or an agent can make and end keys too. */
  function change(at: number, next: (current: readonly MemberKeySummary[]) => readonly MemberKeySummary[]): Promise<void> {
    turn.current += 1;
    setKeys(next);
    setNow(at);
    setProblem(null);
    return refresh();
  }

  // Back shows the page as it was, without what was made or ended since.
  useEffect(() => {
    void refresh();
    const again = (event: PageTransitionEvent) => { if (event.persisted) void refresh(); };
    window.addEventListener("pageshow", again);
    return () => window.removeEventListener("pageshow", again);
  }, [refresh]);

  const working = keys.filter((key) => !isOver(key, now));
  const listed = plan ? keys : working;

  async function make(name: string, days: number): Promise<void> {
    setProblem(null);
    const answer = await ask<{ token: string; key: MemberKeySummary }>("POST", KEYS, { name, days });
    if (!answer) {
      setProblem({ title: "We got no clear answer", text: "The key may or may not have been made. Load this page again. If it’s in the list, end it and make another." });
      return;
    }
    if (!answer.ok) {
      // The plan's limit: one of the working keys has to end first, and some
      // may be newer than this page.
      if (answer.status === 409) await refresh();
      setProblem({ title: "That didn’t work", text: answer.why });
      return;
    }
    const { token, key } = answer.body;
    setMade({ token, key, days });
    void change(answer.at, (current) => [key, ...current.filter((one) => one.id !== key.id)]);
    setNextName("");
    setNews(null);
  }

  async function end(key: MemberKeySummary): Promise<Outcome> {
    const answer = await ask<{ key: MemberKeySummary }>("DELETE", KEYS, { keyId: key.id });
    if (!answer?.ok) return { done: false, text: answer?.why ?? "We got no clear answer, so this key may still work. Please try again." };
    const ended = answer.body.key;
    void change(answer.at, (current) => current.map((one) => (one.id === ended.id ? ended : one)));
    setMade((current) => (current?.key.id === ended.id ? null : current));
    const text = `“${ended.name}” no longer works. ${howItEnds(ended, answer.at)}.`;
    setNews({ text });
    return { done: true, text };
  }

  async function endAll(): Promise<Outcome> {
    const answer = await ask<{ ended: number }>("DELETE", KEYS, { all: true });
    if (!answer?.ok) return { done: false, text: answer?.why ?? "We got no clear answer, so your keys may still work. Please try again." };
    const { at, body: { ended } } = answer;
    setMade(null);
    await change(at, (current) => current.map((key) => (isOver(key, at) ? key : { ...key, revokedAt: new Date(at).toISOString(), endedBy: "owner" })));
    return { done: true, text: ended === 0 ? "None of the keys in this list was still working." : `Done. ${ended === 1 ? "One key" : `${ended} keys`} ended, and none of the keys in this list works now.` };
  }

  async function signOutEverywhere(): Promise<Outcome> {
    const answer = await ask<{ signedOut: boolean }>("POST", "/api/account/sign-out-everywhere");
    if (!answer?.ok) return { done: false, text: answer?.why ?? "We got no clear answer, so you may still be signed in elsewhere. Please try again." };
    window.location.assign(signIn("out=everywhere&"));
    return { done: true, text: "You’re signed out everywhere." };
  }

  return (
    // The link at the top of /key leads to this id, and globals.css keeps what
    // has the focus here out from under the bar at the top.
    <div id="member-keys" className="space-y-8">
      {made ? (
        <NewKey made={made} onDone={() => { setMade(null); setNews({ text: "The key is off this page now." }); }} />
      ) : (
        <section aria-labelledby={`${id}-make`} className="space-y-4">
          <h2 id={`${id}-make`} className={heading}>Make a key</h2>
          <KeyForm suggestedName={nextName} onMake={make} problem={problem} />
        </section>
      )}

      <section aria-labelledby={`${id}-list`} className="space-y-4">
        <h2 id={`${id}-list`} className={heading}>{plan ? "Your keys" : "Your working keys"}</h2>
        {plan && (
          <p className="max-w-3xl text-sm leading-6 text-ink-muted">
            {working.length} of {plan.maxKeys} in use. Each can ask {plan.requestsPerMinute.toLocaleString("en-GB")} times
            a minute{plan.requestsPerMinute > plan.forSources && ` (${plan.forSources} for prices from other sources)`}. We
            count how often your keys ask and note the day each was last used, not what they read.
          </p>
        )}
        <p ref={newsLine} tabIndex={-1} className="text-sm text-ink wrap-anywhere empty:hidden">{news?.text}</p>
        {working.length > 0 && <p className="text-sm text-ink-muted">We can’t show a key again. If you didn’t save it, end it and make another.</p>}
        {listed.length > 0 ? (
          <KeyList keys={listed} now={now} onEnd={end} />
        ) : (
          <p className="text-sm text-ink-muted">{plan ? "No keys yet. Make one above." : "None. A key you make is listed here, with a button to end it."}</p>
        )}
        {listed.length >= 100 && <p className="text-sm text-ink-muted">Only 100 keys are listed, the working ones first.</p>}

        {plan && (
          <ul className="divide-y divide-border-subtle rounded-lg border border-border-subtle bg-surface">
            <Row when={<>For when you don’t know which key got out. Everything that uses a key in this list stops reading here at once. Keys for Coverage Hunt are ended at <Link href="/account/agents" className={link}>/account/agents</Link>.</>}>
              <AskAgain
                label="End every key"
                question="End every key in this list? They stop working at once, and can’t be brought back."
                yes="End them all"
                no="Keep them"
                act={endAll}
              />
            </Row>
            <Row when="For when someone else may be signed in as you, or an agent uses this browser as you. You’ll need to sign in again. Your keys keep working, so after that, end the ones you don’t know.">
              <AskAgain
                label="Sign out everywhere"
                question="Sign out of every browser, this one too?"
                yes="Yes, sign out"
                no="Stay signed in"
                act={signOutEverywhere}
              />
            </Row>
          </ul>
        )}
      </section>

      {!plan && !made && (
        <details className="rounded-lg border border-border-subtle bg-surface">
          <summary className="min-h-12 cursor-pointer px-4 py-3 text-base font-medium text-ink">Where a key goes</summary>
          <div className="px-4 pb-4"><AppSteps keyName={suggestedName} /></div>
        </details>
      )}
    </div>
  );
}
