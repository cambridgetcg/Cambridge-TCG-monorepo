"use client";

import { useMemo, useState } from "react";
import {
  renderResultCardSvg,
  resultCardDataUri,
  type ResultCardSpec,
  type ResultCardTheme,
} from "@/lib/calculators/result-card-svg";

interface ResultCardExportBarProps {
  spec: ResultCardSpec;
  copySummaryText: string;
}

/**
 * Reusable share-card preview & export bar for Tier 1 TCG calculators.
 * Generates deterministic 16:9 SVG and 2400x1350 Hi-DPI PNG locally in the
 * browser — zero server round-trip, zero tracking, zero user inputs stored.
 */
export function ResultCardExportBar({
  spec,
  copySummaryText,
}: ResultCardExportBarProps) {
  const [theme, setTheme] = useState<ResultCardTheme>("dark");
  const [showPreview, setShowPreview] = useState(false);
  const [copied, setCopied] = useState(false);
  const [pngBusy, setPngBusy] = useState(false);
  const [exportNote, setExportNote] = useState<string | null>(null);

  const svgMarkup = useMemo(() => renderResultCardSvg(spec, theme), [spec, theme]);
  const previewUri = useMemo(() => resultCardDataUri(svgMarkup), [svgMarkup]);

  const downloadSvg = () => {
    const blob = new Blob([svgMarkup], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${spec.filenameStem}-${theme}.svg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setExportNote("SVG downloaded.");
  };

  const downloadPng = async () => {
    setPngBusy(true);
    setExportNote(null);
    try {
      const img = new Image();
      img.decoding = "sync";
      const loaded = new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("Could not render PNG preview."));
      });
      img.src = previewUri;
      await loaded;

      const canvas = document.createElement("canvas");
      canvas.width = 2400;
      canvas.height = 1350;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas unavailable in this browser.");
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      const pngUrl = canvas.toDataURL("image/png");
      const a = document.createElement("a");
      a.href = pngUrl;
      a.download = `${spec.filenameStem}-${theme}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setExportNote("Hi-DPI PNG (2400×1350) downloaded.");
    } catch {
      setExportNote("PNG export unavailable here — download the SVG instead.");
    } finally {
      setPngBusy(false);
    }
  };

  const copySummary = async () => {
    try {
      await navigator.clipboard.writeText(copySummaryText);
      setCopied(true);
      setExportNote("Text summary copied to clipboard.");
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setExportNote("Clipboard unavailable — select and copy the summary manually.");
    }
  };

  return (
    <section
      aria-label="Share or export result card"
      className="rounded-xl border border-border-subtle bg-surface p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
            Shareable result card · 16:9
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            Rendered locally in your browser (nothing uploaded) — ready for X, Reddit, Discord, or YouTube.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Result card theme"
            className="inline-flex rounded-lg border border-border-subtle bg-surface-subtle p-0.5 text-xs"
          >
            {(["dark", "light"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTheme(t)}
                aria-pressed={theme === t}
                className={`rounded-md px-2.5 py-1 font-mono uppercase tracking-wider transition-colors ${
                  theme === t
                    ? "bg-accent text-page font-semibold"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowPreview((v) => !v)}
            className="rounded-lg border border-border-subtle bg-surface-subtle px-3 py-1.5 font-mono text-xs text-ink hover:border-border-strong transition-colors"
          >
            {showPreview ? "Hide preview" : "Preview card"}
          </button>

          <button
            type="button"
            onClick={downloadPng}
            disabled={pngBusy}
            className="rounded-lg bg-accent px-3.5 py-1.5 font-mono text-xs font-semibold text-page hover:opacity-90 disabled:opacity-60 transition-opacity"
          >
            {pngBusy ? "Rendering…" : "Download PNG"}
          </button>

          <button
            type="button"
            onClick={downloadSvg}
            className="rounded-lg border border-accent/50 bg-accent-wash px-3.5 py-1.5 font-mono text-xs font-semibold text-accent hover:border-accent transition-colors"
          >
            Download SVG
          </button>

          <button
            type="button"
            onClick={copySummary}
            className="rounded-lg border border-border-subtle bg-surface-subtle px-3 py-1.5 font-mono text-xs text-ink-muted hover:text-ink hover:border-border-strong transition-colors"
          >
            {copied ? "Copied ✓" : "Copy text"}
          </button>
        </div>
      </div>

      {exportNote && (
        <p role="status" className="font-mono text-xs text-accent">
          {exportNote}
        </p>
      )}

      {showPreview && (
        <div className="overflow-hidden rounded-lg border border-border-subtle bg-page p-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewUri}
            alt={`${spec.title} — ${theme} result card preview`}
            width={1200}
            height={675}
            className="h-auto w-full rounded"
          />
        </div>
      )}
    </section>
  );
}
