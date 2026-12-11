import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BLOG_POSTS, getBlogPost, type BlogPost } from "@/content/blog/posts";
import {
  BLOG_ARTICLES,
  BLOG_PLATES,
  getAuthenticationManual,
  getBlogArticleBySlug,
  getBoosterSetBySlug,
  type BlogArticle,
} from "@/lib/blog";
import { PageLayout } from "@/lib/ui/PageLayout";
import { Audience, audienceMetadata } from "@/lib/ui/Audience";
import { Provenance } from "@/lib/ui/Provenance";
import { JsonLd } from "@/components/site/JsonLd";
import { EditorialDiagram } from "@/components/editorial/EditorialDiagram";
import { TopicIconBadge } from "@/components/editorial/TopicIcons";
import { ForensicDiagram } from "@/components/blog/ForensicDiagrams";
import { SHARE_CARD, topicShareCard } from "@/lib/share-card";
import { PUBLIC_ORIGIN } from "@/lib/public-discovery";

interface Props {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return [
    ...BLOG_POSTS.map((post) => ({ slug: post.slug })),
    ...BLOG_ARTICLES.map((article) => ({ slug: article.slug })),
  ];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;

  const post = getBlogPost(slug);
  if (post) {
    const ogCard = topicShareCard(post.stockSlug, post.coverAlt);
    return {
      title: `${post.title} | Cambridge TCG`,
      description: post.summary,
      keywords: [...post.keywords],
      openGraph: {
        title: post.title,
        description: post.summary,
        type: "article",
        publishedTime: post.publishedAt,
        siteName: "Cambridge TCG",
        images: [ogCard],
      },
      twitter: {
        card: "summary_large_image",
        title: post.title,
        description: post.summary,
        images: [ogCard.url],
      },
      alternates: { canonical: `${PUBLIC_ORIGIN}/blog/${post.slug}` },
      other: audienceMetadata("consumer", ["blog", "playbooks"]),
    };
  }

  const article = getBlogArticleBySlug(slug);
  if (article) {
    return {
      title: `${article.title} | Cambridge TCG Blog`,
      description: article.excerpt,
      openGraph: {
        title: article.title,
        description: article.excerpt,
        type: "article",
        publishedTime: article.publishedOn,
        modifiedTime: article.reviewedOn,
        siteName: "Cambridge TCG",
        images: [SHARE_CARD],
      },
      alternates: { canonical: `${PUBLIC_ORIGIN}/blog/${article.slug}` },
      other: audienceMetadata("consumer", ["blog", article.category, article.gameSlug]),
    };
  }

  return { title: "Article Not Found — Cambridge TCG Blog" };
}

function PlaybookArticleView({ post }: { post: BlogPost }) {
  const articleUrl = `${PUBLIC_ORIGIN}/blog/${post.slug}`;
  const ogImageUrl = `${PUBLIC_ORIGIN}/images/stock/og-${post.stockSlug}.jpg`;

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: PUBLIC_ORIGIN },
      { "@type": "ListItem", position: 2, name: "Blog", item: `${PUBLIC_ORIGIN}/blog` },
      { "@type": "ListItem", position: 3, name: post.shortTitle, item: articleUrl },
    ],
  };

  const blogPostingJsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.summary,
    datePublished: post.publishedAt,
    dateModified: post.publishedAt,
    mainEntityOfPage: articleUrl,
    image: [ogImageUrl],
    articleSection: post.category,
    author: {
      "@type": "Organization",
      name: "Cambridge TCG",
      url: PUBLIC_ORIGIN,
    },
    publisher: {
      "@type": "Organization",
      name: "Cambridge TCG",
      url: PUBLIC_ORIGIN,
      logo: { "@type": "ImageObject", url: `${PUBLIC_ORIGIN}/icon-512.png` },
    },
  };

  const faqJsonLd =
    post.faqs.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: post.faqs.map((f) => ({
            "@type": "Question",
            name: f.question,
            acceptedAnswer: { "@type": "Answer", text: f.answer },
          })),
        }
      : null;

  const howToSection = post.sections.find((s) => s.steps && s.steps.length > 0);
  const howToJsonLd = howToSection?.steps
    ? {
        "@context": "https://schema.org",
        "@type": "HowTo",
        name: howToSection.heading,
        description: post.summary,
        step: howToSection.steps.map((st, i) => ({
          "@type": "HowToStep",
          position: i + 1,
          name: st.name,
          text: st.text,
        })),
      }
    : null;

  return (
    <main className="min-h-screen bg-page text-ink">
      <JsonLd data={breadcrumbJsonLd} />
      <JsonLd data={blogPostingJsonLd} />
      {faqJsonLd && <JsonLd data={faqJsonLd} />}
      {howToJsonLd && <JsonLd data={howToJsonLd} />}
      <Audience kind="consumer" contexts={["blog", "playbooks"]} />

      <article className="mx-auto max-w-4xl px-4 py-10 sm:py-14">
        <nav aria-label="Breadcrumb" className="mb-6 font-mono text-xs text-ink-faint">
          <Link href="/blog" className="hover:text-accent">
            ← Blog Hub
          </Link>
          <span className="mx-2">/</span>
          <span className="text-ink-muted">{post.category}</span>
        </nav>

        <header className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <TopicIconBadge kind={post.icon} tone={post.tone} />
            <span className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-accent">
              {post.category}
            </span>
            <span aria-hidden="true" className="text-ink-faint">
              ·
            </span>
            <time dateTime={post.publishedAt} className="font-mono text-xs text-ink-faint">
              {post.publishedAt}
            </time>
            <span aria-hidden="true" className="text-ink-faint">
              ·
            </span>
            <span className="font-mono text-xs text-ink-faint">{post.readMinutes} min read</span>
          </div>

          <h1 className="brand-editorial text-3xl leading-tight text-ink sm:text-4xl">
            {post.title}
          </h1>
          <p className="text-base leading-relaxed text-ink-muted sm:text-lg">{post.summary}</p>
        </header>

        {/* Crisp ArtCraft Vector Hero Cover */}
        <figure className="mt-7 overflow-hidden rounded-2xl border border-border-subtle bg-[#080C12]">
          <div className="relative mx-auto h-[clamp(11.5rem,28vw,17.5rem)] w-full">
            <Image
              src={`/images/stock/stock-${post.stockSlug}.webp`}
              alt={post.coverAlt}
              fill
              priority
              sizes="(max-width: 896px) 100vw, 896px"
              className="object-contain p-2"
            />
          </div>
        </figure>

        {/* 3-Second Scannable Key Takeaways */}
        <section
          aria-labelledby="key-takeaways"
          className="mt-8 rounded-2xl border border-accent/35 bg-surface p-5 sm:p-6"
        >
          <h2
            id="key-takeaways"
            className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-accent"
          >
            Key takeaways
          </h2>
          <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-ink">
            {post.keyTakeaways.map((point) => (
              <li key={point} className="flex gap-2.5">
                <span aria-hidden="true" className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-ok" />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Main Sections */}
        <div className="mt-10 space-y-10">
          {post.sections.map((section, sectionIdx) => (
            <section key={section.id} id={section.id} className="space-y-4">
              <h2 className="brand-editorial text-2xl text-ink">{section.heading}</h2>

              {section.paragraphs.map((p) => (
                <p key={p} className="text-base leading-7 text-ink-muted">
                  {p}
                </p>
              ))}

              {section.table && (
                <div className="overflow-x-auto rounded-xl border border-border-subtle bg-surface">
                  <table className="w-full min-w-[34rem] border-collapse text-left text-sm">
                    <thead className="border-b border-border-subtle bg-surface-subtle font-mono text-xs uppercase tracking-wider text-ink-faint">
                      <tr>
                        {section.table.headers.map((h) => (
                          <th key={h} className="px-4 py-3 font-semibold">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-subtle">
                      {section.table.rows.map((row) => (
                        <tr key={row[0]} className="hover:bg-surface-subtle/50">
                          {row.map((cell, ci) => (
                            <td
                              key={cell}
                              className={`px-4 py-3 ${ci === 0 ? "font-semibold text-ink" : "text-ink-muted"}`}
                            >
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {section.bullets && (
                <ul className="space-y-2.5 rounded-xl border border-border-subtle bg-surface p-5 text-sm leading-6 text-ink-muted">
                  {section.bullets.map((b) => (
                    <li key={b} className="flex gap-2.5">
                      <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              )}

              {section.steps && (
                <ol className="space-y-3">
                  {section.steps.map((st, idx) => (
                    <li
                      key={st.name}
                      className="rounded-xl border border-border-subtle bg-surface p-4 sm:p-5"
                    >
                      <div className="flex items-start gap-3">
                        <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-accent/40 bg-accent-wash font-mono text-xs font-semibold text-accent">
                          {idx + 1}
                        </span>
                        <div>
                          <h3 className="text-base font-semibold text-ink">{st.name}</h3>
                          <p className="mt-1 text-sm leading-6 text-ink-muted">{st.text}</p>
                        </div>
                      </div>
                    </li>
                  ))}
                </ol>
              )}

              {/* Embed theme-aware inline SVG diagram after the first section */}
              {sectionIdx === 0 && post.diagramId && (
                <EditorialDiagram id={post.diagramId} caption={post.diagramCaption} />
              )}
            </section>
          ))}
        </div>

        {/* Contextual Tool / Workbench CTA */}
        <aside className="tech-hero-glow mt-12 rounded-2xl border border-accent/40 p-6 sm:p-8">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
            {post.toolCta.eyebrow}
          </p>
          <h2 className="brand-editorial mt-2 text-2xl text-ink">{post.toolCta.title}</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-muted">
            {post.toolCta.description}
          </p>
          <div className="mt-5">
            <Link
              href={post.toolCta.href}
              className="inline-flex min-h-11 items-center rounded-lg bg-highlight px-5 py-2.5 text-sm font-semibold text-ink-on-highlight transition hover:opacity-90"
            >
              {post.toolCta.label}
            </Link>
          </div>
        </aside>

        {/* FAQ Section */}
        {post.faqs.length > 0 && (
          <section aria-labelledby="article-faqs" className="mt-12 space-y-4">
            <h2 id="article-faqs" className="brand-editorial text-2xl text-ink">
              Frequently asked questions
            </h2>
            <div className="divide-y divide-border-subtle overflow-hidden rounded-2xl border border-border-subtle bg-surface">
              {post.faqs.map((faq) => (
                <details key={faq.question} className="group p-5" open>
                  <summary className="cursor-pointer list-none font-semibold text-ink">
                    {faq.question}
                  </summary>
                  <p className="mt-2.5 text-sm leading-6 text-ink-muted">{faq.answer}</p>
                </details>
              ))}
            </div>
          </section>
        )}

        {/* Related Reading */}
        <nav
          aria-label="Related guides and tools"
          className="mt-12 border-t border-border-subtle pt-8"
        >
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-ink-faint">
            Continue exploring
          </p>
          <ul className="mt-3 flex flex-wrap gap-3">
            {post.relatedLinks.map((rl) => (
              <li key={rl.href}>
                <Link
                  href={rl.href}
                  className="inline-flex min-h-10 items-center rounded-lg border border-border-subtle bg-surface px-4 py-2 text-sm text-accent transition hover:border-accent hover:text-accent-strong"
                >
                  {rl.label} →
                </Link>
              </li>
            ))}
            <li>
              <Link
                href="/blog/sets"
                className="inline-flex min-h-10 items-center rounded-lg border border-border-subtle bg-surface px-4 py-2 text-sm text-accent transition hover:border-accent hover:text-accent-strong"
              >
                Booster Set Hit Dossiers →
              </Link>
            </li>
            <li>
              <Link
                href="/blog/authentication"
                className="inline-flex min-h-10 items-center rounded-lg border border-border-subtle bg-surface px-4 py-2 text-sm text-accent transition hover:border-accent hover:text-accent-strong"
              >
                Multi-Game Fake Detection →
              </Link>
            </li>
          </ul>
        </nav>
      </article>
    </main>
  );
}

function ResearchArticleView({ article }: { article: BlogArticle }) {
  const articleUrl = `${PUBLIC_ORIGIN}/blog/${article.slug}`;
  const plate = BLOG_PLATES[article.heroPlateId];
  const relatedSets = (article.relatedSetSlugs ?? [])
    .map((s) => getBoosterSetBySlug(s))
    .filter((s): s is NonNullable<typeof s> => Boolean(s));
  const relatedManuals = (article.relatedAuthGames ?? [])
    .map((g) => getAuthenticationManual(g))
    .filter((m): m is NonNullable<typeof m> => Boolean(m));

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: PUBLIC_ORIGIN },
      { "@type": "ListItem", position: 2, name: "Blog", item: `${PUBLIC_ORIGIN}/blog` },
      { "@type": "ListItem", position: 3, name: article.title, item: articleUrl },
    ],
  };

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: article.title,
    description: article.excerpt,
    datePublished: article.publishedOn,
    dateModified: article.reviewedOn,
    mainEntityOfPage: articleUrl,
    url: articleUrl,
    articleSection: article.categoryLabel,
    author: { "@type": "Organization", name: "Cambridge TCG", url: PUBLIC_ORIGIN },
    publisher: {
      "@type": "Organization",
      name: "Cambridge TCG",
      url: PUBLIC_ORIGIN,
      logo: { "@type": "ImageObject", url: `${PUBLIC_ORIGIN}/icon-512.png` },
    },
  };

  const faqJsonLd =
    article.faqs.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: article.faqs.map((faq) => ({
            "@type": "Question",
            name: faq.question,
            acceptedAnswer: { "@type": "Answer", text: faq.answer },
          })),
        }
      : null;

  return (
    <PageLayout width="reading" className="space-y-10">
      <JsonLd data={breadcrumbJsonLd} />
      <JsonLd data={articleJsonLd} />
      {faqJsonLd && <JsonLd data={faqJsonLd} />}
      <Audience kind="consumer" contexts={["blog", article.category, article.gameSlug]} />

      <header className="space-y-5 border-b border-border-subtle pb-8">
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs uppercase tracking-wider">
          <Link href="/blog" className="text-ink-faint hover:text-accent">
            ← Blog Hub
          </Link>
          <span aria-hidden="true" className="text-ink-faint">
            /
          </span>
          <span className="rounded border border-border-subtle bg-surface px-2 py-0.5 text-accent">
            {article.categoryLabel}
          </span>
          <span className="text-ink-faint">{article.gameLabel}</span>
          <span aria-hidden="true" className="text-ink-faint">
            ·
          </span>
          <span className="text-ink-faint">{article.readingMinutes} min read</span>
        </div>

        <h1 className="brand-editorial text-3xl leading-tight text-ink sm:text-4xl">
          {article.title}
        </h1>
        <p className="text-base leading-relaxed text-ink-muted sm:text-lg">{article.subtitle}</p>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Provenance
            kind="snapshot"
            by={`Published ${article.publishedOn} · Reviewed ${article.reviewedOn}`}
          />
          <Link
            href="/blog/studio"
            className="font-mono text-xs font-semibold text-accent underline underline-offset-4 hover:text-accent-strong"
          >
            Remix in Content Studio →
          </Link>
        </div>

        {plate && (
          <figure className="overflow-hidden rounded-xl border border-border-subtle bg-surface">
            <div className="relative aspect-[16/9] w-full bg-page">
              <Image
                src={plate.src}
                alt={plate.alt}
                fill
                priority
                sizes="(max-width: 768px) 100vw, 760px"
                className="object-cover"
              />
            </div>
            <figcaption className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 font-mono text-[11px] text-ink-faint">
              <span>{plate.caption}</span>
              <span>{plate.credit}</span>
            </figcaption>
          </figure>
        )}
      </header>

      {/* Key Takeaways Box */}
      <section
        aria-labelledby="takeaways-heading"
        className="space-y-3 rounded-xl border border-accent/40 bg-surface p-5 sm:p-6"
      >
        <h2
          id="takeaways-heading"
          className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-accent"
        >
          KEY COLLECTOR TAKEAWAYS
        </h2>
        <ul className="space-y-2 text-sm leading-6 text-ink">
          {article.keyTakeaways.map((point) => (
            <li key={point} className="flex gap-2.5">
              <span className="mt-0.5 text-accent" aria-hidden="true">
                ▸
              </span>
              <span>{point}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Jump-to-section TOC */}
      <nav
        aria-label="Article sections"
        className="rounded-lg border border-border-subtle bg-surface-subtle p-4"
      >
        <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-faint">
          In this article
        </p>
        <ol className="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-sm">
          {article.sections.map((section, idx) => (
            <li key={section.id}>
              <a
                href={`#${section.id}`}
                className="text-accent underline underline-offset-4 hover:text-accent-strong"
              >
                {String(idx + 1).padStart(2, "0")}. {section.heading}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      {/* Main Article Body */}
      <article className="space-y-10">
        {article.sections.map((section) => (
          <section key={section.id} id={section.id} className="scroll-mt-24 space-y-4">
            <h2 className="font-display text-2xl font-semibold text-ink">{section.heading}</h2>
            {section.paragraphs.map((para) => (
              <p key={para.slice(0, 48)} className="text-base leading-7 text-ink-muted">
                {para}
              </p>
            ))}
            {section.bullets && (
              <ul className="space-y-2.5 rounded-lg border border-border-subtle bg-surface p-4 text-sm leading-6 text-ink">
                {section.bullets.map((bullet) => (
                  <li key={bullet.slice(0, 48)} className="flex gap-2.5">
                    <span className="text-accent" aria-hidden="true">
                      ·
                    </span>
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            )}
            {section.callout && (
              <aside
                className={`rounded-xl border p-4 text-sm leading-6 sm:p-5 ${
                  section.callout.tone === "warning"
                    ? "border-warning/60 bg-surface-subtle text-ink"
                    : "border-accent/40 bg-surface text-ink"
                }`}
              >
                <p
                  className={`font-mono text-xs font-semibold uppercase tracking-wider ${
                    section.callout.tone === "warning" ? "text-warning" : "text-accent"
                  }`}
                >
                  {section.callout.title}
                </p>
                <p className="mt-1.5 text-ink-muted">{section.callout.body}</p>
              </aside>
            )}
            {section.diagram && <ForensicDiagram kind={section.diagram} />}
          </section>
        ))}
      </article>

      {/* Related Set Dossiers & Authentication Manuals */}
      {(relatedSets.length > 0 || relatedManuals.length > 0) && (
        <section className="space-y-4 border-t border-border-subtle pt-8">
          <h2 className="font-display text-xl font-semibold text-ink">
            Connected Dossiers &amp; Field Manuals
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {relatedSets.map((set) => (
              <Link
                key={set.slug}
                href={`/blog/sets/${set.slug}`}
                className="rounded-lg border border-border-subtle bg-surface p-4 transition hover:border-accent"
              >
                <p className="font-mono text-[10px] uppercase tracking-wider text-accent">
                  SET DOSSIER · {set.setCode}
                </p>
                <p className="mt-1 text-sm font-semibold text-ink">{set.title}</p>
              </Link>
            ))}
            {relatedManuals.map((manual) => (
              <Link
                key={manual.gameSlug}
                href={`/blog/authentication/${manual.gameSlug}`}
                className="rounded-lg border border-border-subtle bg-surface p-4 transition hover:border-accent"
              >
                <p className="font-mono text-[10px] uppercase tracking-wider text-ok">
                  FAKE DETECTION · {manual.gameName}
                </p>
                <p className="mt-1 text-sm font-semibold text-ink">{manual.headline}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* FAQ Section */}
      {article.faqs.length > 0 && (
        <section
          aria-labelledby="article-faq-heading"
          className="space-y-4 border-t border-border-subtle pt-8"
        >
          <h2 id="article-faq-heading" className="font-display text-xl font-semibold text-ink">
            Frequently Asked Questions
          </h2>
          <dl className="space-y-3">
            {article.faqs.map((faq) => (
              <div
                key={faq.question}
                className="space-y-1.5 rounded-lg border border-border-subtle bg-surface p-4"
              >
                <dt className="text-sm font-semibold text-ink">{faq.question}</dt>
                <dd className="text-sm leading-6 text-ink-muted">{faq.answer}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {/* Related Links Footer */}
      <nav
        aria-label="Further reading"
        className="flex flex-wrap gap-3 border-t border-border-subtle pt-6 text-sm"
      >
        {article.relatedLinks.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="rounded-lg border border-border-subtle bg-surface px-3.5 py-2 text-accent transition hover:border-accent"
          >
            {item.label} →
          </Link>
        ))}
      </nav>
    </PageLayout>
  );
}

export default async function BlogArticlePage({ params }: Props) {
  const { slug } = await params;

  const post = getBlogPost(slug);
  if (post) return <PlaybookArticleView post={post} />;

  const article = getBlogArticleBySlug(slug);
  if (article) return <ResearchArticleView article={article} />;

  notFound();
}
