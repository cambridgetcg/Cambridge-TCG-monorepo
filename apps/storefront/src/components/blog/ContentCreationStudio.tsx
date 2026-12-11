"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  generateStudioBundle,
  listStudioTargets,
  renderStudioCardSvg,
  STUDIO_ASPECT_DIMS,
  type StudioAspect,
  type StudioChannel,
  type StudioMode,
  type StudioTheme,
} from "@/lib/blog/content-studio";

const STUDIO_MODES: readonly { id: StudioMode; label: string; blurb: string }[] = [
  {
    id: "set-hits",
    label: "Booster Set Hit Breakdown",
    blurb: "Chase cards, box math & audited pull rates",
  },
  {
    id: "fake-check",
    label: "Fake Detection Alert",
    blurb: "Game-specific non-destructive loupe checks",
  },
  {
    id: "scam-alert",
    label: "Scam Forensics Warning",
    blurb: "Fake slabs, modified cards & sealed traps",
  },
  {
    id: "pull-reality",
    label: "Pull-Rate Reality Check",
    blurb: "13-game audited publisher disclosure snapshot",
  },
];

const CHANNELS: readonly { id: StudioChannel; label: string }[] = [
  { id: "markdown", label: "Blog Markdown (.md)" },
  { id: "thread", label: "X / Threads Series" },
  { id: "video", label: "60s Short-Form Script" },
  { id: "digest", label: "Newsletter / Discord" },
];

interface Props {
  initialMode?: StudioMode;
  initialTargetId?: string;
}

export function ContentCreationStudio({
  initialMode = "set-hits",
  initialTargetId,
}: Props) {
  const [mode, setMode] = useState<StudioMode>(initialMode);
  const targets = useMemo(() => listStudioTargets(mode), [mode]);
  const [selectedTarget, setSelectedTarget] = useState<string>(
    initialTargetId && targets.some((t) => t.id === initialTargetId)
      ? initialTargetId
      : targets[0]?.id ?? "",
  );
  const [channel, setChannel] = useState<StudioChannel>("markdown");
  const [aspect, setAspect] = useState<StudioAspect>("16x9");
  const [theme, setTheme] = useState<StudioTheme>("dark");
  const [customDrafts, setCustomDrafts] = useState<Record<string, string>>({});
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const activeTargetId = targets.some((t) => t.id === selectedTarget)
    ? selectedTarget
    : targets[0]?.id ?? "";

  const bundle = useMemo(
    () => generateStudioBundle(mode, activeTargetId),
    [mode, activeTargetId],
  );

  const svgMarkup = useMemo(
    () => renderStudioCardSvg(bundle.graphic, aspect, theme),
    [bundle.graphic, aspect, theme],
  );

  const svgDataUri = useMemo(
    () => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`,
    [svgMarkup],
  );

  const draftKey = `${mode}:${activeTargetId}:${channel}`;
  const defaultDraftText = useMemo(() => {
    if (channel === "markdown") return bundle.markdown;
    if (channel === "thread") return bundle.threadPosts.join("\n\n---\n\n");
    if (channel === "video") return bundle.videoScript;
    return bundle.digest;
  }, [bundle, channel]);

  const activeDraft = customDrafts[draftKey] ?? defaultDraftText;

  const notify = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(null), 2600);
  };

  const handleModeChange = (nextMode: StudioMode) => {
    setMode(nextMode);
    const nextTargets = listStudioTargets(nextMode);
    setSelectedTarget(nextTargets[0]?.id ?? "");
  };

  const handleCopyDraft = async () => {
    try {
      await navigator.clipboard.writeText(activeDraft);
      notify("Draft copied to clipboard ✓");
    } catch {
      notify("Clipboard unavailable in this browser context.");
    }
  };

  const handleDownloadMarkdown = () => {
    const ext = channel === "markdown" ? "md" : "txt";
    const blob = new Blob([activeDraft], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cambridgetcg-${mode}-${activeTargetId}-${channel}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
    notify(`Downloaded .${ext} draft ✓`);
  };

  const handleDownloadSvg = () => {
    const blob = new Blob([svgMarkup], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cambridgetcg-${mode}-${activeTargetId}-${aspect}-${theme}.svg`;
    a.click();
    URL.revokeObjectURL(url);
    notify("Exported vector SVG ✓");
  };

  const handleDownloadPng = () => {
    const dims = STUDIO_ASPECT_DIMS[aspect];
    const img = new window.Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = dims.width * 2;
      canvas.height = dims.height * 2;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        notify("Canvas export unavailable.");
        return;
      }
      ctx.scale(2, 2);
      ctx.drawImage(img, 0, 0, dims.width, dims.height);
      const pngUrl = canvas.toDataURL("image/png");
      const a = document.createElement("a");
      a.href = pngUrl;
      a.download = `cambridgetcg-${mode}-${activeTargetId}-${aspect}-${theme}.png`;
      a.click();
      notify("Exported 2× Retina PNG ✓");
    };
    img.onerror = () => notify("PNG conversion failed in this browser.");
    img.src = svgDataUri;
  };

  return (
    <div className="space-y-8">
      {/* Step 1: Mode & Target selection */}
      <section className="rounded-xl border border-border-subtle bg-surface p-5 sm:p-6 space-y-5">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-accent">
            STEP 01 · SELECT AUDITED SOURCE MODULE
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {STUDIO_MODES.map((item) => {
              const active = mode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleModeChange(item.id)}
                  className={`flex min-h-11 flex-col items-start rounded-xl border p-4 text-left transition ${
                    active
                      ? "border-accent bg-accent-wash"
                      : "border-border-subtle bg-page hover:border-border-strong"
                  }`}
                >
                  <span
                    className={`text-sm font-semibold ${active ? "text-accent" : "text-ink"}`}
                  >
                    {item.label}
                  </span>
                  <span className="mt-1 text-xs leading-5 text-ink-muted">{item.blurb}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-4 border-t border-border-subtle pt-4 md:grid-cols-2">
          <div>
            <label
              htmlFor="studio-target"
              className="block font-mono text-xs font-semibold uppercase tracking-wider text-ink-faint"
            >
              Select Set, Game, or Scam Brief ({targets.length} audited entries)
            </label>
            <select
              id="studio-target"
              value={activeTargetId}
              onChange={(e) => setSelectedTarget(e.target.value)}
              className="mt-2 min-h-11 w-full rounded-lg border border-border-strong bg-page px-3.5 py-2 text-base text-ink focus:border-accent focus:outline-none"
            >
              {targets.map((target) => (
                <option key={target.id} value={target.id}>
                  {target.label} — {target.sublabel}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col justify-end rounded-lg border border-border-subtle bg-page px-4 py-3 text-xs leading-5 text-ink-muted">
            <span className="font-mono text-[10px] uppercase tracking-wider text-accent">
              Canonical Source Reference
            </span>
            <p className="mt-1">
              Data populated live from{" "}
              <Link
                href={bundle.graphic.sourceUrlPath}
                className="font-mono text-accent underline underline-offset-4"
              >
                cambridgetcg.com{bundle.graphic.sourceUrlPath}
              </Link>
              . Zero third-party card artwork is embedded inside exported vector cards.
            </p>
          </div>
        </div>
      </section>

      {/* Step 2: Dual Workbench — Multi-channel Copy Studio + Exportable Visual Card */}
      <div className="grid gap-6 xl:grid-cols-12">
        {/* Left: Copy & Script Studio */}
        <section className="flex flex-col rounded-xl border border-border-subtle bg-surface p-5 sm:p-6 xl:col-span-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-accent">
                STEP 02 · MULTI-CHANNEL EDITORIAL DRAFTER
              </p>
              <h2 className="mt-1 font-display text-xl font-semibold text-ink">
                {bundle.title}
              </h2>
            </div>
            {statusMsg && (
              <span className="rounded-md border border-ok/50 bg-page px-2.5 py-1 font-mono text-xs text-ok">
                {statusMsg}
              </span>
            )}
          </div>

          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Output format">
            {CHANNELS.map((ch) => (
              <button
                key={ch.id}
                type="button"
                role="tab"
                aria-selected={channel === ch.id}
                onClick={() => setChannel(ch.id)}
                className={`min-h-11 rounded-lg border px-3 py-1.5 font-mono text-xs font-semibold transition ${
                  channel === ch.id
                    ? "border-accent bg-accent-wash text-accent"
                    : "border-border-subtle bg-page text-ink-muted hover:text-ink"
                }`}
              >
                {ch.label}
              </button>
            ))}
          </div>

          <label htmlFor="studio-editor" className="sr-only">
            Editable content draft
          </label>
          <textarea
            id="studio-editor"
            value={activeDraft}
            onChange={(e) =>
              setCustomDrafts((prev) => ({ ...prev, [draftKey]: e.target.value }))
            }
            rows={18}
            className="w-full flex-1 rounded-lg border border-border-strong bg-page p-4 font-mono text-xs leading-6 text-ink focus:border-accent focus:outline-none"
          />

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-4">
            <span className="font-mono text-xs text-ink-faint">
              {activeDraft.length.toLocaleString()} chars ·{" "}
              {activeDraft.trim().split(/\s+/).filter(Boolean).length} words
              {channel === "thread" ? ` · ${bundle.threadPosts.length} posts` : ""}
            </span>
            <div className="flex flex-wrap gap-2">
              {customDrafts[draftKey] !== undefined && (
                <button
                  type="button"
                  onClick={() =>
                    setCustomDrafts((prev) => {
                      const next = { ...prev };
                      delete next[draftKey];
                      return next;
                    })
                  }
                  className="min-h-11 rounded-lg border border-border-subtle bg-page px-3 py-2 font-mono text-xs text-ink-muted hover:text-ink"
                >
                  Restore template
                </button>
              )}
              <button
                type="button"
                onClick={handleCopyDraft}
                className="min-h-11 rounded-lg border border-accent bg-accent-wash px-4 py-2 font-mono text-xs font-semibold text-accent hover:text-accent-strong"
              >
                Copy text
              </button>
              <button
                type="button"
                onClick={handleDownloadMarkdown}
                className="min-h-11 rounded-lg bg-highlight px-4 py-2 font-mono text-xs font-semibold text-ink-on-highlight hover:opacity-90"
              >
                Download .{channel === "markdown" ? "md" : "txt"}
              </button>
            </div>
          </div>
        </section>

        {/* Right: Live Vector Graphic Preview & Exporter */}
        <section className="flex flex-col rounded-xl border border-border-subtle bg-surface p-5 sm:p-6 xl:col-span-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-accent">
                STEP 03 · EXPORTABLE SOCIAL &amp; BLOG GRAPHIC
              </p>
              <h2 className="mt-1 font-display text-xl font-semibold text-ink">
                Pure Vector Card Exporter
              </h2>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(["16x9", "4x5", "9x16"] as const).map((a) => (
                <button
                  key={a}
                  type="button"
                  onClick={() => setAspect(a)}
                  className={`min-h-11 rounded-md border px-3 py-1 font-mono text-xs font-semibold ${
                    aspect === a
                      ? "border-accent bg-accent-wash text-accent"
                      : "border-border-subtle bg-page text-ink-muted hover:text-ink"
                  }`}
                >
                  {a.replace("x", ":")}
                </button>
              ))}
              {(["dark", "light"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTheme(t)}
                  className={`min-h-11 rounded-md border px-3 py-1 font-mono text-xs uppercase ${
                    theme === t
                      ? "border-accent bg-surface-subtle text-accent"
                      : "border-border-subtle bg-page text-ink-muted hover:text-ink"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-1 items-center justify-center overflow-hidden rounded-xl border border-border-subtle bg-page p-4">
            {/* eslint-disable-next-line @next/next/no-img-element -- browser-generated inline SVG data URI preview */}
            <img
              src={svgDataUri}
              alt={`${bundle.graphic.title} editorial card preview (${aspect})`}
              className={`h-auto rounded-lg border border-border-subtle shadow-sm ${
                aspect === "16x9"
                  ? "w-full"
                  : aspect === "4x5"
                    ? "max-h-[480px] w-auto"
                    : "max-h-[520px] w-auto"
              }`}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-4">
            <span className="font-mono text-xs text-ink-faint">
              {STUDIO_ASPECT_DIMS[aspect].label} · 2× Retina PNG
            </span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleDownloadSvg}
                className="min-h-11 rounded-lg border border-border-strong bg-page px-4 py-2 font-mono text-xs font-semibold text-ink hover:border-accent hover:text-accent"
              >
                Download SVG
              </button>
              <button
                type="button"
                onClick={handleDownloadPng}
                className="min-h-11 rounded-lg bg-highlight px-4 py-2 font-mono text-xs font-semibold text-ink-on-highlight hover:opacity-90"
              >
                Export PNG (2×)
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
