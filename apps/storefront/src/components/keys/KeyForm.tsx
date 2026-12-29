"use client";

import { useId, useState, type FormEvent } from "react";
import { MEMBER_KEY_DEFAULT_DAYS, MEMBER_KEY_LIFETIMES, memberKeyLifetimeLabel } from "@/lib/datafeed/member-key-life";
import { Button } from "@/lib/ui/Button";
import { ErrorAlert } from "@/lib/ui/ErrorAlert";
import { Field, Input } from "@/lib/ui/Input";

/** The browser holds the fields, so what is sent is what the form shows, also
 * when someone filled it in before this script had loaded. */
export function KeyForm({ suggestedName, onMake }: {
  suggestedName: string;
  /** Null once the key is made; otherwise why it wasn't. */
  onMake: (name: string, days: number) => Promise<string | null>;
}) {
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [why, setWhy] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.currentTarget);
    setBusy(true);
    setWhy(null);
    setWhy(await onMake(String(fields.get("name")), Number(fields.get("days"))));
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
        <Button type="submit">{busy ? "Making it…" : "Make the key"}</Button>
        <p className="text-sm text-ink-muted">This step is for you, not for your agent.</p>
      </div>
      {why && <div role="alert"><ErrorAlert title="That didn’t work" description={why} /></div>}
    </form>
  );
}
