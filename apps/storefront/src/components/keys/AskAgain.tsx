"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Button } from "@/lib/ui/Button";

/** done: it happened, and text says what. Otherwise text says why it didn't. */
export interface Outcome {
  done: boolean;
  text: ReactNode;
}

/** A button that asks once more before it acts, then says what happened. */
export function AskAgain({ label, about, question, yes, no, act }: {
  label: string;
  /** What the button is for, when several say the same: read out, not shown. */
  about?: string;
  question: string;
  yes: string;
  no: string;
  act: () => Promise<Outcome>;
}) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const wasAsking = useRef(false);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  // The button someone pressed is gone while the question is open, so their
  // place on the page moves to the question, and back.
  useEffect(() => {
    if (asking) root.current?.querySelector<HTMLElement>("[role=group]")?.focus();
    else if (wasAsking.current) root.current?.querySelector("button")?.focus();
    wasAsking.current = asking;
  }, [asking]);

  function open(next: boolean) {
    setOutcome(null);
    setAsking(next);
  }

  async function go() {
    if (busy) return;
    setBusy(true);
    setOutcome(null);
    const result = await act();
    setBusy(false);
    setOutcome(result);
    if (result.done) setAsking(false);
  }

  return (
    <div ref={root}>
      {asking ? (
        <div role="group" aria-labelledby={id} tabIndex={-1} className="space-y-3 rounded-lg border border-danger/30 bg-danger/5 p-3">
          <p id={id} className="text-sm text-ink wrap-anywhere">{question}</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="danger" size="sm" onClick={go}>{busy ? "One moment…" : yes}</Button>
            <Button variant="secondary" size="sm" disabled={busy} onClick={() => open(false)}>{no}</Button>
          </div>
        </div>
      ) : (
        <Button variant="secondary" size="sm" onClick={() => open(true)}>
          {label}{about && <span className="sr-only"> {about}</span>}
        </Button>
      )}
      <p role="status" className={`text-sm not-empty:mt-2 ${outcome?.done ? "text-ink-muted" : "text-danger"}`}>{outcome?.text}</p>
    </div>
  );
}
