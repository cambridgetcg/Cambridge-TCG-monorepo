/**
 * What an address that doesn't exist answers with: the nearest addresses that
 * do, and the short list from the manifest. Shared by the catch-alls under
 * /api, /api/v1 and /.well-known, so a wrong guess gets a small JSON 404 and
 * not the site's HTML page.
 */

import { errorResponse } from "@/lib/data-pantry/errors";
import { MANIFEST, START_HERE } from "@/lib/manifest";

const HOST = "https://cambridgetcg.com";

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  let prev = new Array<number>(n + 1);
  let curr = new Array<number>(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;
  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= n; j++) {
      const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    [prev, curr] = [curr, prev];
  }
  return prev[n];
}

/** Every real storefront API and discovery path in the manifest, deduped, in
 *  the manifest's order. The mark is 1 for a playful or paused door. */
const DOORS: ReadonlyMap<string, number> = new Map(
  Object.values(MANIFEST.resources)
    .flat()
    .filter((r) => r.host === "storefront" && /^\/(?:api|\.well-known)\//.test(r.path))
    .map((r) => [r.path, r.door ? 1 : 0]),
);

/** Top-N nearest real endpoints for a wrong path, compared segment by segment
 *  at the wrong path's depth: each segment keeps its first letter and may be
 *  off by at most half its letters, and a `[sku]` slot takes whatever stands in
 *  its place. So
 *  `/api/v1/cardz` finds `/api/v1/cards/batch`, and a hopeless probe honestly
 *  gets no "did you mean". A path under /api is tried as sent and then with or
 *  without its version. A small penalty per extra segment ranks exact-depth doors first,
 *  and playful and paused doors rank behind a working one that is as near. */
export function nearestDoors(wrongPath: string, limit = 3): string[] {
  const forms = [wrongPath];
  if (/^\/api\/v1\//.test(wrongPath)) forms.push(wrongPath.replace("/api/v1/", "/api/"));
  else if (wrongPath.startsWith("/api/")) forms.push(wrongPath.replace("/api/", "/api/v1/"));
  const wrong = forms.map((form) => form.split("/").filter(Boolean));

  const distance = (segs: string[], door: string[]) => {
    let total = 0;
    for (const [i, seg] of segs.entries()) {
      if (door[i]?.startsWith("[")) continue;
      // "mcp" for "mcp.json" is one slip, however long the ending.
      const off = door[i]?.startsWith(`${seg}.`) ? 1 : levenshtein(seg, door[i] ?? "");
      if (off > Math.floor(seg.length / 2) || door[i]?.[0] !== seg[0]) return Infinity;
      total += off;
    }
    return total;
  };
  return [...DOORS]
    .map(([door, mark]) => {
      const segs = door.split("/").filter(Boolean);
      const score = Math.min(...wrong.map((w, form) => distance(w, segs) + (segs.length - w.length) * 0.25 + form / 2)) + mark;
      return { door, score };
    })
    .filter((s) => s.score < Infinity)
    .sort((x, y) => x.score - y.score)
    .slice(0, limit)
    .map((s) => s.door);
}

/** What most readers came for, as { want: request }. */
export const START_HERE_REQUESTS: Readonly<Record<string, string>> = Object.fromEntries(
  START_HERE.map((s) => [s.want, s.needs ? `${s.try} — needs ${s.needs}` : s.try]),
);

/** The small JSON 404. `extra` adds what one prefix knows about itself. */
export function notFoundAnswer(path: string, extra: Record<string, unknown> = {}): Response {
  const nearest = nearestDoors(path);
  return errorResponse({
    code: "NOT_FOUND",
    message:
      `Nothing answers at '${path}' on cambridgetcg.com. ` +
      (nearest.length ? `Nearest: ${nearest.join(", ")}. ` : "") +
      `The API contract is at ${HOST}/api/openapi.json and the directory at ${HOST}/api/v1/manifest.`,
    endpoint: path,
    details: { requested_path: path, did_you_mean: nearest, start_here: START_HERE_REQUESTS, ...extra },
  });
}
