"use client";

import Link from "next/link";
import { memberKeyDate } from "@/lib/datafeed/member-key-life";
import type { MemberKeySummary } from "@/lib/datafeed/member-keys";
import { AskAgain, type Outcome } from "./AskAgain";
import { howItEnds, isOver, lastUse } from "./labels";

export function KeyList({ keys, now, onEnd }: {
  keys: readonly MemberKeySummary[];
  now: number;
  onEnd: (key: MemberKeySummary) => Promise<Outcome>;
}) {
  return (
    <ul className="divide-y divide-border-subtle rounded-lg border border-border-subtle bg-surface">
      {keys.map((key) => {
        const over = isOver(key, now);
        // A new key often has the name of the one it replaces.
        const which = `“${key.name}”, the one that ends on ${memberKeyDate(key.expiresAt)}`;
        return (
          <li key={key.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 text-sm leading-6 text-ink-muted">
              <h3 className={`text-base font-semibold wrap-anywhere ${over ? "" : "text-ink"}`}>{key.name}</h3>
              <p>
                {howItEnds(key, now)}
                {key.endedBy === "staff" && <>. <Link href="/contact" className="text-accent underline underline-offset-4 hover:text-accent-strong">Ask us why</Link></>}
              </p>
              <p>{over ? "Was for" : "Reads"} price data · {lastUse(key)}</p>
              <p className="text-xs text-ink-faint">Starts with <span className="font-mono">{key.keyPrefix}</span></p>
            </div>
            {!over && (
              <div className="shrink-0 sm:max-w-xs">
                <AskAgain
                  label="End"
                  about={which}
                  question={`End ${which}? It stops working at once, and can’t be brought back.`}
                  yes="End it"
                  no="Keep it"
                  act={() => onEnd(key)}
                />
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
