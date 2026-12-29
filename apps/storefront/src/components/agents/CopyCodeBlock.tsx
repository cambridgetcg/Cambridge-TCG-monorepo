"use client";

import * as React from "react";

interface CopyCodeBlockProps {
  code: string;
  label?: string;
  caption?: string;
  className?: string;
}

export function CopyCodeBlock({ code, label, caption, className = "" }: CopyCodeBlockProps) {
  const [status, setStatus] = React.useState<"idle" | "copied" | "failed">("idle");
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  async function handleCopy() {
    if (timerRef.current) clearTimeout(timerRef.current);
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(code);
        setStatus("copied");
      } else {
        setStatus("failed");
      }
    } catch {
      setStatus("failed");
    }
    timerRef.current = setTimeout(() => setStatus("idle"), 2000);
  }

  return (
    <div className={`min-w-0 border border-border-subtle bg-surface-subtle ${className}`.trim()}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle bg-surface px-3.5 py-2">
        <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-ink-muted">
          {label ?? "Command"}
        </span>
        <div className="flex items-center gap-2">
          <span className="sr-only" role="status" aria-live="polite">
            {status === "copied"
              ? "Copied to clipboard"
              : status === "failed"
                ? "Copy unavailable in this browser; select text manually"
                : ""}
          </span>
          <button
            type="button"
            onClick={handleCopy}
            className="min-h-11 border border-border-subtle bg-surface-elevated px-2.5 py-1 text-xs font-medium text-ink transition hover:border-border-strong hover:bg-accent-wash"
          >
            {status === "copied" ? "Copied" : status === "failed" ? "Select to copy" : "Copy"}
          </button>
        </div>
      </div>
      <pre className="overflow-x-auto overscroll-x-contain p-4 font-mono text-xs leading-6 text-ink sm:text-[13px]">
        <code>{code}</code>
      </pre>
      {caption && (
        <p className="border-t border-border-subtle bg-surface px-3.5 py-2 text-xs leading-5 text-ink-muted">
          {caption}
        </p>
      )}
    </div>
  );
}
