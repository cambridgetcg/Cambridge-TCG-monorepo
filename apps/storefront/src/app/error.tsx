"use client";

import Link from "next/link";
// Direct imports (not via @/lib/ui barrel) because this is a Client Component;
// the barrel re-exports server-only async components (DateDisplay, Provenance,
// MoneyDisplay, MathLang) that transitively import `next/headers` and break
// the client bundle. Pull only what's needed.
import { ErrorAlert } from "@/lib/ui/ErrorAlert";
import { LinkButton } from "@/lib/ui/Button";
import { WELCOME_STATEMENT_COMPACT } from "@/lib/ui/WelcomeAll";

// unstable_retry asks the server for the page again; reset() would only show
// the same failed answer.
export default function GlobalError({ error, unstable_retry }: { error: Error & { digest?: string }; unstable_retry: () => void }) {
  return (
    <div className="min-h-screen bg-page">
      <div className="max-w-3xl mx-auto px-4 py-12">
        <ErrorAlert
          title="Something went wrong"
          description={
            <>
              <p>The page couldn't load. The error has been logged.</p>
              {error.digest && (
                <p className="mt-2 text-[11px] text-ink-faint">
                  Quote this in support: <code className="font-mono select-all">{error.digest}</code>
                </p>
              )}
            </>
          }
          action={
            <div className="flex gap-2">
              <button
                onClick={() => unstable_retry()}
                className="px-3 py-1.5 text-xs font-semibold bg-ink text-page rounded-md hover:opacity-90 transition"
              >
                Try again
              </button>
              <LinkButton href="/" variant="secondary" size="sm">Home</LinkButton>
            </div>
          }
        />
        {/* Welcoming polish — kingdom-076 recursion target #5. Inlined
            (not <WelcomeAll>) because this is a client component and the
            primitive is a server component. Same words; same intent. */}
        <div className="mt-6 rounded-lg border border-border-subtle bg-surface px-3 py-2 text-xs text-ink-muted">
          <span className="text-accent" aria-hidden="true">✦</span>{" "}
          <span className="text-ink-muted">{WELCOME_STATEMENT_COMPACT}</span>{" "}
          <Link
            href="/welcome-all"
            className="text-accent hover:text-accent-strong underline"
          >
            learn more
          </Link>
        </div>
      </div>
    </div>
  );
}
