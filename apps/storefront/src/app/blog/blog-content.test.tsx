import { existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import {
  AUTHENTICATION_MANUALS,
  AUTHENTICATION_TOOLKIT,
  BLOG_ARTICLES,
  BLOG_CATEGORIES,
  BLOG_PLATES,
  BOOSTER_SET_DOSSIERS,
  SCAM_FAMILY_META,
  SCAM_VECTORS,
  SLAB_SECURITY_PROFILES,
  generateStudioBundle,
  getAuthenticationManual,
  getBlogArticleBySlug,
  getBoosterSetBySlug,
  getScamsByFamily,
  listStudioTargets,
  renderStudioCardSvg,
  type ScamFamily,
  type StudioAspect,
  type StudioMode,
  type StudioTheme,
} from "@/lib/blog";
import { PULLS_SNAPSHOT } from "@/lib/pulls/pull-rates";
import { BLOG_POSTS } from "@/content/blog/posts";

vi.mock("next/image", () => ({
  default: ({
    src,
    alt,
  }: {
    src: string;
    alt: string;
  }) => createElement("img", { src, alt }),
}));

vi.mock("@/lib/cards/gallery", () => ({
  getGalleryPieces: vi.fn(async () => []),
}));

vi.mock("@/lib/ui/Provenance", () => ({
  Provenance: ({ kind, by }: { kind: string; by?: string }) =>
    createElement("span", { "data-provenance": kind }, `${kind}${by ? ` · ${by}` : ""}`),
}));

const STOREFRONT_ROOT = process.cwd();
const APP_ROOT = join(STOREFRONT_ROOT, "src/app");
const PUBLIC_ROOT = join(STOREFRONT_ROOT, "public");

function discoverAppRoutes(dir: string, prefix = ""): string[] {
  const routes: string[] = [];
  const entries = readdirSync(dir);
  if (entries.includes("page.tsx") || entries.includes("page.ts")) {
    routes.push(prefix || "/");
  }
  for (const entry of entries) {
    if (entry.startsWith("_") || entry === "api" || entry === ".well-known") continue;
    const full = join(dir, entry);
    if (!statSync(full).isDirectory()) continue;
    const seg = entry.startsWith("(") && entry.endsWith(")") ? "" : `/${entry}`;
    routes.push(...discoverAppRoutes(full, `${prefix}${seg}`));
  }
  return routes;
}

function resolvesInternalRoute(href: string, routes: readonly string[]): boolean {
  const clean = href.split("#")[0].split("?")[0].replace(/\/+$/, "") || "/";
  if (routes.includes(clean)) return true;
  for (const route of routes) {
    if (!route.includes("[")) continue;
    const regex = new RegExp(`^${route.replace(/\[[^\]]+\]/g, "[^/]+")}$`);
    if (regex.test(clean)) return true;
  }
  return false;
}

describe("blog data integrity — articles, sets, authentication, scams & visual plates", () => {
  const appRoutes = discoverAppRoutes(APP_ROOT);
  const validPullSlugs = new Set(PULLS_SNAPSHOT.games.map((g) => g.slug));

  it("has all bespoke /images/blog/*.jpg editorial plates present and non-empty on disk", () => {
    const plates = Object.values(BLOG_PLATES);
    expect(plates).toHaveLength(4);
    for (const plate of plates) {
      expect(plate.src).toMatch(/^\/images\/blog\/[a-z0-9-]+\.jpg$/);
      const diskPath = join(PUBLIC_ROOT, plate.src);
      expect(existsSync(diskPath), `Missing plate on disk: ${plate.src}`).toBe(true);
      expect(statSync(diskPath).size).toBeGreaterThan(10_000);
      expect(plate.alt.length).toBeGreaterThan(10);
      expect(plate.credit.length).toBeGreaterThan(5);
    }
  });

  it("verifies all 8 blog articles, cross-references, and internal link targets", () => {
    expect(BLOG_ARTICLES).toHaveLength(8);
    expect(BLOG_CATEGORIES.length).toBeGreaterThanOrEqual(5);

    const slugs = new Set<string>();
    for (const article of BLOG_ARTICLES) {
      expect(slugs.has(article.slug)).toBe(false);
      slugs.add(article.slug);
      expect(getBlogArticleBySlug(article.slug)).toBe(article);
      expect(BLOG_PLATES[article.heroPlateId], `Unknown plate for ${article.slug}`).toBeDefined();
      expect(article.keyTakeaways.length).toBeGreaterThanOrEqual(3);
      expect(article.sections.length).toBeGreaterThanOrEqual(3);
      expect(article.faqs.length).toBeGreaterThanOrEqual(1);
      expect(article.relatedLinks.length).toBeGreaterThanOrEqual(2);

      for (const setSlug of article.relatedSetSlugs ?? []) {
        expect(getBoosterSetBySlug(setSlug), `Unknown set ${setSlug} on ${article.slug}`).toBeDefined();
      }
      for (const gameSlug of article.relatedAuthGames ?? []) {
        expect(
          getAuthenticationManual(gameSlug),
          `Unknown auth game ${gameSlug} on ${article.slug}`,
        ).toBeDefined();
      }
      for (const link of article.relatedLinks) {
        expect(
          resolvesInternalRoute(link.href, appRoutes),
          `Broken internal link ${link.href} on article ${article.slug}`,
        ).toBe(true);
      }
    }
    const totalSlugs = BLOG_POSTS.length + BLOG_ARTICLES.length;
    expect(totalSlugs).toBe(16);
    for (const post of BLOG_POSTS) {
      expect(slugs.has(post.slug), `Slug collision with playbook: ${post.slug}`).toBe(false);
      slugs.add(post.slug);
      expect(
        resolvesInternalRoute(post.toolCta.href, appRoutes),
        `Broken toolCta link ${post.toolCta.href} on playbook ${post.slug}`,
      ).toBe(true);
      for (const link of post.relatedLinks) {
        expect(
          resolvesInternalRoute(link.href, appRoutes),
          `Broken internal link ${link.href} on playbook ${post.slug}`,
        ).toBe(true);
      }
    }
  });

  it("verifies all 8 booster set dossiers, hit card images, attributions, and pullsSlug links", () => {
    expect(BOOSTER_SET_DOSSIERS).toHaveLength(8);

    const slugs = new Set<string>();
    for (const dossier of BOOSTER_SET_DOSSIERS) {
      expect(slugs.has(dossier.slug)).toBe(false);
      slugs.add(dossier.slug);
      expect(getBoosterSetBySlug(dossier.slug)).toBe(dossier);
      expect(BLOG_PLATES[dossier.heroPlateId]).toBeDefined();
      expect(validPullSlugs.has(dossier.pullsSlug), `Invalid pullsSlug ${dossier.pullsSlug}`).toBe(true);
      expect(dossier.hitCards.length).toBeGreaterThanOrEqual(2);
      expect(dossier.pullRates.length).toBeGreaterThanOrEqual(3);
      expect(dossier.expertKnowledge.length).toBeGreaterThanOrEqual(2);
      expect(dossier.printAndQcNotes.length).toBeGreaterThanOrEqual(2);

      for (const hit of dossier.hitCards) {
        expect(hit.attribution.length).toBeGreaterThan(5);
        expect(hit.pullNote.length).toBeGreaterThan(10);
        expect(hit.expertNote.length).toBeGreaterThan(10);
        if (hit.imageUrl?.startsWith("/")) {
          const diskPath = join(PUBLIC_ROOT, hit.imageUrl);
          expect(existsSync(diskPath), `Missing local card image: ${hit.imageUrl}`).toBe(true);
        } else if (hit.imageUrl) {
          expect(hit.imageUrl).toMatch(/^https:\/\/ctcg-card-images\.s3\.us-east-1\.amazonaws\.com\//);
        }
      }

      for (const articleSlug of dossier.relatedArticleSlugs) {
        expect(
          getBlogArticleBySlug(articleSlug),
          `Broken relatedArticleSlug ${articleSlug} on set ${dossier.slug}`,
        ).toBeDefined();
      }
    }
  });

  it("verifies all 6 game authentication manuals, decisive checks, false-positive guards, and toolkit", () => {
    expect(AUTHENTICATION_MANUALS).toHaveLength(6);
    expect(AUTHENTICATION_TOOLKIT).toHaveLength(4);
    expect(AUTHENTICATION_MANUALS.map((m) => m.gameSlug)).toEqual([
      "pokemon",
      "one-piece",
      "magic",
      "yu-gi-oh",
      "lorcana",
      "dragon-ball",
    ]);

    for (const manual of AUTHENTICATION_MANUALS) {
      expect(getAuthenticationManual(manual.gameSlug)).toBe(manual);
      expect(BLOG_PLATES[manual.heroPlateId]).toBeDefined();
      expect(manual.checks.length).toBeGreaterThanOrEqual(3);
      expect(manual.checks.some((c) => c.severity === "decisive")).toBe(true);
      expect(manual.eraAndRegionalNotes.length).toBeGreaterThanOrEqual(2);

      for (const check of manual.checks) {
        expect(check.howToInspect.length).toBeGreaterThan(10);
        expect(check.genuineSignature.length).toBeGreaterThan(10);
        expect(check.counterfeitTell.length).toBeGreaterThan(10);
        expect(check.falsePositiveCaveat.length).toBeGreaterThan(10);
      }

      for (const setSlug of manual.relatedSetSlugs) {
        expect(getBoosterSetBySlug(setSlug)).toBeDefined();
      }
      for (const articleSlug of manual.relatedArticleSlugs) {
        expect(getBlogArticleBySlug(articleSlug)).toBeDefined();
      }
    }
  });

  it("verifies all 12 scam taxonomy vectors across 4 families and 4 grader slab security profiles", () => {
    expect(SCAM_VECTORS).toHaveLength(12);
    expect(SLAB_SECURITY_PROFILES).toHaveLength(4);

    const families: ScamFamily[] = [
      "fake-slabs",
      "counterfeit-cards",
      "modified-cards",
      "sealed-and-market",
    ];
    for (const family of families) {
      expect(SCAM_FAMILY_META[family]).toBeDefined();
      expect(getScamsByFamily(family).length).toBeGreaterThanOrEqual(2);
    }

    const ids = new Set<string>();
    for (const vector of SCAM_VECTORS) {
      expect(ids.has(vector.id)).toBe(false);
      ids.add(vector.id);
      expect(vector.redFlags.length).toBeGreaterThanOrEqual(3);
      expect(vector.verificationSteps.length).toBeGreaterThanOrEqual(2);
      expect(vector.buyerAndSellerDefense.length).toBeGreaterThan(20);
    }

    for (const profile of SLAB_SECURITY_PROFILES) {
      expect(profile.certLookupUrl).toMatch(/^https:\/\//);
      expect(profile.labelSecurity.length).toBeGreaterThanOrEqual(2);
      expect(profile.caseAndWeldChecks.length).toBeGreaterThanOrEqual(2);
    }
  });

  it("generates complete multi-channel bundles and clean vector SVGs across all Content Creation Studio modes", () => {
    const modes: readonly [StudioMode, number][] = [
      ["set-hits", BOOSTER_SET_DOSSIERS.length],
      ["fake-check", AUTHENTICATION_MANUALS.length],
      ["scam-alert", SCAM_VECTORS.length],
      ["pull-reality", PULLS_SNAPSHOT.games.length],
    ];
    const aspects: readonly StudioAspect[] = ["16x9", "4x5", "9x16"];
    const themes: readonly StudioTheme[] = ["dark", "light"];

    for (const [mode, expectedCount] of modes) {
      const targets = listStudioTargets(mode);
      expect(targets).toHaveLength(expectedCount);

      for (const target of targets) {
        const bundle = generateStudioBundle(mode, target.id);
        expect(bundle.mode).toBe(mode);
        expect(bundle.targetId).toBe(target.id);
        expect(bundle.markdown).toContain("---\n");
        expect(bundle.threadPosts.length).toBeGreaterThanOrEqual(3);
        expect(bundle.videoScript).toContain("[0:00-");
        expect(bundle.digest.length).toBeGreaterThan(80);
        expect(
          resolvesInternalRoute(bundle.graphic.sourceUrlPath, appRoutes),
          `Invalid Studio sourceUrlPath ${bundle.graphic.sourceUrlPath}`,
        ).toBe(true);
      }

      // Exercise all aspect + theme SVG renders for the first target of each mode
      const firstBundle = generateStudioBundle(mode, targets[0].id);
      for (const aspect of aspects) {
        for (const theme of themes) {
          const svg = renderStudioCardSvg(firstBundle.graphic, aspect, theme);
          expect(svg).toContain('<?xml version="1.0" encoding="UTF-8"?>');
          expect(svg).toContain("<svg ");
          expect(svg).toContain("</svg>");
          expect(svg).toContain("CAMBRIDGETCG.COM");
          // Pure Cambridge vector layout only — never embed third-party images
          expect(svg).not.toMatch(/<image\b|<img\b/i);
        }
      }
    }
  });
});

describe("blog pages SSR rendering smoke tests", () => {
  it("renders /blog hub with all four pillars, visual hit strip, and archive filters", async () => {
    const { default: BlogHubPage } = await import("./page");
    const html = renderToStaticMarkup(createElement(BlogHubPage));

    expect(html).toContain("TCG Research Blog");
    expect(html).toContain('href="/blog/sets"');
    expect(html).toContain('href="/blog/authentication"');
    expect(html).toContain('href="/blog/scams"');
    expect(html).toContain('href="/blog/studio"');
    expect(html).toContain("EDITORIAL RESEARCH ARCHIVE");
    expect(html).toContain(BLOG_ARTICLES[0].title);
  });

  it("renders /blog/[slug] article with hero plate, key takeaways, forensic diagram, and FAQs", async () => {
    const {
      default: BlogArticlePage,
      generateMetadata,
      generateStaticParams,
    } = await import("./[slug]/page");

    expect(generateStaticParams()).toHaveLength(BLOG_POSTS.length + BLOG_ARTICLES.length);

    const slug = "mtg-green-dot-test-t-test-rebacks";
    const meta = await generateMetadata({ params: Promise.resolve({ slug }) });
    expect(meta.alternates).toEqual({ canonical: `https://cambridgetcg.com/blog/${slug}` });

    const element = await BlogArticlePage({ params: Promise.resolve({ slug }) });
    const html = renderToStaticMarkup(element);
    expect(html).toContain("KEY COLLECTOR TAKEAWAYS");
    expect(html).toContain("FORENSIC DIAGRAM 02");
    expect(html).toContain("Frequently Asked Questions");
    expect(html).toContain('href="/blog/studio"');
  });

  it("renders /blog/sets index and /blog/sets/[slug] booster set dossier", async () => {
    const { default: BoosterSetsIndexPage } = await import("./sets/page");
    const indexHtml = renderToStaticMarkup(createElement(BoosterSetsIndexPage));
    expect(indexHtml).toContain("Booster Set Hits");
    expect(indexHtml).toContain('href="/blog/sets/pokemon-evolving-skies"');
    expect(indexHtml).toContain('href="/blog/sets/one-piece-booster-architecture"');

    const {
      default: BoosterSetDossierPage,
      generateMetadata,
      generateStaticParams,
    } = await import("./sets/[slug]/page");

    expect(generateStaticParams()).toHaveLength(BOOSTER_SET_DOSSIERS.length);

    const slug = "pokemon-evolving-skies";
    const meta = await generateMetadata({ params: Promise.resolve({ slug }) });
    expect(meta.alternates).toEqual({ canonical: `https://cambridgetcg.com/blog/sets/${slug}` });

    const element = await BoosterSetDossierPage({ params: Promise.resolve({ slug }) });
    const html = renderToStaticMarkup(element);
    expect(html).toContain("SECTION 01");
    expect(html).toContain("SECTION 03");
    expect(html).toContain("Counterfeit &amp; Sealed Scam Advisory");
    expect(html).toContain('href="/blog/authentication/pokemon"');
  });

  it("renders /blog/authentication hub and /blog/authentication/[game] field manual", async () => {
    const { default: AuthenticationHubPage } = await import("./authentication/page");
    const hubHtml = renderToStaticMarkup(createElement(AuthenticationHubPage));
    expect(hubHtml).toContain("Multi-Game Fake Detection");
    expect(hubHtml).toContain("Non-Destructive Fake &amp; Scam Triage Checklist");
    expect(hubHtml).toContain('href="/blog/authentication/pokemon"');
    expect(hubHtml).toContain('href="/blog/authentication/dragon-ball"');

    const {
      default: GameAuthenticationManualPage,
      generateMetadata,
      generateStaticParams,
    } = await import("./authentication/[game]/page");

    expect(generateStaticParams()).toHaveLength(AUTHENTICATION_MANUALS.length);

    const game = "one-piece";
    const meta = await generateMetadata({ params: Promise.resolve({ game }) });
    expect(meta.alternates).toEqual({
      canonical: `https://cambridgetcg.com/blog/authentication/${game}`,
    });

    const element = await GameAuthenticationManualPage({ params: Promise.resolve({ game }) });
    const html = renderToStaticMarkup(element);
    expect(html).toContain("PHYSICAL BASELINE SPECIFICATIONS");
    expect(html).toContain("False-Positive Guard:");
    expect(html).toContain("ERA &amp; REGIONAL PRINT CAVEATS");
  });

  it("renders /blog/scams forensics encyclopedia with 4-grader slab matrix and 12 scam vectors", async () => {
    const { default: ScamsForensicsPage } = await import("./scams/page");
    const html = renderToStaticMarkup(createElement(ScamsForensicsPage));

    expect(html).toContain("TCG Scam Forensics");
    expect(html).toContain("SLAB AUTHENTICATION MATRIX");
    expect(html).toContain("PSA");
    expect(html).toContain("BGS (Beckett)");
    expect(html).toContain("CGC Cards");
    expect(html).toContain("TAG");
    expect(html).toContain("FORENSIC DIAGRAM 03");
    expect(html).toContain("FORENSIC DIAGRAM 04");
    for (const scam of SCAM_VECTORS) {
      expect(html).toContain(`id="${scam.id}"`);
    }
  });

  it("renders /blog/studio Content Creation Studio with query-param mode & target preselection", async () => {
    const { default: ContentStudioPage } = await import("./studio/page");
    const element = await ContentStudioPage({
      searchParams: Promise.resolve({ mode: "fake-check", target: "magic" }),
    });
    const html = renderToStaticMarkup(element);

    expect(html).toContain("TCG Content Creation Studio");
    expect(html).toContain("STEP 01 · SELECT AUDITED SOURCE MODULE");
    expect(html).toContain("STEP 02 · MULTI-CHANNEL EDITORIAL DRAFTER");
    expect(html).toContain("STEP 03 · EXPORTABLE SOCIAL &amp; BLOG GRAPHIC");
    expect(html).toContain("CONTENT RIGHTS &amp; SUBSTRATE HONESTY");
    expect(html).toContain("Magic: The Gathering");
  });
});
