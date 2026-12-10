"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  INFOGRAPHIC_CATALOG,
  getInfographicBySlug,
} from "@/lib/infographics/catalog";
import { renderInfographicSvg } from "@/lib/infographics/svg-renderer";
import {
  INFOGRAPHIC_ASPECTS,
  type InfographicAspect,
  type InfographicCategory,
  type InfographicLiveContext,
  type InfographicSlug,
  type InfographicTheme,
} from "@/lib/infographics/types";

const CATEGORIES: { id: "all" | InfographicCategory; label: string }[] = [
  { id: "all", label: "All infographics" },
  { id: "prices", label: "Prices & FX" },
  { id: "odds", label: "Pull Odds" },
  { id: "catalog", label: "Catalog & Specs" },
  { id: "art", label: "Art & Media" },
];

const ASPECT_LIST: InfographicAspect[] = ["16x9", "4x5", "9x16"];

function svgToDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function InfographicsStudio({
  initialSlug = "pull-rate-transparency",
  context,
}: {
  initialSlug?: InfographicSlug;
  context: InfographicLiveContext;
}) {
  const [selectedSlug, setSelectedSlug] = useState<InfographicSlug>(initialSlug);
  const [aspect, setAspect] = useState<InfographicAspect>("16x9");
  const [theme, setTheme] = useState<InfographicTheme>("dark");
  const [category, setCategory] = useState<"all" | InfographicCategory>("all");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const active = getInfographicBySlug(selectedSlug) ?? INFOGRAPHIC_CATALOG[0];
  const spec = INFOGRAPHIC_ASPECTS[aspect];

  const activeSvg = useMemo(
    () => renderInfographicSvg(active.slug, aspect, theme, context),
    [active.slug, aspect, theme, context],
  );
  const activePreviewUrl = useMemo(() => svgToDataUrl(activeSvg), [activeSvg]);

  const filteredCatalog = useMemo(
    () =>
      category === "all"
        ? INFOGRAPHIC_CATALOG
        : INFOGRAPHIC_CATALOG.filter((item) => item.category === category),
    [category],
  );

  const svgDownloadHref = `/api/infographics/${active.slug}?format=svg&aspect=${aspect}&theme=${theme}&download=1`;
  const pngDownloadHref = `/api/infographics/${active.slug}?format=png&aspect=${aspect}&theme=${theme}&download=1`;
  const shareApiPath = `https://cambridgetcg.com/api/infographics/${active.slug}?format=png&aspect=${aspect}&theme=${theme}`;

  async function copyText(key: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((cur) => (cur === key ? null : cur)), 2000);
    } catch {
      // Clipboard unavailable in restricted browser context.
    }
  }

  return (
    <div className="space-y-10">
      {/* Interactive Export Studio */}
      <section
        aria-label="Infographic live studio and exporter"
        className="rounded-xl border border-border-subtle bg-surface p-5 sm:p-7"
      >
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border-subtle pb-5">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-accent">
              LIVE VECTOR &amp; PNG STUDIO · {spec.width}×{spec.height}px
            </p>
            <h2 className="brand-editorial mt-2 text-2xl text-ink sm:text-3xl">
              {active.title}
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm leading-6 text-ink-muted">
              {active.subtitle}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={pngDownloadHref}
              className="inline-flex min-h-11 items-center rounded-lg bg-highlight px-4 py-2 text-sm font-semibold text-ink-on-highlight transition hover:opacity-90"
            >
              Download PNG ({aspect})
            </a>
            <a
              href={svgDownloadHref}
              className="inline-flex min-h-11 items-center rounded-lg border border-border-strong bg-surface-elevated px-4 py-2 text-sm font-semibold text-ink transition hover:border-accent hover:text-accent"
            >
              Download SVG
            </a>
            <button
              type="button"
              onClick={() => void copyText("url", shareApiPath)}
              className="inline-flex min-h-11 items-center rounded-lg border border-border-subtle bg-page px-3.5 py-2 font-mono text-xs font-medium text-ink-muted transition hover:border-accent hover:text-ink"
            >
              {copiedKey === "url" ? "Copied PNG URL ✓" : "Copy PNG URL"}
            </button>
          </div>
        </div>

        {/* Studio Controls */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Export aspect ratio">
            <span className="mr-1 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-faint">
              Format
            </span>
            {ASPECT_LIST.map((id) => {
              const s = INFOGRAPHIC_ASPECTS[id];
              const isCurrent = aspect === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setAspect(id)}
                  aria-pressed={isCurrent}
                  className={`inline-flex min-h-11 items-center gap-2 rounded-lg border px-3 py-1.5 font-mono text-xs font-semibold transition ${
                    isCurrent
                      ? "border-accent bg-accent-wash text-accent"
                      : "border-border-subtle bg-page text-ink-muted hover:border-border-strong hover:text-ink"
                  }`}
                >
                  <span>{s.label}</span>
                  <span className="hidden text-[10px] opacity-80 sm:inline">({s.platformHint})</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2" role="group" aria-label="Infographic palette">
            <span className="mr-1 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-faint">
              Palette
            </span>
            {(["dark", "light"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTheme(t)}
                aria-pressed={theme === t}
                className={`inline-flex min-h-11 items-center rounded-lg border px-3 py-1.5 font-mono text-xs font-semibold capitalize transition ${
                  theme === t
                    ? "border-accent bg-accent-wash text-accent"
                    : "border-border-subtle bg-page text-ink-muted hover:border-border-strong hover:text-ink"
                }`}
              >
                {t === "dark" ? "Obsidian Dark" : "Swiss Light"}
              </button>
            ))}
          </div>
        </div>

        {/* Preview Stage */}
        <div className="tech-grid-bg mt-6 flex items-center justify-center overflow-hidden rounded-xl border border-border-subtle bg-page p-4 sm:p-6">
          <figure className="w-full">
            <img
              src={activePreviewUrl}
              alt={`${active.title} — ${spec.label} infographic preview`}
              width={spec.width}
              height={spec.height}
              className={`mx-auto h-auto rounded-lg border border-border-subtle shadow-sm ${
                aspect === "16x9"
                  ? "w-full max-w-5xl"
                  : aspect === "4x5"
                    ? "w-full max-w-lg"
                    : "w-full max-w-sm"
              }`}
            />
            <figcaption className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-3 text-xs text-ink-muted">
              <span className="font-mono">Data basis: {active.dataBasis}</span>
              <Link
                href={active.sourcePath}
                prefetch={false}
                className="font-semibold text-accent underline underline-offset-4 hover:text-accent-strong"
              >
                {active.sourceLabel} →
              </Link>
            </figcaption>
          </figure>
        </div>
      </section>

      {/* Catalog Selector Grid */}
      <section aria-labelledby="infographics-library-heading" className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-secondary">
              CONTENT LIBRARY · {INFOGRAPHIC_CATALOG.length} DATA VISUALS
            </p>
            <h2 id="infographics-library-heading" className="brand-editorial mt-1 text-2xl text-ink">
              Choose an infographic template
            </h2>
          </div>

          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter infographics by topic">
            {CATEGORIES.map((cat) => {
              const activeTab = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab}
                  onClick={() => setCategory(cat.id)}
                  className={`inline-flex min-h-11 items-center rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                    activeTab
                      ? "border-accent bg-accent-wash text-accent"
                      : "border-border-subtle bg-surface text-ink-muted hover:border-border-strong hover:text-ink"
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredCatalog.map((item) => {
            const isSelected = item.slug === active.slug;
            const thumbUrl = svgToDataUrl(
              renderInfographicSvg(item.slug, "16x9", theme, context),
            );
            return (
              <article
                key={item.slug}
                className={`tech-card-frame flex flex-col overflow-hidden rounded-xl transition ${
                  isSelected ? "ring-2 ring-accent" : ""
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedSlug(item.slug)}
                  className="block w-full text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent"
                >
                  <div className="border-b border-border-subtle bg-page p-2.5">
                    <img
                      src={thumbUrl}
                      alt={`${item.title} preview`}
                      width={1600}
                      height={900}
                      loading="lazy"
                      className="h-auto w-full rounded border border-border-subtle"
                    />
                  </div>
                  <div className="p-5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-accent">
                        {item.categoryLabel}
                      </span>
                      {isSelected && (
                        <span className="rounded border border-accent bg-accent-wash px-2 py-0.5 font-mono text-[10px] font-semibold text-accent">
                          ACTIVE IN STUDIO
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2 text-lg font-semibold text-ink">{item.title}</h3>
                    <p className="mt-1.5 text-sm leading-6 text-ink-muted">{item.subtitle}</p>
                  </div>
                </button>

                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle bg-page/60 px-5 py-3">
                  <div className="flex flex-wrap gap-1.5">
                    {item.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded border border-border-subtle bg-surface px-2 py-0.5 font-mono text-[10px] text-ink-faint"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                  <div className="flex items-center gap-3 text-xs font-semibold">
                    <a
                      href={`/api/infographics/${item.slug}?format=png&aspect=16x9&theme=${theme}&download=1`}
                      className="text-accent underline underline-offset-4 hover:text-accent-strong"
                    >
                      PNG ↓
                    </a>
                    <a
                      href={`/api/infographics/${item.slug}?format=svg&aspect=16x9&theme=${theme}&download=1`}
                      className="text-ink-muted underline underline-offset-4 hover:text-ink"
                    >
                      SVG ↓
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
