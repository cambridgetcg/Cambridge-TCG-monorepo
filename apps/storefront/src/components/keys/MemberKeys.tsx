"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { MemberKeySummary } from "@/lib/datafeed/member-keys";
import { AskAgain, type Outcome } from "./AskAgain";
import { KeyForm } from "./KeyForm";
import { KeyList } from "./KeyList";
import { howItEnds, isOver } from "./labels";
import { NewKey, type MadeKey } from "./NewKey";

const KEYS = "/api/account/data/keys";
const heading = "brand-editorial text-2xl text-ink";

type Answer<T> = { ok: true; body: T } | { ok: false; status: number; why: string };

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
    if (response.ok) return { ok: true, body: said };
    return typeof said.error === "string" ? { ok: false, status: response.status, why: said.error } : null;
  } catch {
    return null;
  }
}

/** Where a person makes, sees and ends their keys. /key lists only the keys
 * that work. /account/data gives `plan`, and gets every key and the two
 * buttons that end more than one thing. */
export function MemberKeys({ initialKeys, renderedAt, suggestedName = "", plan }: {
  initialKeys: readonly MemberKeySummary[];
  renderedAt: string;
  suggestedName?: string;
  plan?: { maxKeys: number; requestsPerMinute: number };
}) {
  const id = useId();
  const now = Date.parse(renderedAt);
  const [keys, setKeys] = useState(initialKeys);
  const [made, setMade] = useState<MadeKey | null>(null);
  const [nextName, setNextName] = useState(suggestedName);
  // An object, so that the same words twice are news twice.
  const [news, setNews] = useState<{ text: string } | null>(null);
  const newsLine = useRef<HTMLParagraphElement>(null);
  // The button that was pressed has just left the page, so the reader's place
  // on it moves to the news.
  useEffect(() => { if (news) newsLine.current?.focus(); }, [news]);

  const working = keys.filter((key) => !isOver(key, now));
  const listed = plan ? keys : working;

  async function refresh(): Promise<boolean> {
    const answer = await ask<{ keys: MemberKeySummary[] }>("GET", KEYS);
    if (answer?.ok) setKeys(answer.body.keys);
    return answer?.ok === true;
  }

  async function make(name: string, days: number): Promise<string | null> {
    const answer = await ask<{ token: string; key: MemberKeySummary }>("POST", KEYS, { name, days });
    if (!answer) return "We got no clear answer, so the key may or may not have been made. Load this page again. If it’s in the list, end it and make another.";
    if (!answer.ok) {
      // The plan's limit: one of the working keys has to end first, and some
      // may be newer than this page.
      if (answer.status === 409) await refresh();
      return answer.why;
    }
    const { token, key } = answer.body;
    setMade({ token, key, days });
    setKeys((current) => [key, ...current]);
    setNextName("");
    setNews(null);
    return null;
  }

  async function end(key: MemberKeySummary): Promise<Outcome> {
    const answer = await ask<{ key: MemberKeySummary }>("DELETE", KEYS, { keyId: key.id });
    if (!answer?.ok) return { done: false, text: answer?.why ?? "We got no clear answer, so this key may still work. Please try again." };
    const ended = answer.body.key;
    setKeys((current) => current.map((one) => (one.id === ended.id ? ended : one)));
    setMade((current) => (current?.key.id === ended.id ? null : current));
    const text = `“${ended.name}” no longer works. ${howItEnds(ended, now)}.`;
    setNews({ text });
    return { done: true, text };
  }

  async function endAll(): Promise<Outcome> {
    const answer = await ask<{ ended: number }>("DELETE", KEYS, { all: true });
    if (!answer?.ok) return { done: false, text: answer?.why ?? "We got no clear answer, so your keys may still work. Please try again." };
    setMade(null);
    if (!(await refresh())) {
      const at = new Date().toISOString();
      setKeys((current) => current.map((key) => (isOver(key, now) ? key : { ...key, revokedAt: at, endedBy: "owner" })));
    }
    const count = answer.body.ended;
    return { done: true, text: count === 0 ? "You had no working key." : `Done. ${count === 1 ? "One key" : `${count} keys`} ended, and none of your keys works now.` };
  }

  async function signOutEverywhere(): Promise<Outcome> {
    const answer = await ask<{ signedOut: boolean }>("POST", "/api/account/sign-out-everywhere");
    if (!answer?.ok) return { done: false, text: answer?.why ?? "We got no clear answer, so you may still be signed in elsewhere. Please try again." };
    window.location.assign("/login");
    return { done: true, text: "You’re signed out everywhere." };
  }

  return (
    <div className="space-y-8">
      {made ? (
        <NewKey made={made} onDone={() => { setMade(null); setNews({ text: "The key is off this page now, and we can’t show it again." }); }} />
      ) : (
        <section aria-labelledby={`${id}-make`} className="space-y-4">
          <h2 id={`${id}-make`} className={heading}>Make a key</h2>
          <KeyForm suggestedName={nextName} onMake={make} />
        </section>
      )}

      <section aria-labelledby={`${id}-list`} className="space-y-4">
        <h2 id={`${id}-list`} className={heading}>{plan ? "Your keys" : "Your working keys"}</h2>
        {plan && (
          <p className="max-w-3xl text-sm leading-6 text-ink-muted">
            {working.length} of {plan.maxKeys} in use. Each can ask {plan.requestsPerMinute.toLocaleString("en-GB")} times
            a minute. We can’t show a key again, because we keep only a fingerprint of it and how it starts. We count how
            often your keys ask and note the day each was last used, not what they read.
          </p>
        )}
        <p ref={newsLine} tabIndex={-1} className="text-sm text-ink wrap-anywhere empty:hidden">{news?.text}</p>
        {listed.length > 0 ? (
          <KeyList keys={listed} now={now} onEnd={end} />
        ) : (
          <p className="text-sm text-ink-muted">{plan ? "No keys yet. The browser downloads below work without one." : "None. A key you make is listed here, with a button to end it."}</p>
        )}
        {listed.length >= 100 && <p className="text-sm text-ink-muted">Only 100 keys are listed, the working ones first.</p>}

        {plan && (
          <ul className="divide-y divide-border-subtle rounded-lg border border-border-subtle bg-surface">
            {[
              {
                when: "For when you don’t know which key got out. Everything that uses one of your keys stops reading here at once.",
                label: "End every key", act: endAll,
                question: "End every key you have? They stop working at once, and can’t be brought back.", yes: "End them all", no: "Keep them",
              },
              {
                when: "For when someone else may be signed in as you, or an agent uses this browser as you. You’ll need to sign in again, and your keys keep working.",
                label: "Sign out everywhere", act: signOutEverywhere,
                question: "Sign out of every browser, this one too?", yes: "Yes, sign out", no: "Stay signed in",
              },
            ].map(({ when, ...button }) => (
              <li key={button.label} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
                <p className="max-w-prose text-sm leading-6 text-ink-muted">{when}</p>
                <div className="shrink-0 sm:max-w-xs"><AskAgain {...button} /></div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
