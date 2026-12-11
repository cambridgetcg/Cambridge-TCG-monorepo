import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { BLOG_POSTS } from "@/content/blog/posts";

const APP_ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const STOCK_MASTERS_DIR = join(APP_ROOT, "marketing/stock/masters");
const LANDING_MASTERS_DIR = join(APP_ROOT, "marketing/landing/masters");
const SOCIAL_PACK_DIR = join(APP_ROOT, "marketing/social/packs");
const PUBLIC_STOCK_DIR = join(APP_ROOT, "public/images/stock");

const EXPECTED_STOCK_SLUGS = [
  "blog-japan-import-vat",
  "blog-psa-cgc-uk-grading",
  "blog-seller-fees-margin",
  "blog-jp-en-pull-rates",
  "blog-counterfeit-resealed",
  "blog-hypergeometric-mulligan",
  "blog-cross-market-fx-lag",
  "blog-open-sku-agentic-catalog",
  "guide-read-a-card",
  "guide-buying-cards",
  "guide-condition-grading",
  "guide-condition-checklist",
  "guide-from-japan",
  "guide-how-to-play-op",
  "tool-pull-odds",
  "tool-import-calculator",
  "tool-seller-margin",
  "tool-grading-roi",
  "tool-play-odds",
  "tool-sku-validator",
] as const;

const EXPECTED_LANDING_SLUGS = [
  "home-market-corridor",
  "home-workbench-tools",
  "home-open-specs-finale",
] as const;

function readPngDimensions(path: string): { width: number; height: number } {
  const buf = readFileSync(path);
  expect(buf.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))).toBe(true);
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

function readWebpMagic(path: string): boolean {
  const buf = readFileSync(path);
  return (
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  );
}

function readJpegMagic(path: string): boolean {
  const buf = readFileSync(path);
  return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
}

describe("Cambridge TCG ArtCraft asset & hub media contracts", () => {
  it("keeps all 20 stock .vectorcraft masters, WebP covers, and progressive OG JPEGs intact", () => {
    expect(EXPECTED_STOCK_SLUGS).toHaveLength(20);
    for (const slug of EXPECTED_STOCK_SLUGS) {
      const master = join(STOCK_MASTERS_DIR, `stock-${slug}.vectorcraft`);
      const webp = join(PUBLIC_STOCK_DIR, `stock-${slug}.webp`);
      const og = join(PUBLIC_STOCK_DIR, `og-${slug}.jpg`);

      expect(existsSync(master), `Missing master for ${slug}`).toBe(true);
      expect(statSync(master).size).toBeGreaterThan(10_000);

      expect(existsSync(webp), `Missing WebP cover for ${slug}`).toBe(true);
      expect(readWebpMagic(webp), `Invalid WebP header for ${slug}`).toBe(true);

      expect(existsSync(og), `Missing OG JPG for ${slug}`).toBe(true);
      expect(readJpegMagic(og), `Invalid JPEG header for ${slug}`).toBe(true);
    }
  });

  it("keeps all 3 panoramic landing .vectorcraft masters and WebP banners wired into HomeLanding", () => {
    const homeSource = readFileSync(join(APP_ROOT, "src/components/home/HomeLanding.tsx"), "utf8");
    for (const slug of EXPECTED_LANDING_SLUGS) {
      const master = join(LANDING_MASTERS_DIR, `${slug}.vectorcraft`);
      const webp = join(PUBLIC_STOCK_DIR, `${slug}.webp`);
      expect(existsSync(master), `Missing landing master ${slug}`).toBe(true);
      expect(existsSync(webp), `Missing landing WebP ${slug}`).toBe(true);
      expect(readWebpMagic(webp), `Invalid landing WebP ${slug}`).toBe(true);
      expect(homeSource).toContain(`/images/stock/${slug}.webp`);
    }
  });

  it("enforces zero duplicate ArtCraft covers on /blog, /guides, and /tools hubs", () => {
    const blogSlugs = BLOG_POSTS.map((p) => p.stockSlug);
    expect(blogSlugs).toHaveLength(8);
    expect(new Set(blogSlugs).size).toBe(blogSlugs.length);

    const guidesSrc = readFileSync(join(APP_ROOT, "src/app/guides/page.tsx"), "utf8");
    const guideSlugs = [...guidesSrc.matchAll(/stockSlug:\s*"([^"]+)"/g)].map((m) => m[1]);
    expect(guideSlugs).toHaveLength(6);
    expect(new Set(guideSlugs).size).toBe(guideSlugs.length);

    const toolsSrc = readFileSync(join(APP_ROOT, "src/app/tools/page.tsx"), "utf8");
    const toolSlugs = [...toolsSrc.matchAll(/stockSlug:\s*"([^"]+)"/g)].map((m) => m[1]);
    expect(toolSlugs).toHaveLength(6);
    expect(new Set(toolSlugs).size).toBe(toolSlugs.length);
  });

  it("verifies all 30 ArtCraft social campaign masters, PNG IHDR dimensions, alt text, and UTM links", () => {
    const manifestPath = join(SOCIAL_PACK_DIR, "manifest.json");
    expect(existsSync(manifestPath)).toBe(true);
    expect(existsSync(join(SOCIAL_PACK_DIR, "POSTING-GUIDE.md"))).toBe(true);

    const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as {
      count: number;
      assets: Array<{
        id: string;
        channel: string;
        width: number;
        height: number;
        master: string;
        export: string;
        url: string;
        alt: string;
      }>;
    };

    expect(manifest.count).toBe(30);
    expect(manifest.assets).toHaveLength(30);
    expect(new Set(manifest.assets.map((a) => a.id)).size).toBe(30);

    for (const asset of manifest.assets) {
      const masterPath = join(SOCIAL_PACK_DIR, asset.master);
      const exportPath = join(SOCIAL_PACK_DIR, asset.export);
      expect(existsSync(masterPath), `Missing social master ${asset.id}`).toBe(true);
      expect(existsSync(exportPath), `Missing social PNG ${asset.id}`).toBe(true);

      const dims = readPngDimensions(exportPath);
      expect(dims).toEqual({ width: asset.width, height: asset.height });

      expect(asset.alt.length).toBeGreaterThanOrEqual(40);
      expect(asset.alt.length).toBeLessThanOrEqual(220);

      expect(asset.url).toMatch(/^https:\/\/cambridgetcg\.com\//);
      expect(asset.url).toContain("utm_source=");
      expect(asset.url).toContain("utm_medium=");
      expect(asset.url).toContain("utm_campaign=");
    }
  });
});
