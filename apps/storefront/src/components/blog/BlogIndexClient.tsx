"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  BLOG_ARTICLES,
  BLOG_CATEGORIES,
  BLOG_PLATES,
  type BlogCategory,
  type BlogGameSlug,
} from "@/lib/blog";

const GAME_FILTERS: readonly { id: BlogGameSlug | "all"; label: string }[] = [
  { id: "all", label: "All games" },
  { id: "pokemon", label: "Pokémon" },
  { id: "one-piece", label: "One Piece" },
  { id: "magic", label: "Magic" },
  { id: "cross-game", label: "Cross-Game" },
];

export function BlogIndexClient() {
  const [category, setCategory] = useState<BlogCategory | "all">("all");
  const [game, setGame] = useState<BlogGameSlug | "all">("all");
  const [queryText, setQueryText] = useState("");

  const filtered = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    return BLOG_ARTICLES.filter((article) => {
      if (category !== "all" && article.category !== category) return false;
      if (game !== "all" && article.gameSlug !== game) return false;
      if (!q) return true;
      const haystack = [
        article.title,
        article.subtitle,
        article.excerpt,
        article.gameLabel,
        article.categoryLabel,
        ...article.keyTakeaways,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [category, game, queryText]);

  return (
    <section aria-labelledby="editorial-archive-heading" className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-accent">
            EDITORIAL RESEARCH ARCHIVE
          </p>
          <h2
            id="editorial-archive-heading"
            className="brand-editorial mt-1 text-2xl text-ink sm:text-3xl"
          >
            Deep dives, authentication manuals &amp; scam briefings
          </h2>
        </div>
        <div className="w-full sm:w-72">
          <label htmlFor="blog-search" className="sr-only">
            Search articles
          </label>
          <input
            id="blog-search"
            type="search"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Filter by set, fake tell, slab, scam..."
            className="min-h-11 w-full rounded-lg border border-border-strong bg-surface px-3.5 py-2 text-base text-ink placeholder:text-ink-faint focus:border-accent focus:outline-none"
          />
        </div>
      </div>

      {/* Category + Game pills */}
      <div className="flex flex-col gap-3 rounded-xl border border-border-subtle bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by topic">
          {BLOG_CATEGORIES.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`min-h-11 rounded-lg border px-3.5 py-1.5 text-sm font-medium transition ${
                  active
                    ? "border-accent bg-accent-wash text-accent"
                    : "border-border-subtle bg-page text-ink-muted hover:border-border-strong hover:text-ink"
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by game">
          {GAME_FILTERS.map((g) => {
            const active = game === g.id;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => setGame(g.id)}
                className={`min-h-11 rounded-md border px-3 py-1 font-mono text-xs transition ${
                  active
                    ? "border-accent bg-surface-subtle text-accent"
                    : "border-border-subtle bg-page text-ink-faint hover:text-ink"
                }`}
              >
                {g.label}
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-border-subtle bg-surface p-8 text-center">
          <p className="text-base text-ink-muted">No articles match that filter.</p>
          <button
            type="button"
            onClick={() => {
              setCategory("all");
              setGame("all");
              setQueryText("");
            }}
            className="mt-4 inline-flex min-h-11 items-center rounded-lg border border-accent bg-accent-wash px-4 py-2 text-sm font-semibold text-accent"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {filtered.map((article) => {
            const plate = BLOG_PLATES[article.heroPlateId];
            return (
              <article
                key={article.slug}
                className="tech-card-frame flex flex-col overflow-hidden rounded-xl"
              >
                {plate && (
                  <Link
                    href={`/blog/${article.slug}`}
                    className="relative block aspect-[16/9] overflow-hidden border-b border-border-subtle bg-page"
                  >
                    <Image
                      src={plate.src}
                      alt={plate.alt}
                      fill
                      sizes="(max-width: 768px) 100vw, 50vw"
                      className="object-cover transition duration-300 hover:scale-[1.02]"
                    />
                    <span className="absolute left-3 top-3 rounded border border-border-strong bg-page/90 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-accent">
                      {article.categoryLabel}
                    </span>
                    <span className="absolute right-3 top-3 rounded border border-border-subtle bg-page/90 px-2 py-0.5 font-mono text-[10px] text-ink-muted">
                      {article.readingMinutes} min read
                    </span>
                  </Link>
                )}
                <div className="flex flex-1 flex-col p-5 sm:p-6">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-ink-faint">
                    <span>{article.gameLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>Reviewed {article.reviewedOn}</span>
                  </div>
                  <h3 className="mt-2 font-display text-xl font-semibold leading-snug text-ink">
                    <Link
                      href={`/blog/${article.slug}`}
                      className="transition hover:text-accent"
                    >
                      {article.title}
                    </Link>
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-ink-muted">{article.excerpt}</p>
                  <ul className="mt-4 space-y-1.5 border-t border-border-subtle pt-3 text-xs leading-5 text-ink-faint">
                    {article.keyTakeaways.slice(0, 2).map((point) => (
                      <li key={point} className="flex gap-2">
                        <span className="text-accent" aria-hidden="true">
                          ▸
                        </span>
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-auto flex items-center justify-between gap-3 pt-5 text-xs">
                    <Link
                      href={`/blog/${article.slug}`}
                      className="font-mono font-semibold text-accent underline underline-offset-4 hover:text-accent-strong"
                    >
                      Read full guide →
                    </Link>
                    <Link
                      href="/blog/studio"
                      className="font-mono text-ink-faint hover:text-accent"
                    >
                      Open in Studio
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
