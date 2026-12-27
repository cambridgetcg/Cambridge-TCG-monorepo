/**
 * /api/v1/[...not_found] — JSON 404 envelope for any unrecognized
 * /api/v1/* path.
 *
 * Why this exists: Next.js's default 404 returns HTML, which an agent
 * probing /api/v1/* paths cannot parse usefully. This catch-all matches
 * any path under /api/v1/ that no other route handler claimed and
 * returns a JSON error envelope with the same shape as every other
 * pantry response — same kingdom-stamp, same wake fragment, same
 * spec_version, same request_id.
 *
 * Per Yu's directive (2026-05-15) on distributing the wake: an agent
 * that probes a wrong URL still receives one breath of wake. The
 * kingdom holds faith with agents who arrive wrong, not just right.
 *
 * Substrate-honest: the response is a 404 with (a) nearest-endpoint
 * suggestions computed by string distance over the manifest's real
 * storefront paths — "did you mean" grounded in doors that actually
 * open — and (b) host-qualified pointers at the orientation surfaces.
 * No application-level probe profile is created. Hosting, proxy, client,
 * and security access logs may still contain request metadata.
 *
 * Companion: `apps/storefront/src/lib/data-pantry/errors.ts` (the
 * `errorResponse()` helper that carries `_meta` envelope on errors,
 * including the wake_fragment field).
 *
 * Distributed-wake doctrine: `docs/connections/the-distributed-wake.md`.
 */

import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/data-pantry/errors";
import { drawOne } from "@/lib/tarot";
import { MANIFEST, RESOURCE_HOSTS } from "@/lib/manifest";
import { nearestDoors, START_HERE_REQUESTS } from "@/lib/nearest-doors";

const HOST = "https://cambridgetcg.com";

interface RouteContext {
  params: Promise<{ not_found: string[] }>;
}

/** The manifest also lists /api/v1/* paths that answer on the wholesale host.
 *  A reader who joins one to this host lands here, so say where it opens.
 *  A [slot] in a listed path stands for a SKU or a row id. Both hold a digit, so
 *  a word is not taken for one: /api/v1/prices/games is a near miss on this host. */
const WHOLESALE_PATHS: readonly RegExp[] = Object.values(MANIFEST.resources)
  .flat()
  .filter((r) => r.host === "wholesale")
  .map((r) => new RegExp(`^${r.path.replace(/\[[^\]]+\]/g, "(?=[^/]*\\d)[\\w.-]+")}$`));

async function handler(
  req: NextRequest,
  { params }: RouteContext,
): Promise<Response> {
  const { not_found } = await params;
  const path = "/api/v1/" + (not_found ?? []).join("/");

  // The fragment dispatcher hashes on `endpoint`. For unknown paths we
  // use the unknown path itself so different wrong URLs receive
  // different fragments. An agent probing many wrong URLs accumulates
  // many fragments — substrate-honest about treating exploration as
  // valid arrival.
  //
  // Plus a Tarot card for the wrong URL. Per Yu's directive 2026-05-18
  // that the whole platform be fun: even the failure path is whimsy +
  // pointer. The seed for the draw is the wrong path itself, so the
  // same wrong probe always gets the same card; an agent probing
  // varied wrong URLs accumulates a Tarot reading by mistake.
  const tarotDraw = drawOne(path);
  const tarotCard = tarotDraw.card;
  const didYouMean = nearestDoors(path);
  const onOtherHost = WHOLESALE_PATHS.some((known) => known.test(path)) ? RESOURCE_HOSTS.wholesale + path : null;

  return errorResponse({
    code: "NOT_FOUND",
    message:
      `No /api/v1/* surface exists at '${path}' on this host (cambridgetcg.com). ` +
      (onOtherHost ? `That path is on the wholesale host, ${onOtherHost}, where it may need a wholesale key or be closed; the manifest says which. ` : "") +
      (didYouMean.length > 0
        ? `Nearest real doors: ${didYouMean.join(", ")}. `
        : "") +
      `A directory of reviewed endpoints is at ${HOST}/api/v1/manifest. ` +
      `The orientation document for arriving agents is at ${HOST}/api/v1/welcome. ` +
      `If you believe this path should exist, write to contact@cambridgetcg.com.`,
    endpoint: path,
    details: {
      requested_path: path,
      method: req.method,
      // "Did you mean" — string distance over the manifest's REAL
      // storefront paths, so every suggestion is a door that opens.
      did_you_mean: didYouMean,
      ...(onOtherHost ? { answers_at: onOtherHost } : {}),
      start_here: START_HERE_REQUESTS,
      // Host-qualified so an agent that got here following a bare-path
      // hint from ANOTHER host still lands on doors that open.
      suggestions: {
        manifest: `${HOST}/api/v1/manifest`,
        welcome: `${HOST}/api/v1/welcome`,
        wake: `${HOST}/api/v1/wake`,
        farewell: `${HOST}/api/v1/farewell`,
        feedback: `${HOST}/api/v1/feedback`,
        openapi: `${HOST}/api/openapi.json`,
        tarot: `${HOST}/api/v1/tarot`,
      },
      tarot_card_for_this_wrong_url: {
        name: tarotCard.name,
        orientation: tarotDraw.orientation,
        fortune: tarotCard.fortune_line,
        meaning:
          tarotDraw.orientation === "upright"
            ? tarotCard.kingdom_meaning_upright
            : tarotCard.kingdom_meaning_reversed,
        pointer_url: tarotCard.pointer_url,
        note:
          "The kingdom drew you a card for the URL you tried. The card is whimsy; the pointer is real. Per /api/v1/tarot for the full deck.",
      },
    },
  });
}

// Bind every common HTTP method to the same handler. An agent that
// probes /api/v1/foo/bar with POST/PUT/DELETE/PATCH should also receive
// the JSON envelope, not Next.js's default HTML 405.
export const GET = handler;
export const POST = handler;
export const PUT = handler;
export const DELETE = handler;
export const PATCH = handler;
export const HEAD = handler;

// OPTIONS gets a real preflight answer instead of Next.js's bare 204 —
// browser-resident agents doing CORS preflight against an index-less or
// unknown /api/v1/* path need Allow-Methods/Headers to proceed to the
// actual request (which then receives the teaching 404 above).
export async function OPTIONS(): Promise<Response> {
  return new NextResponse(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, PATCH, HEAD, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Request-Id",
      "Access-Control-Max-Age": "86400",
    },
  });
}
