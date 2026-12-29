"use client";

import { useEffect, useRef, useState } from "react";
import { memberKeyDate, memberKeyReminderDays } from "@/lib/datafeed/member-key-life";
import type { MemberKeySummary } from "@/lib/datafeed/member-keys";
import { Button } from "@/lib/ui/Button";
import { Card } from "@/lib/ui/Card";
import { Input } from "@/lib/ui/Input";
import { AppSteps } from "./AppSteps";

export interface MadeKey {
  token: string;
  key: MemberKeySummary;
  days: number;
}

/** A key that was just made, shown this once. Until Show is pressed the key is
 * nowhere in the page, because an agent may be reading it. */
export function NewKey({ made: { token, key, days }, onDone }: { made: MadeKey; onDone: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const [shown, setShown] = useState(false);
  const [copied, setCopied] = useState<boolean | null>(null);
  useEffect(() => heading.current?.focus(), []);
  // Reloading or closing the page would lose the key, so until it was copied
  // the browser asks first.
  useEffect(() => {
    if (copied) return;
    const ask = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", ask);
    return () => window.removeEventListener("beforeunload", ask);
  }, [copied]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(token);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <Card padding="lg" className="space-y-5">
      <div className="space-y-2">
        <h2 ref={heading} tabIndex={-1} className="brand-editorial text-2xl text-ink wrap-anywhere">Your key is ready</h2>
        <p className="text-ink-muted">We show it only this once. If you lose it, end it and make another.</p>
        <p className="font-medium text-ink">Before you press Show or Copy, make sure no agent can see this screen. Close its side panel, not this page.</p>
      </div>

      <div className="space-y-3">
        {shown ? (
          <Input aria-label="Your new key" readOnly value={token} autoComplete="off" spellCheck={false} onFocus={(event) => event.target.select()} className="font-mono" />
        ) : (
          <p className="rounded-md border border-border-subtle bg-surface-subtle px-3 py-2 font-mono text-ink-muted">
            <span aria-hidden="true">ctcg_member_••••••••</span>
            <span className="sr-only">Your new key, hidden until you press Show.</span>
          </p>
        )}
        <div className="flex flex-wrap gap-3">
          <Button onClick={copy}>Copy<span className="sr-only"> your key</span></Button>
          <Button variant="secondary" onClick={() => setShown(!shown)}>{shown ? "Hide" : "Show"}<span className="sr-only"> your key</span></Button>
        </div>
        <p role="status" className="text-sm text-ink-muted">
          {copied === true && "Copied."}
          {copied === false && "Your browser didn’t let us copy it. Press Show, then select the key and copy it by hand."}
        </p>
        <p className="text-ink">Put it only in your agent’s settings, as the steps below say. Never in a chat or an email, or on any other website.</p>
      </div>

      <div className="space-y-3">
        <h3 className="font-semibold text-ink">Where it goes</h3>
        <AppSteps keyName={key.name} />
      </div>

      <p className="text-ink-muted">
        This key ends on {memberKeyDate(key.expiresAt)}. An email about it is on its way to you, and another
        comes {memberKeyReminderDays(days) === 1 ? "a day" : "a week"} before it ends.
      </p>
      <Button variant="secondary" onClick={onDone}>I’ve saved it, take it off this page</Button>
    </Card>
  );
}
