"use client";

// Direct import (not via @/lib/ui barrel) — the barrel re-exports
// server-only async components (DateDisplay, Provenance, MoneyDisplay,
// MathLang) that transitively import `next/headers` and break the
// client bundle. Same fix as app/error.tsx.
import { ErrorAlert } from "@/lib/ui/ErrorAlert";

export default function AccountError({ error, unstable_retry }: { error: Error & { digest?: string }; unstable_retry: () => void }) {
  return (
    <ErrorAlert
      title="Couldn't load this page"
      description={
        <>
          <p>Something went wrong loading your account data. Try again, or contact support if it persists.</p>
          {error.digest && (
            <p className="mt-2 text-[11px] text-ink-faint">
              Reference: <code className="font-mono select-all">{error.digest}</code>
            </p>
          )}
        </>
      }
      action={
        <button
          onClick={() => unstable_retry()}
          className="px-3 py-1.5 text-xs font-semibold bg-ink text-page rounded-md hover:opacity-90 transition"
        >
          Try again
        </button>
      }
    />
  );
}
