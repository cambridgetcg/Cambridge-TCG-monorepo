"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  BLOG_CATEGORIES as PLAYBOOK_CATEGORIES,
  type BlogCategory as PlaybookCategory,
  type BlogPost,
} from "@/content/blog/posts";
import {
  BLOG_CATEGORIES as RESEARCH_CATEGORIES,
  BLOG_PLATES,
  type BlogArticle,
  type BlogCategory as ResearchCategory,
} from "@/lib/blog";
import { TopicIconBadge } from "@/components/editorial/TopicIcons";

type ArchiveCollection = "ALL" | "playbooks" | "research";
type UnifiedTopicFilter = "ALL" | `playbook:${PlaybookCategory}` | `research:${ResearchCategory}`;

type UnifiedEntry =
  | {
      kind: "playbook";
      slug: string;
      topicKey: `playbook:${PlaybookCategory}`;
      categoryLabel: string;
      title: string;
      cardTitle: string;
      summary: string;
      readMinutes: number;
      dateLabel: string;
      dateTime: string;
      takeaways: readonly string[];
      searchText: string;
      post: BlogPost;
    }
  | {
      kind: "research";
      slug: string;
      topicKey: `research:${ResearchCategory}`;
      categoryLabel: string;
      title: string;
      cardTitle: string;
      summary: string;
      readMinutes: number;
      dateLabel: string;
      dateTime: string;
      takeaways: readonly string[];
      searchText: string;
      article: BlogArticle;
    };

export function BlogHubClient({
  posts,
  articles = [],
}: {
  posts: readonly BlogPost[];
  articles?: readonly BlogArticle[];
}) {
  const [collection, setCollection] = useState<ArchiveCollection>("ALL");
  const [topic, setTopic] = useState<UnifiedTopicFilter>("ALL");
  const [queryText, setQueryText] = useState("");

  const entries = useMemo<readonly UnifiedEntry[]>(() => {
    const playbookEntries: UnifiedEntry[] = posts.map((post) => ({
      kind: "playbook",
      slug: post.slug,
      topicKey: `playbook:${post.category}`,
      categoryLabel: post.category,
      title: post.title,
      cardTitle: post.shortTitle,
      summary: post.summary,
      readMinutes: post.readMinutes,
      dateLabel: post.publishedAt,
      dateTime: post.publishedAt,
      takeaways: post.keyTakeaways,
      searchText: `${post.title} ${post.shortTitle} ${post.summary} ${post.category} ${post.keywords.join(" ")}`.toLowerCase(),
      post,
    }));

    const researchEntries: UnifiedEntry[] = articles.map((article) => ({
      kind: "research",
      slug: article.slug,
      topicKey: `research:${article.category}`,
      categoryLabel: article.categoryLabel,
      title: article.title,
      cardTitle: article.title,
      summary: article.excerpt,
      readMinutes: article.readingMinutes,
      dateLabel: `Reviewed ${article.reviewedOn}`,
      dateTime: article.reviewedOn,
      takeaways: article.keyTakeaways,
      searchText: `${article.title} ${article.subtitle} ${article.excerpt} ${article.categoryLabel} ${article.gameLabel} ${article.keyTakeaways.join(" ")}`.toLowerCase(),
      article,
    }));

    return [...playbookEntries, ...researchEntries];
  }, [posts, articles]);

  const topicPills = useMemo(() => {
    const pills: Array<{ id: UnifiedTopicFilter; label: string; count: number; collection: ArchiveCollection }> = [];

    for (const cat of PLAYBOOK_CATEGORIES) {
      const count = entries.filter((e) => e.topicKey === `playbook:${cat}`).length;
      if (count > 0) {
        pills.push({ id: `playbook:${cat}`, label: cat, count, collection: "playbooks" });
      }
    }

    for (const cat of RESEARCH_CATEGORIES) {
      if (cat.id === "all") continue;
      const count = entries.filter((e) => e.topicKey === `research:${cat.id}`).length;
      if (count > 0) {
        pills.push({ id: `research:${cat.id}`, label: cat.label, count, collection: "research" });
      }
    }

    return pills;
  }, [entries]);

  const visibleEntries = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    return entries.filter((entry) => {
      if (collection !== "ALL" && entry.kind !== collection) return false;
      if (topic !== "ALL" && entry.topicKey !== topic) return false;
      if (q && !entry.searchText.includes(q)) return false;
      return true;
    });
  }, [entries, collection, topic, queryText]);

  const hasBothCollections = posts.length > 0 && articles.length > 0;

  return (
    <section aria-labelledby="archive-heading" className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border-subtle pb-4">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-accent">
            EDITORIAL RESEARCH ARCHIVE
          </p>
          <h2 id="archive-heading" className="brand-editorial mt-1 text-2xl text-ink sm:text-3xl">
            Honest trading card playbooks &amp; forensic research
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-ink-muted">
            {entries.length} math-first market playbooks, booster set dossiers, non-destructive
            authentication manuals, and scam forensics guides.
          </p>
        </div>
        <div className="w-full sm:w-72">
          <label htmlFor="blog-archive-search" className="sr-only">
            Filter articles and playbooks
          </label>
          <input
            id="blog-archive-search"
            type="search"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Search VAT, PSA, Green Dot, Manga Rare..."
            className="min-h-11 w-full rounded-lg border border-border-subtle bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-ink-faint focus:border-accent focus:outline-none"
          />
        </div>
      </div>

      {/* Collection Switcher & Interactive Topic Filter Pills (zero cookies, zero storage writes) */}
      <div className="space-y-3">
        {hasBothCollections && (
          <div
            role="toolbar"
            aria-label="Filter by editorial collection"
            className="flex flex-wrap gap-2"
          >
            {(
              [
                ["ALL", `All guides (${entries.length})`],
                ["playbooks", `Market Playbooks (${posts.length})`],
                ["research", `Forensics & Set Hits (${articles.length})`],
              ] as const
            ).map(([id, label]) => {
              const active = collection === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setCollection(id);
                    setTopic("ALL");
                  }}
                  aria-pressed={active}
                  className={`inline-flex min-h-9 items-center rounded-md border px-3 py-1 font-mono text-xs font-semibold transition ${
                    active
                      ? "border-accent bg-accent-wash text-accent"
                      : "border-border-subtle bg-page text-ink-muted hover:border-accent hover:text-ink"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        )}

        <div
          role="toolbar"
          aria-label="Filter playbooks and research articles by topic"
          className="flex flex-wrap gap-2"
        >
          <button
            type="button"
            onClick={() => {
              setCollection("ALL");
              setTopic("ALL");
            }}
            aria-pressed={topic === "ALL" && collection === "ALL"}
            className={`inline-flex min-h-9 items-center rounded-full border px-3.5 py-1.5 font-mono text-xs font-medium transition ${
              topic === "ALL" && collection === "ALL"
                ? "border-accent bg-accent text-ink-on-highlight"
                : "border-border-subtle bg-surface text-ink-muted hover:border-accent hover:text-ink"
            }`}
          >
            All topics ({entries.length})
          </button>
          {topicPills.map((pill) => {
            const active = topic === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                onClick={() => {
                  setTopic(pill.id);
                  setCollection(pill.collection);
                }}
                aria-pressed={active}
                className={`inline-flex min-h-9 items-center rounded-full border px-3.5 py-1.5 font-mono text-xs font-medium transition ${
                  active
                    ? "border-accent bg-accent text-ink-on-highlight"
                    : "border-border-subtle bg-surface text-ink-muted hover:border-accent hover:text-ink"
                }`}
              >
                {pill.label} ({pill.count})
              </button>
            );
          })}
        </div>
      </div>

      {visibleEntries.length === 0 ? (
        <div className="rounded-xl border border-border-subtle bg-surface p-8 text-center">
          <p className="text-base text-ink-muted">No guides match that filter.</p>
          <button
            type="button"
            onClick={() => {
              setCollection("ALL");
              setTopic("ALL");
              setQueryText("");
            }}
            className="mt-4 inline-flex min-h-11 items-center rounded-lg border border-accent bg-accent-wash px-4 py-2 text-sm font-semibold text-accent"
          >
            Reset filters
          </button>
        </div>
      ) : (
        /* Fixed-Rhythm Auto-Fill Editorial Card Grid */
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,20rem),1fr))] gap-6">
          {visibleEntries.map((entry) => {
            if (entry.kind === "playbook") {
              const { post } = entry;
              return (
                <article
                  key={post.slug}
                  className="tech-card-frame group flex flex-col overflow-hidden rounded-2xl transition hover:border-accent"
                >
                  <Link
                    href={`/blog/${post.slug}`}
                    className="flex h-full flex-col focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent"
                  >
                    <div className="relative h-[clamp(9.25rem,16vw,11.25rem)] w-full overflow-hidden border-b border-border-subtle bg-[#080C12]">
                      <Image
                        src={`/images/stock/stock-${post.stockSlug}.webp`}
                        alt={post.coverAlt}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="object-contain p-1 transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                      <span className="absolute right-3 top-3 rounded border border-border-subtle bg-page/90 px-2 py-0.5 font-mono text-[10px] text-ink-muted">
                        {post.readMinutes} min read
                      </span>
                    </div>

                    <div className="flex flex-1 flex-col p-5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <TopicIconBadge kind={post.icon} tone={post.tone} />
                          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-accent">
                            {post.category}
                          </span>
                        </div>
                        <span className="rounded border border-border-subtle bg-page px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-ink-faint">
                          Playbook
                        </span>
                      </div>

                      <h3 className="brand-editorial mt-3 text-lg leading-snug text-ink transition-colors group-hover:text-accent">
                        {post.shortTitle}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                        {post.summary}
                      </p>

                      <div className="mt-auto flex items-center justify-between border-t border-border-subtle/70 pt-4 font-mono text-xs">
                        <time dateTime={post.publishedAt} className="text-ink-faint">
                          {post.publishedAt}
                        </time>
                        <span className="font-semibold text-accent transition-transform group-hover:translate-x-0.5">
                          Read playbook →
                        </span>
                      </div>
                    </div>
                  </Link>
                </article>
              );
            }

            const { article } = entry;
            const plate = BLOG_PLATES[article.heroPlateId];
            return (
              <article
                key={article.slug}
                className="tech-card-frame group flex flex-col overflow-hidden rounded-2xl transition hover:border-accent"
              >
                {plate && (
                  <Link
                    href={`/blog/${article.slug}`}
                    className="relative block h-[clamp(9.25rem,16vw,11.25rem)] w-full overflow-hidden border-b border-border-subtle bg-page"
                  >
                    <Image
                      src={plate.src}
                      alt={plate.alt}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                    <span className="absolute left-3 top-3 rounded border border-border-strong bg-page/90 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-accent">
                      {article.categoryLabel}
                    </span>
                    <span className="absolute right-3 top-3 rounded border border-border-subtle bg-page/90 px-2 py-0.5 font-mono text-[10px] text-ink-muted">
                      {article.readingMinutes} min read
                    </span>
                  </Link>
                )}

                <div className="flex flex-1 flex-col p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-wider text-ink-faint">
                    <span>{article.gameLabel}</span>
                    <span className="rounded border border-border-subtle bg-page px-2 py-0.5 text-[10px] text-secondary">
                      Forensics
                    </span>
                  </div>

                  <h3 className="brand-editorial mt-3 text-lg leading-snug text-ink">
                    <Link
                      href={`/blog/${article.slug}`}
                      className="transition-colors hover:text-accent"
                    >
                      {article.title}
                    </Link>
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-muted">{article.excerpt}</p>

                  <ul className="mt-4 space-y-1.5 border-t border-border-subtle/70 pt-3 text-xs leading-5 text-ink-faint">
                    {article.keyTakeaways.slice(0, 2).map((point) => (
                      <li key={point} className="flex gap-2">
                        <span className="text-accent" aria-hidden="true">
                          ▸
                        </span>
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-auto flex items-center justify-between gap-3 border-t border-border-subtle/70 pt-4 font-mono text-xs">
                    <Link
                      href={`/blog/${article.slug}`}
                      className="font-semibold text-accent underline underline-offset-4 hover:text-accent-strong"
                    >
                      Read research guide →
                    </Link>
                    <Link
                      href="/blog/studio"
                      className="text-ink-faint hover:text-accent"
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
