"use client";

import { useId, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import { MEMBER_KEY_DEFAULT_DAYS, MEMBER_KEY_LIFETIMES, memberKeyLifetimeLabel } from "@/lib/datafeed/member-key-life";
import { Button } from "@/lib/ui/Button";
import { ErrorAlert } from "@/lib/ui/ErrorAlert";
import { Field, Input } from "@/lib/ui/Input";
import { FOR_YOU } from "./labels";

export interface Problem {
  title: string;
  text: ReactNode;
}

/** Whether this script runs changes once, so there is nothing to listen to. */
const never = () => () => {};

/** The browser holds the fields, so what is sent is what the form shows, also
 * when someone filled it in before this script had loaded. */
export function KeyForm({ suggestedName, onMake, problem }: {
  suggestedName: string;
  onMake: (name: string, days: number) => Promise<void>;
  /** Why the last try made no key, or may not have. */
  problem: Problem | null;
}) {
  const id = useId();
  const [busy, setBusy] = useState(false);
  // False until this script runs. Pressed before that, the browser would send
  // the form its own way: no key, and the name in the address.
  const ready = useSyncExternalStore(never, () => true, () => false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.currentTarget);
    setBusy(true);
    await onMake(String(fields.get("name")), Number(fields.get("days")));
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <Field label="Name" htmlFor={`${id}-name`} hint="So that you can tell your keys apart. Your agent can see it.">
        <Input id={`${id}-name`} name="name" defaultValue={suggestedName} required maxLength={80} autoComplete="off" />
      </Field>
      <fieldset>
        <legend className="text-sm font-medium text-ink">How long should it work?</legend>
        <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {MEMBER_KEY_LIFETIMES.map((days) => (
            <label key={days} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border border-border-strong bg-surface px-4 py-2 text-base text-ink has-checked:border-accent has-checked:bg-surface-subtle has-checked:font-semibold">
              <input type="radio" name="days" value={days} defaultChecked={days === MEMBER_KEY_DEFAULT_DAYS} className="size-5 shrink-0 accent-current" />
              {memberKeyLifetimeLabel(days)}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="space-y-2">
        <Button type="submit" disabled={!ready}>{busy ? "Making it…" : "Make the key"}</Button>
        <noscript><p className="text-sm text-ink">This page needs JavaScript to make or end a key.</p></noscript>
        <p className="text-sm text-ink-muted">{FOR_YOU}</p>
      </div>
      {problem && <div role="alert"><ErrorAlert title={problem.title} description={problem.text} /></div>}
    </form>
  );
}
