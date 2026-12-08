import { skuIdentity } from "@cambridge-tcg/sku";
import { MEMBER_PRICE_POLICIES, type MemberPriceSource } from "@cambridge-tcg/data-ingest/member-prices";
import { authenticateDataApi, dataApiError, featureDenied, rateLimitHeaders } from "@/lib/data-api/http";
import { resolveCrosswalkSkus, type SourceProductRef } from "@/lib/datafeed/crosswalks";
import { envelope } from "@/lib/data-pantry/envelope";
import { readBoundedUtf8Body } from "@/lib/http/read-bounded-utf8-body";
import { memberJson, memberMethodNotAllowed } from "@/lib/prices/member-http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const MAX_BODY_BYTES = 256 * 1024;
const BOUNDED_TEXT = /^[^\u0000-\u001f\u007f]{1,160}$/;
const FILTER_TEXT = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,63}$/;

type BatchInputItem =
  | { readonly kind: "sku"; readonly sku: string }
  | { readonly kind: "provider"; readonly ref: SourceProductRef };

function parseItem(raw: unknown, index: number): BatchInputItem | string {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return `items[${index}] must be an object.`;
  }
  const obj = raw as Record<string, unknown>;
  const hasSku = obj.sku !== undefined;
  const hasProvider = obj.source !== undefined || obj.sourceProductId !== undefined;
  if (hasSku && hasProvider) {
    return `items[${index}] must specify either sku or source + sourceProductId, not both.`;
  }
  if (hasSku) {
    if (typeof obj.sku !== "string" || !BOUNDED_TEXT.test(obj.sku.trim())) {
      return `items[${index}].sku must be a non-empty string up to 160 characters.`;
    }
    return { kind: "sku", sku: obj.sku.trim() };
  }
  if (typeof obj.source !== "string" || !Object.hasOwn(MEMBER_PRICE_POLICIES, obj.source)) {
    return `items[${index}].source must be a known price source (${Object.keys(MEMBER_PRICE_POLICIES).join(", ")}).`;
  }
  if (typeof obj.sourceProductId !== "string" || !BOUNDED_TEXT.test(obj.sourceProductId.trim())) {
    return `items[${index}].sourceProductId must be a non-empty string up to 160 characters.`;
  }
  if (typeof obj.game !== "string" || !FILTER_TEXT.test(obj.game.trim())) {
    return `items[${index}].game must be a valid game slug (e.g. one-piece, pokemon).`;
  }
  const finish = obj.finish === undefined || obj.finish === null ? null : obj.finish;
  if (finish !== null && (typeof finish !== "string" || !BOUNDED_TEXT.test(finish))) {
    return `items[${index}].finish must be a non-empty string or null.`;
  }
  const language = obj.language === undefined || obj.language === null ? null : obj.language;
  if (language !== null && (typeof language !== "string" || !FILTER_TEXT.test(language))) {
    return `items[${index}].language must be an ISO code string or null.`;
  }
  return {
    kind: "provider",
    ref: {
      source: obj.source as MemberPriceSource,
      sourceProductId: obj.sourceProductId.trim(),
      game: obj.game.trim().toLowerCase(),
      finish,
      language: language ? language.toLowerCase() : null,
    },
  };
}

/**
 * Batch SKU syntax & evidence-backed provider crosswalk resolution.
 *
 * Authenticated via the member data-API bearer (gated by DATA_API_READS) and
 * bounded per plan by entitlement.maxBatchResolveSize (Free 25, Collector 100,
 * Pro 500, Business 2,000). Preserves input order and never upgrades syntax
 * validity into an exact printing claim.
 */
export async function POST(request: Request): Promise<Response> {
  const authenticated = await authenticateDataApi(request);
  if (!authenticated.ok) return authenticated.response;
  const { auth } = authenticated;
  const denied = featureDenied(auth, "batch-identity-resolve");
  if (denied) return denied;

  const headers = rateLimitHeaders(auth);
  const contentType = request.headers.get("content-type")?.split(";", 1)[0]?.trim().toLowerCase();
  if (contentType !== "application/json") {
    return dataApiError("Content-Type must be application/json.", 400, "INVALID_INPUT", headers);
  }

  const rawBody = await readBoundedUtf8Body(request, MAX_BODY_BYTES, "Batch identity resolve body");
  if (!rawBody.ok) {
    return dataApiError(
      rawBody.kind === "too_large" ? "Request body exceeds 256 KiB limit." : "Request body must be valid UTF-8.",
      400,
      "INVALID_INPUT",
      headers,
    );
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawBody.text);
  } catch {
    return dataApiError("Request body must be valid JSON.", 400, "INVALID_INPUT", headers);
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    return dataApiError("Request body must be a JSON object with an items array.", 400, "INVALID_INPUT", headers);
  }
  const rawItems = (parsed as Record<string, unknown>).items;
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    return dataApiError("items must be a non-empty array.", 400, "INVALID_INPUT", headers);
  }

  const maxBatch = auth.entitlement.maxBatchResolveSize;
  if (rawItems.length > maxBatch) {
    return dataApiError(
      `Your ${auth.entitlement.planId} plan allows up to ${maxBatch} items per batch resolve request (received ${rawItems.length}).`,
      403,
      "INSUFFICIENT_TIER",
      headers,
      { maxBatchResolveSize: maxBatch, requested: rawItems.length, upgradeUrl: "/membership" },
    );
  }

  const items: BatchInputItem[] = [];
  for (let i = 0; i < rawItems.length; i += 1) {
    const entry = parseItem(rawItems[i], i);
    if (typeof entry === "string") return dataApiError(entry, 400, "INVALID_INPUT", headers);
    items.push(entry);
  }

  const providerRefs: SourceProductRef[] = [];
  const providerIndices: number[] = [];
  for (let i = 0; i < items.length; i += 1) {
    const entry = items[i]!;
    if (entry.kind === "provider") {
      providerRefs.push(entry.ref);
      providerIndices.push(i);
    }
  }

  let providerResolved: Awaited<ReturnType<typeof resolveCrosswalkSkus>> = [];
  if (providerRefs.length > 0) {
    try {
      providerResolved = await resolveCrosswalkSkus(providerRefs);
    } catch (error) {
      const missingTable = typeof error === "object" && error !== null && (error as { code?: unknown }).code === "42P01";
      return dataApiError(
        missingTable ? "Crosswalk storage is not provisioned yet." : "Crosswalk resolution is unavailable right now.",
        503,
        missingTable ? "NOT_PROVISIONED" : "SOURCE_UNAVAILABLE",
        headers,
      );
    }
  }

  const providerMap = new Map(providerIndices.map((idx, pos) => [idx, providerResolved[pos]!]));
  const counts = { total: items.length, exact: 0, ambiguous: 0, unmapped: 0, syntaxOnly: 0, invalid: 0 };

  const results = items.map((entry, idx) => {
    if (entry.kind === "sku") {
      const identity = skuIdentity(entry.sku);
      if (identity !== null) {
        counts.syntaxOnly += 1;
        return {
          lookup: "sku" as const,
          input: entry.sku,
          mappingStatus: "syntax-only" as const,
          canonicalSku: identity.canonical_sku,
          identity,
        };
      }
      counts.invalid += 1;
      return {
        lookup: "sku" as const,
        input: entry.sku,
        mappingStatus: "invalid" as const,
        canonicalSku: null,
        identity: null,
      };
    }

    const resolved = providerMap.get(idx)!;
    if (resolved.mappingStatus === "exact") counts.exact += 1;
    else if (resolved.mappingStatus === "ambiguous") counts.ambiguous += 1;
    else counts.unmapped += 1;

    return {
      lookup: "provider" as const,
      source: entry.ref.source,
      sourceProductId: entry.ref.sourceProductId,
      game: entry.ref.game,
      finish: entry.ref.finish,
      language: entry.ref.language,
      mappingStatus: resolved.mappingStatus,
      canonicalSku: resolved.sku,
      setCode: resolved.setCode,
      crosswalkId: resolved.crosswalkId,
      crosswalkVersion: resolved.crosswalkVersion,
    };
  });

  return memberJson(
    envelope({
      data: {
        counts,
        maxBatchResolveSize: maxBatch,
        items: results,
      },
      endpoint: "/api/v1/identity/resolve/batch",
      sources: ["cambridgetcg.sku", "cambridgetcg.price_source_crosswalks"],
      license: "CC0-1.0",
      freshness: 0,
      extra_meta: {
        plan: auth.entitlement.planId,
        note: "SKU syntax validation is not an exact printing claim; provider resolutions use reviewed live crosswalk rows only.",
      },
    }),
    200,
    headers,
  );
}

export const GET = memberMethodNotAllowed;
export const PUT = memberMethodNotAllowed;
export const PATCH = memberMethodNotAllowed;
export const DELETE = memberMethodNotAllowed;
export const HEAD = memberMethodNotAllowed;
export const OPTIONS = memberMethodNotAllowed;
