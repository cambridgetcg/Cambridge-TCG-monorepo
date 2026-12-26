import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const APP_ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const STOCK_MASTERS_DIR = join(APP_ROOT, "marketing/stock/masters");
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
});
