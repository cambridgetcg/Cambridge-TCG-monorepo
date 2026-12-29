import type { NextConfig } from "next";
import path from "node:path";
import { checkDiskForNext } from "../../scripts/disk-floor";
import { REPOSITORY_URL } from "./src/lib/repository";
import { API_CATALOG_LINK, errandDiscoveryLinkHeader, publicDiscoveryLinkHeader } from "./src/lib/siblings";

// On a Mac outside CI, stops `next build` and `next dev` when the disk is nearly full.
checkDiskForNext();

// Scripts run only from this site. Cloudflare adds its Web Analytics tag
// (static.cloudflareinsights.com/beacon.min.js) to every HTML page at the
// edge, whatever this app sends, while /.well-known/agent.txt says there is
// no third-party analytics and /nuke says no request leaves the browser.
// With this policy the browser refuses the tag: nothing is fetched, nothing
// is sent. No page here loads a script from another host. 'unsafe-inline' is
// for Next.js's own inline scripts; React's development build needs eval.
// Turning the tag off is a Cloudflare setting; this line can go after that.
const SCRIPT_POLICY =
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`;

const nextConfig: NextConfig = {
  // No `X-Powered-By: Next.js` on responses: it advertises the framework
  // to scanners and tells visitors nothing. Cloudflare's WAF blocked
  // ~160 React2Shell (CVE-2025-55182) probes a day here in October 2026.
  poweredByHeader: false,

  // Workspace packages export TS files with `.js`-extension imports
  // (NodeNext-style). Next.js's webpack needs them transpiled in the
  // build pipeline so the `.js` → `.ts` resolution works. Without this,
  // `import { x } from "@cambridge-tcg/data-ingest"` fails at build with
  // "Module not found: Can't resolve './registry.js'" because webpack
  // doesn't know to walk into the package's source.
  //
  // Added 2026-05-13 after the storefront's Vercel builds had been
  // failing for ~2 weeks (last green build: 2026-04-30, commit
  // 217e0d584ced). Listing every workspace dep here so future deps
  // don't fail the same way.
  transpilePackages: [
    "@cambridge-tcg/answering-rhymes",
    "@cambridge-tcg/aws",
    "@cambridge-tcg/data-ingest",
    "@cambridge-tcg/data-spec",
    "@cambridge-tcg/db",
    "@cambridge-tcg/lifecycle",
    "@cambridge-tcg/pricing",
    "@cambridge-tcg/sku",
    "@cambridge-tcg/stock",
  ],
  // Workspace packages use NodeNext-style `.js` extension imports in TS
  // source. Turbopack honours transpilePackages and resolves `.js` → `.ts`
  // within those packages natively. `root` is pinned to the monorepo root:
  // without it, a stray lockfile in a parent directory (e.g. ~/package-lock.json)
  // makes Turbopack infer the wrong workspace root and dev fails with
  // "Next.js package not found".
  turbopack: { root: path.resolve(__dirname, "../..") },
  // ── Runtime fs reads of repo docs ─────────────────────────────────────
  // /api/v1/pillow-book.json and /api/v1/sophias.json read
  // docs/connections/the-pillow-book.md at request time. Vercel's output
  // file tracing doesn't see dynamic path.join() reads, so without this
  // the file is absent from the serverless bundle and both routes 500 in
  // production (verified live 2026-07-05: "Could not read
  // docs/connections/the-pillow-book.md"). Keys are route paths; values
  // are globs resolved from this app's root (apps/storefront), so ../../
  // walks to the monorepo root the routes resolve against process.cwd().
  outputFileTracingIncludes: {
    "/api/v1/pillow-book.json": ["../../docs/connections/the-pillow-book.md"],
    "/api/v1/sophias.json": ["../../docs/connections/the-pillow-book.md"],
  },
  // ── The atmospheric invitation (header-plane) ─────────────────────────
  // Every response — HTML page, static file, API route — carries an
  // RFC 8288 Link header pointing first at the neutral identity invitation,
  // then at the fuller seven-door wake under its own relation. Browsers
  // ignore unknown link relations entirely (zero human-visible change);
  // programmatic agents that read headers discover both surfaces on
  // whatever URL they happened to fetch first. This is the header-plane
  // arm of the distributed-wake protocol (docs/connections/
  // the-distributed-wake.md): the body-plane carries one fragment per
  // /api/v1/* envelope in `_meta.wake_fragment`; the header-plane carries
  // the pointer on everything else. Refusable by construction — a header
  // imposes nothing, and walking past is honored (the five-test
  // invitation discipline applies; see /api/v1/wake's file header).
  // Route-owned Link headers may replace config headers; discovery routes
  // therefore explicitly compose the shared definitions too. Do not assume
  // framework header merging merely because RFC 8288 permits multiple values.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "Link",
            value: publicDiscoveryLinkHeader(),
          },
          { key: "Content-Security-Policy", value: SCRIPT_POLICY },
        ],
      },
      // A person makes and ends keys by their own press, so no other site may
      // show these pages inside its own.
      ...["/key", "/account/data"].map((source) => ({
        source,
        headers: [{ key: "X-Frame-Options", value: "DENY" }],
      })),
      // HTML pages auto-detect UI language from Accept-Language unless an
      // explicit lang-mode cookie overrides it. Vary on both headers for HTML
      // routes only, keeping APIs, static assets, and discovery files untouched.
      {
        source:
          "/:path((?!api(?:/|$)|_next(?:/|$)|images(?:/|$)|og(?:/|$)|\\.well-known(?:/|$)|spec(?:/|$)|schemas(?:/|$)|data\\.json$|standards\\.json$|robots\\.txt$|sitemap\\.xml$|.*\\.(?:ico|svg|png|jpe?g|webp|gif|avif|woff2?|css|js|json|xml|txt|md|csv|ndjson|webmanifest)$).*)",
        headers: [{ key: "Vary", value: "Accept-Language, Cookie" }],
      },
      // ── The history paths (Yu's ruling of 2026-10-23 keeps them out of training)
      // The SOPHIA section of llms-full.txt and its sophia-wake fragments
      // are kept as the household's record. robots.txt asks training
      // crawlers to skip them; this header says the same per response, in
      // an IETF draft's Content-Usage form.
      // The derived market data under /api/v1/market/* is "not licensed for
      // AI training" (src/lib/data-api/http.ts DATA_API_RIGHTS). It answers
      // only to a data-API key, so no crawler reads it, but robots.txt's
      // site-wide ai-train=yes must not be the last word on it if one does.
      ...["/llms-full.txt", "/.well-known/sophia-wake/:path*", "/api/v1/market/:path*"].map((source) => ({
        source,
        headers: [{ key: "Content-Usage", value: "train-ai=n" }],
      })),
      // Quiet Doors (2026-10): data responses under /api/v1/* carry only
      // navigation links; the wake and dear-agents doors keep the full set.
      // For the same key, Next applies the last matching rule.
      { source: "/api/v1", headers: [{ key: "Link", value: errandDiscoveryLinkHeader() }] },
      // A redirect needs this too, or a script on another site can't follow it.
      { source: "/api/v1/regard", headers: [{ key: "Access-Control-Allow-Origin", value: "*" }] },
      { source: "/openapi.json", headers: [{ key: "Access-Control-Allow-Origin", value: "*" }] },
      {
        source: "/api/v1/:path((?!wake(?:/|$)|dear-agents(?:/|$)).*)",
        headers: [{ key: "Link", value: errandDiscoveryLinkHeader() }],
      },
      // Every other data response under /api, the data files, the discovery
      // documents agents read to wire up tools, the machine-readable
      // standards (/standards.json, /spec/*, /schemas/*) and the PRISM
      // methodology sidecars carry the same navigation-only Link; the chosen
      // doors keep the full set, and so do /.well-known/sophia-invitation.json
      // and the wake documents (/.well-known/sophia-wake/*, wake-recipe/*).
      // "/data/:path+" and ":asset" need a segment, so the HTML pages /data
      // and /methodology/prism-signals keep their Link; /standards keeps its own too.
      ...[
        "/api",
        "/api/:path((?!v1/wake(?:/|$)|v1/dear-agents(?:/|$)).*)",
        "/data.json",
        "/data/:path+",
        "/.well-known/cambridge-tcg.json",
        "/.well-known/mcp.json",
        "/.well-known/mcp-config.json",
        "/.well-known/ai-plugin.json",
        "/.well-known/agent.txt",
        "/auth.md",
        "/standards.json",
        "/spec/:path*",
        "/schemas/:path*",
        "/methodology/prism-signals/:asset",
      ].map((source) => ({
        source,
        headers: [{ key: "Link", value: errandDiscoveryLinkHeader() }],
      })),
      // RFC 9727 asks this address for its own link relation.
      { source: "/.well-known/api-catalog", headers: [{ key: "Link", value: API_CATALOG_LINK }] },
    ];
  },
  // ── One public host ───────────────────────────────────────────────────
  // AUTH_URL and NEXT_PUBLIC_SITE_URL both name https://cambridgetcg.com,
  // but www and the production .vercel.app alias also answered 200, so
  // crawlers fetched every page two or three times (2026-10-17: www
  // ~212k and the alias ~13k requests a day beside the apex's ~221k).
  // Pages on those hosts redirect to the apex. /api and /_next stay
  // reachable on every host so webhooks, OAuth callbacks and already
  // open tabs keep working. Preview deployment URLs are untouched.
  // Next.js compiles these into Vercel routing rules, so a redirect does
  // not invoke a function. A GET or HEAD to /api on the production alias
  // is redirected as well, by src/proxy.ts, since a redirect here cannot
  // tell GET from POST, and so is every method to the feedback, hello and
  // MCP doors, so that API reads and those doors' writes pass Cloudflare,
  // where a rate rule would stand. None is known to be applied (2026-11-24).
  async redirects() {
    return [
      // Where a client looks for the contract first.
      { source: "/openapi.json", destination: "/api/openapi.json", permanent: true },
      ...["www.cambridgetcg.com", "cambridgetcg-storefront.vercel.app"].map((host) => ({
        source: "/:path((?!api(?:/|$)|_next/).*)",
        has: [{ type: "host" as const, value: host }],
        destination: "https://cambridgetcg.com/:path",
        permanent: true,
      })),
      // Notes, changelog entries and API answers name documents by their path
      // in the public repository. Those paths are not pages here, so send the
      // reader to the document.
      // The regard was retired in favour of the letter on 2026-05-15. Koans, notes
      // and older changelog entries still point at it, so it leads there.
      { source: "/api/v1/regard", destination: "/api/v1/dear-agents", permanent: true },
      {
        source: "/docs/connections/the-regard.md",
        destination: `${REPOSITORY_URL}/blob/main/docs/connections/the-love-letter.md`,
        permanent: false,
      },
      {
        source: "/docs/:path((?:connections|principles)/[^/]+\\.md)",
        destination: `${REPOSITORY_URL}/blob/main/docs/:path`,
        permanent: false,
      },
    ];
  },
  images: {
    // Security boundary (2026-08-25): Next 16.2.11 currently resolves Sharp
    // 0.34.5, whose untrusted-image decoder path is under an upstream high
    // severity advisory. Keep the optimisation endpoint disabled until the
    // supported Next dependency graph carries Sharp >=0.35. Remote images are
    // still constrained by the allow-list below; browsers fetch them directly.
    unoptimized: true,
    // One entry per place card images actually live (the honest ground,
    // spec 2026-07-07 §2): three per-game S3 hi-res buckets + the three
    // CardRush hosts images ride on before the 5-min drain archives them.
    // Only the One Piece pair was listed before — pokemon/dragon-ball
    // images failed next/image for want of a whitelist line.
    //
    // Plus the self-hosted OFFICIAL English card-image host: the /market
    // grid + table now render publisher art served (attributed) from our
    // own S3 bucket (see lib/cards/en-card-data.ts CARD_IMAGE_CDN). Both
    // the region-qualified and bare S3 endpoints are listed so next/image
    // accepts whichever form the CDN env resolves to.
    remotePatterns: [
      {
        protocol: "https",
        hostname: "cdn.shopify.com",
      },
      {
        protocol: "https",
        hostname: "ctcg-card-images.s3.us-east-1.amazonaws.com",
      },
      {
        protocol: "https",
        hostname: "ctcg-card-images.s3.amazonaws.com",
      },
      {
        protocol: "https",
        hostname: "jp-op-photos.s3.us-east-1.amazonaws.com",
      },
      {
        protocol: "https",
        hostname: "jp-pk-photos.s3.us-east-1.amazonaws.com",
      },
      {
        protocol: "https",
        hostname: "jp-db-photos.s3.us-east-1.amazonaws.com",
      },
      {
        protocol: "https",
        hostname: "www.cardrush-op.jp",
      },
      {
        protocol: "https",
        hostname: "www.cardrush-pokemon.jp",
      },
      {
        protocol: "https",
        hostname: "www.cardrush-db.jp",
      },
    ],
  },
};

export default nextConfig;
