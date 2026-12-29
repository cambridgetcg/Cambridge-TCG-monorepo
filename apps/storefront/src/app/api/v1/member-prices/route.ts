import { knownAgentName, memberKeyRefusal, MEMBER_KEY_EXPIRES_HEADER } from "@/lib/data-api/key-refusal";
import { resolveMemberBearer } from "@/lib/datafeed/member-keys";
import { MemberPriceQueryError, parseMemberPriceQuery, readMemberPrices } from "@/lib/prices/member-feed";
import { memberError, memberJson, memberMethodNotAllowed } from "@/lib/prices/member-http";
import { memberPageHeaders } from "@/lib/prices/member-export";
import { envelope } from "@/lib/data-pantry/envelope";
import { PRICE_OBSERVATION_CONTRACT } from "@cambridge-tcg/data-spec";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request): Promise<Response> {
  try {
    // Authenticate before URL parsing or any source read; cookies never substitute for a key.
    const auth = await resolveMemberBearer(request.headers.get("authorization"));
    if (!auth.ok) {
      if (auth.status === 429) return memberError("Thirty requests per minute per key. Retry after the reset.", 429, { "Retry-After": String(auth.resetSeconds) });
      const refusal = memberKeyRefusal(auth.why, { agent: knownAgentName(request.headers.get("user-agent")) });
      return memberJson({ error: refusal.message, reason_code: refusal.reasonCode }, 401, { "WWW-Authenticate": 'Bearer realm="member-prices"' });
    }
    const query = parseMemberPriceQuery(new URL(request.url).searchParams);
    const page = await readMemberPrices(auth.actor, query, "member-api");
    const headers = memberPageHeaders(page);
    headers.set("Link", '</api/v1/contracts/card-data>; rel="describedby"; type="application/json"');
    headers.set(MEMBER_KEY_EXPIRES_HEADER, auth.key.endsAt);
    headers.set("X-RateLimit-Limit", "30");
    headers.set("X-RateLimit-Remaining", String(auth.remaining));
    headers.set("X-RateLimit-Reset-After", String(auth.resetSeconds));
    if (page.paused) headers.set("Retry-After", "86400");
    const nextParams = new URL(request.url).searchParams;
    if (page.nextCursor) nextParams.set("cursor", page.nextCursor);
    return memberJson(envelope({
      data: page, endpoint: "/api/v1/member-prices",
      sources: [...new Set(page.items.map(item => item.source))],
      license: "NOASSERTION", freshness: 86400,
      as_of: page.asOf ?? undefined,
      next_link: page.nextCursor ? `/api/v1/member-prices?${nextParams}` : null,
      extra_meta: { as_of_meaning: "Pagination snapshot opening time; source timestamps are per observation.",
        price_observation_contract: PRICE_OBSERVATION_CONTRACT.version,
        price_rights: "Source-specific evidence and permittedUses accompany every observation." },
    }), page.status === "unavailable" ? 503 : 200, headers);
  } catch (error) {
    if (error instanceof MemberPriceQueryError) return memberError(error.message, 400);
    return memberError("Member prices are unavailable.", 503);
  }
}
export const POST = memberMethodNotAllowed;
export const DELETE = memberMethodNotAllowed;
export const PUT = memberMethodNotAllowed;
export const PATCH = memberMethodNotAllowed;
export const HEAD = memberMethodNotAllowed;
export const OPTIONS = memberMethodNotAllowed;
