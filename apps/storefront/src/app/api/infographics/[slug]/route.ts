/**
 * GET /api/infographics/[slug] — export any Cambridge TCG infographic as SVG or PNG.
 *
 * Query params:
 *   - format: "svg" (default) | "png"
 *   - aspect: "16x9" (default) | "4x5" | "9x16"
 *   - theme: "dark" (default) | "light"
 *   - download: "1" adds Content-Disposition: attachment
 *
 * Public read-only endpoint. Uses live ECB FX + catalog depth + derived telemetry
 * (when DATA_API_READS=on) without ever exposing raw member-only upstream prices
 * or publisher-owned card art.
 */

import { NextResponse } from "next/server";
import {
  isInfographicSlug,
  parseAspect,
  parseInfographicTheme,
} from "@/lib/infographics/catalog";
import { renderInfographicSvg } from "@/lib/infographics/svg-renderer";
import { renderInfographicPng } from "@/lib/infographics/og-renderer";
import {
  readPublicMarketTelemetry,
  telemetryToInfographicContext,
} from "@/lib/prices/public-telemetry";

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  if (!isInfographicSlug(slug)) {
    return NextResponse.json(
      { error: "Unknown infographic slug", slug },
      { status: 404 },
    );
  }

  const url = new URL(request.url);
  const format = url.searchParams.get("format") === "png" ? "png" : "svg";
  const aspect = parseAspect(url.searchParams.get("aspect"));
  const theme = parseInfographicTheme(url.searchParams.get("theme"));
  const download = url.searchParams.get("download") === "1";

  const telemetry = await readPublicMarketTelemetry();
  const liveCtx = telemetryToInfographicContext(telemetry, "GBP");
  const filename = `cambridgetcg-${slug}-${aspect}-${theme}.${format}`;

  if (format === "png") {
    const img = renderInfographicPng(slug, aspect, theme, liveCtx);
    img.headers.set("Cache-Control", "public, max-age=300, s-maxage=900");
    if (download) {
      img.headers.set("Content-Disposition", `attachment; filename="${filename}"`);
    }
    return img;
  }

  const svg = renderInfographicSvg(slug, aspect, theme, liveCtx);
  const headers: Record<string, string> = {
    "Content-Type": "image/svg+xml; charset=utf-8",
    "Cache-Control": "public, max-age=300, s-maxage=900",
    "X-Content-Type-Options": "nosniff",
  };
  if (download) {
    headers["Content-Disposition"] = `attachment; filename="${filename}"`;
  }
  return new Response(svg, { status: 200, headers });
}
