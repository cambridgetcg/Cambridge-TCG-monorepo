import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { BLOG_POSTS } from "@/content/blog/posts";
import { BLOG_ARTICLES, BLOG_PLATES } from "@/lib/blog";
import BlogIndexPage, { metadata as blogIndexMeta } from "./page";
import BlogArticlePage, { generateMetadata, generateStaticParams } from "./[slug]/page";

vi.mock("@/lib/ui/Provenance", () => ({
  Provenance: ({ kind, by }: { kind: string; by?: string }) =>
    createElement("span", { "data-provenance": kind }, `${kind}${by ? ` · ${by}` : ""}`),
}));

describe("/blog unified 16-article editorial hub & playbooks", () => {
  it("enforces zero slug collisions across all 8 playbooks and 8 forensic essays", () => {
    const playbookSlugs = BLOG_POSTS.map((p) => p.slug);
    const researchSlugs = BLOG_ARTICLES.map((a) => a.slug);
    const allSlugs = [...playbookSlugs, ...researchSlugs];
    expect(playbookSlugs).toHaveLength(8);
    expect(researchSlugs).toHaveLength(8);
    expect(new Set(allSlugs).size).toBe(16);
  });

  it("renders all 16 articles, 4 specialist hubs, interactive topic filter toolbar, and structured JSON-LD", () => {
    const html = renderToStaticMarkup(<BlogIndexPage />);
    const total = BLOG_POSTS.length + BLOG_ARTICLES.length;

    expect(html).toContain("TCG Research Blog");
    expect(html).toContain("Honest trading card playbooks");
    expect(html).toContain(`All topics (${total})`);
    expect(html).toContain('"@type":"Blog"');
    expect(html).toContain('"@type":"ItemList"');
    expect(html).toContain('"@type":"BreadcrumbList"');

    for (const hubHref of ["/blog/sets", "/blog/authentication", "/blog/scams", "/blog/studio"]) {
      expect(html).toContain(`href="${hubHref}"`);
    }

    for (const post of BLOG_POSTS) {
      expect(html).toContain(`href="/blog/${post.slug}"`);
      expect(html).toContain(`stock-${post.stockSlug}.webp`);
    }

    for (const article of BLOG_ARTICLES) {
      expect(html).toContain(`href="/blog/${article.slug}"`);
      const plate = BLOG_PLATES[article.heroPlateId];
      expect(plate).toBeDefined();
      const plateFilename = plate.src.split("/").pop()!;
      expect(html).toContain(plateFilename);
    }

    expect(blogIndexMeta.alternates).toEqual({ canonical: "https://cambridgetcg.com/blog" });
  });

  it("generates static params and renders all 16 articles cleanly with proper OG cards, JSON-LD, and diagrams", async () => {
    const params = generateStaticParams();
    expect(params).toHaveLength(BLOG_POSTS.length + BLOG_ARTICLES.length);

    for (const post of BLOG_POSTS) {
      const meta = await generateMetadata({ params: Promise.resolve({ slug: post.slug }) });
      expect(meta.alternates?.canonical).toBe(`https://cambridgetcg.com/blog/${post.slug}`);
      const ogImages = meta.openGraph?.images;
      expect(JSON.stringify(ogImages)).toContain(`og-${post.stockSlug}.jpg`);

      const html = renderToStaticMarkup(
        await BlogArticlePage({ params: Promise.resolve({ slug: post.slug }) }),
      );
      expect(html).toContain(post.shortTitle.split(" ")[0]);
      expect(html).toContain('"@type":"BlogPosting"');
      expect(html).toContain('"@type":"BreadcrumbList"');
      expect(html).toContain('"@type":"FAQPage"');
      expect(html).toContain(`href="${post.toolCta.href}"`);
      if (post.diagramId) {
        expect(html).toContain('role="img"');
        expect(html).toContain("<title");
        expect(html).toContain("<desc");
      }
    }

    for (const article of BLOG_ARTICLES) {
      const meta = await generateMetadata({ params: Promise.resolve({ slug: article.slug }) });
      expect(meta.alternates?.canonical).toBe(`https://cambridgetcg.com/blog/${article.slug}`);

      const html = renderToStaticMarkup(
        await BlogArticlePage({ params: Promise.resolve({ slug: article.slug }) }),
      );
      expect(html).toContain('"@type":"BlogPosting"');
      expect(html).toContain('"@type":"BreadcrumbList"');
      expect(html).toContain('"@type":"FAQPage"');
      expect(html).toContain("KEY COLLECTOR TAKEAWAYS");
      expect(html).toContain('href="/blog/studio"');
    }
  });
});
