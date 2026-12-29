import "server-only";
import { skuIdentity } from "@cambridge-tcg/sku";
import {
  DERIVED_MARKET_METHOD_VERSION,
  assertPriceObservationValues,
} from "@cambridge-tcg/data-spec";
import { assertMemberPricePublicProvenance } from "@/lib/prices/member-price-provenance";
import { resolveCardBatch } from "@/lib/catalog/card-batch";
import { DATASETS, type DatasetEntry } from "@/lib/datasets";
import { resolveDataApiBearer } from "@/lib/data-api/bearer";
import { DATA_API_METERING, DATA_API_RIGHTS } from "@/lib/data-api/http";
import { DATA_API_PLANS, type DataApiFeature } from "@/lib/data-api/plans";
import { memberKeyEndingNotice, memberKeyRefusal, type MemberKeyReasonCode } from "@/lib/data-api/key-refusal";
import { dataApiReadsPublished } from "@/lib/data-api/posture";
import {
  DataApiQueryError,
  parseIndexQuery,
  parsePremiumQuery,
  parseReferenceHistoryQuery,
  parseReferenceQuery,
  readMarketIndices,
  readMarketPremiums,
  readReferenceHistory,
  readReferencePrices,
  type DerivedPage,
} from "@/lib/data-api/reads";
import { parseRadarQuery, readCrossMarketRadar } from "@/lib/data-api/radar";
import { findCardRow } from "@/lib/universal/card";
import { WHY_MISSING } from "@/lib/universal/card-missing";
import { memberKeyDate, memberKeyDaysLeft } from "./member-key-life";
import { endPresentedMemberKey, resolveMemberBearer, type EndPresentedKeyResult, type MemberKeyInUse, type MemberKeyRefusal } from "./member-keys";
import {
  parseMemberPriceQuery,
  readMemberPrices,
  MemberPriceQueryError,
  type MemberPricePage,
} from "@/lib/prices/member-feed";
import {
  ALL_DATA_OPERATION_DEFINITIONS,
  DATA_OPERATION_VERSION,
  listDataOperations as listContractDataOperations,
} from "./data-operation-contracts";
export { listDataOperations } from "./data-operation-contracts";

/** Server-aware operation list: includes the 6 derived market operations only while DATA_API_READS=on. */
export function listPublishedDataOperations(env: NodeJS.ProcessEnv = process.env) {
  return listContractDataOperations({ includeDerived: dataApiReadsPublished(env) });
}

export class DataOperationError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly retryAfter?: number,
    public readonly issues?: readonly string[],
    /** On a 401: which of the four things was wrong with the key. */
    public readonly reasonCode?: MemberKeyReasonCode,
  ) {
    super(message);
    this.name = "DataOperationError";
  }
}

export interface ProviderIdentityResolution {
  status: "exact" | "ambiguous" | "unmapped";
  printing: {
    canonicalSku: string;
    game: string;
    setCode: string;
    cardNumber: string;
    language: string;
    variant: string | null;
  } | null;
  candidates: Array<{ canonicalSku: string; confidence: string }>;
  reasons: string[];
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const ISO_DATE_TIME_RE =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

/**
 * Pure zero-dependency validator for the JSON Schema subset used by
 * DATA_OPERATION_DEFINITIONS. Emits bounded, schema-derived hints without
 * ever echoing caller keys or values.
 */
function validateAgainstSchema(
  schema: Record<string, unknown>,
  value: unknown,
  path = "arguments",
  out: string[] = [],
): string[] {
  const push = (detail: string) => {
    if (out.length >= 4) return;
    const safePath = /^[A-Za-z0-9_.-]{1,64}$/.test(path) ? path : "arguments";
    const hint = `${safePath}: ${detail}`.slice(0, 240);
    if (!out.includes(hint)) out.push(hint);
  };

  if (Array.isArray(schema.anyOf)) {
    const matched = schema.anyOf.some(
      (branch) =>
        isPlainObject(branch) &&
        validateAgainstSchema(branch, value, path, []).length === 0,
    );
    if (!matched) push("does not match any allowed value shape");
    return out;
  }

  if (Array.isArray(schema.oneOf)) {
    let matches = 0;
    for (const branch of schema.oneOf) {
      if (
        isPlainObject(branch) &&
        validateAgainstSchema(branch, value, path, []).length === 0
      ) {
        matches += 1;
      }
    }
    if (matches !== 1) push("must match exactly one allowed input shape");
    return out;
  }

  if (Object.hasOwn(schema, "const")) {
    if (value !== schema.const) push("must match the required constant value");
    return out;
  }

  if (Array.isArray(schema.enum)) {
    if (!schema.enum.includes(value)) {
      const allowed = schema.enum
        .filter((v): v is string => typeof v === "string")
        .slice(0, 8);
      push(
        allowed.length
          ? `must be one of: ${allowed.join(", ")}`
          : "must match an allowed value",
      );
    }
    return out;
  }

  const rawType = schema.type;
  if (Array.isArray(rawType)) {
    const matched = rawType.some((branchType) => {
      if (typeof branchType !== "string") return false;
      return (
        validateAgainstSchema(
          { ...schema, type: branchType },
          value,
          path,
          [],
        ).length === 0
      );
    });
    if (!matched) push("does not match any allowed type");
    return out;
  }
  const expectedType = rawType;
  if (expectedType === "null") {
    if (value !== null) push("must be of type null");
    return out;
  }
  if (expectedType === "boolean") {
    if (typeof value !== "boolean") push("must be of type boolean");
    return out;
  }
  if (expectedType === "integer") {
    if (typeof value !== "number" || !Number.isInteger(value)) {
      push("must be of type integer");
      return out;
    }
    if (typeof schema.minimum === "number" && value < schema.minimum) {
      push(`must satisfy minimum ${schema.minimum}`);
    }
    if (typeof schema.maximum === "number" && value > schema.maximum) {
      push(`must satisfy maximum ${schema.maximum}`);
    }
    return out;
  }
  if (expectedType === "number") {
    if (typeof value !== "number" || !Number.isFinite(value)) {
      push("must be of type number");
      return out;
    }
    if (typeof schema.minimum === "number" && value < schema.minimum) {
      push(`must satisfy minimum ${schema.minimum}`);
    }
    if (typeof schema.maximum === "number" && value > schema.maximum) {
      push(`must satisfy maximum ${schema.maximum}`);
    }
    return out;
  }
  if (expectedType === "string") {
    if (typeof value !== "string") {
      push("must be of type string");
      return out;
    }
    if (typeof schema.minLength === "number" && value.length < schema.minLength) {
      push(`must satisfy minLength ${schema.minLength}`);
    }
    if (typeof schema.maxLength === "number" && value.length > schema.maxLength) {
      push(`must satisfy maxLength ${schema.maxLength}`);
    }
    if (typeof schema.pattern === "string") {
      if (!new RegExp(schema.pattern).test(value)) {
        push("does not match the required format");
      }
    }
    if (schema.format === "date") {
      if (
        !ISO_DATE_RE.test(value) ||
        !Number.isFinite(Date.parse(`${value}T00:00:00.000Z`))
      ) {
        push("does not match the required date format");
      }
    }
    if (schema.format === "date-time") {
      if (!ISO_DATE_TIME_RE.test(value) || !Number.isFinite(Date.parse(value))) {
        push("does not match the required date-time format");
      }
    }
    return out;
  }
  if (expectedType === "array") {
    if (!Array.isArray(value)) {
      push("must be of type array");
      return out;
    }
    if (typeof schema.minItems === "number" && value.length < schema.minItems) {
      push(`must satisfy minItems ${schema.minItems}`);
    }
    if (typeof schema.maxItems === "number" && value.length > schema.maxItems) {
      push(`must satisfy maxItems ${schema.maxItems}`);
    }
    if (isPlainObject(schema.items)) {
      for (let i = 0; i < value.length && out.length < 4; i += 1) {
        validateAgainstSchema(schema.items, value[i], `${path}.${i}`, out);
      }
    }
    return out;
  }
  if (expectedType === "object") {
    if (!isPlainObject(value)) {
      push("must be of type object");
      return out;
    }
    const props = isPlainObject(schema.properties) ? schema.properties : {};
    if (schema.additionalProperties === false) {
      for (const key of Object.keys(value)) {
        if (!Object.hasOwn(props, key)) {
          push("contains an unsupported property");
          break;
        }
      }
    }
    if (Array.isArray(schema.required)) {
      for (const reqKey of schema.required) {
        if (typeof reqKey === "string" && !Object.hasOwn(value, reqKey)) {
          push(`missing required property "${reqKey}"`);
        }
      }
    }
    if (isPlainObject(schema.dependentRequired)) {
      for (const [trigger, deps] of Object.entries(schema.dependentRequired)) {
        if (Object.hasOwn(value, trigger) && Array.isArray(deps)) {
          for (const dep of deps) {
            if (typeof dep === "string" && !Object.hasOwn(value, dep)) {
              push(`property "${trigger}" requires "${dep}"`);
            }
          }
        }
      }
    }
    for (const [key, propSchema] of Object.entries(props)) {
      if (out.length >= 4) break;
      if (Object.hasOwn(value, key) && isPlainObject(propSchema)) {
        validateAgainstSchema(propSchema, value[key], `${path}.${key}`, out);
      }
    }
  }
  return out;
}

const validators = new Map(
  ALL_DATA_OPERATION_DEFINITIONS.map((definition) => [
    definition.name,
    {
      input: (value: unknown) =>
        validateAgainstSchema(definition.inputSchema, value, "arguments"),
      output: (value: unknown) =>
        validateAgainstSchema(definition.outputSchema, value, "result"),
    },
  ]),
);

async function defaultResolveProvider(): Promise<ProviderIdentityResolution> {
  return {
    status: "unmapped",
    printing: null,
    candidates: [],
    reasons: [
      "Published provider-product crosswalk records are not available on this deployment; supply a canonical or legacy SKU to inspect syntax and catalog mirror matches.",
    ],
  };
}

export interface DataOperationDependencies {
  authenticate: typeof resolveMemberBearer;
  authenticateDataApi?: typeof resolveDataApiBearer;
  endKey?: typeof endPresentedMemberKey;
  readsPublished?: () => boolean;
  resolveSkus: typeof resolveCardBatch;
  findCard?: typeof findCardRow;
  resolveProvider: (
    source: string,
    sourceProductId: string,
  ) => Promise<ProviderIdentityResolution>;
  readPrices: typeof readMemberPrices;
  readMarketIndices?: typeof readMarketIndices;
  readMarketPremiums?: typeof readMarketPremiums;
  readCrossMarketRadar?: typeof readCrossMarketRadar;
  readReferencePrices?: typeof readReferencePrices;
  readReferenceHistory?: typeof readReferenceHistory;
  now: () => Date;
}

const defaultDependencies: DataOperationDependencies = {
  authenticate: resolveMemberBearer,
  authenticateDataApi: resolveDataApiBearer,
  endKey: endPresentedMemberKey,
  readsPublished: () => dataApiReadsPublished(),
  resolveSkus: resolveCardBatch,
  findCard: findCardRow,
  resolveProvider: defaultResolveProvider,
  readPrices: readMemberPrices,
  readMarketIndices,
  readMarketPremiums,
  readCrossMarketRadar,
  readReferencePrices,
  readReferenceHistory,
  now: () => new Date(),
};

/** What a reader needs to recognise the card. Null where our row holds nothing.
 * Names belong to their publishers: nothing is claimed about reusing them. */
function cardNames(
  name: string | null,
  row: { set_code: string | null; set_name: string | null; card_number: string | null; rarity: string | null },
) {
  return {
    name: name || null,
    setCode: row.set_code || null,
    setName: row.set_name || null,
    cardNumber: row.card_number || null,
    rarity: row.rarity || null,
    license: "NOASSERTION",
  };
}

function freshness(
  page: MemberPricePage,
  now: Date,
): "fresh" | "stale" | "unknown" {
  if (!page.items.length) return "unknown";
  const ages = page.items.map(
    (item) => now.getTime() - Date.parse(item.sourceUpdatedAt),
  );
  if (ages.some((age) => !Number.isFinite(age) || age < 0)) return "unknown";
  return ages.some((age) => age > 86_400_000) ? "stale" : "fresh";
}

function derivedFreshness(
  dates: readonly string[],
  now: Date,
): "fresh" | "stale" | "unknown" {
  if (!dates.length) return "unknown";
  const todayUtc = Date.parse(`${now.toISOString().slice(0, 10)}T00:00:00.000Z`);
  const ages = dates.map((day) => todayUtc - Date.parse(`${day}T00:00:00.000Z`));
  if (ages.some((age) => !Number.isFinite(age) || age < 0)) return "unknown";
  // Daily derivation runs once a day (07:00 UTC); a date within 2 UTC days is fresh.
  return ages.some((age) => age > 2 * 86_400_000) ? "stale" : "fresh";
}

function derivedAvailability(
  page: DerivedPage<unknown>,
): "available" | "absent" | "unavailable" {
  if (page.status === "available") return "available";
  if (page.status === "empty") return "absent";
  return "unavailable";
}

const DERIVED_FEATURE_BY_OP: Partial<Record<string, DataApiFeature>> = {
  "market.indices": "indices",
  "market.premiums": "premiums",
  "market.radar": "cross-market-radar",
  "market.reference": "reference-prices",
  "market.reference.history": "reference-history",
};

function availability(
  page: MemberPricePage,
): "available" | "absent" | "withheld" | "unavailable" {
  return page.status === "available"
    ? "available"
    : page.status === "unavailable"
      ? "unavailable"
      : page.reason
        ? "withheld"
        : "absent";
}

function datasetAccess(entry: DatasetEntry): "public" | "member" {
  if (
    entry.distributions.some(
      (d) =>
        d.path.includes("/member-prices") ||
        d.path.includes("/account/prices"),
    )
  ) {
    return "member";
  }
  return "public";
}

function keyRefused(why: MemberKeyRefusal, agent: string | null): DataOperationError {
  const refusal = memberKeyRefusal(why, { agent });
  return new DataOperationError(401, "UNAUTHORIZED", refusal.message, undefined, undefined, refusal.reasonCode);
}

/** What key.end answers: what happened to this key, and what did not happen to
 * anything else. */
function keyEndAnswer(result: Extract<EndPresentedKeyResult, { ok: true }>): Record<string, unknown> {
  if (result.state === "not_active") {
    return {
      state: "not_active", ended: false, key: null, otherLiveKeys: null,
      explanation: "This key doesn't work here: we don't know it, or it was ended before. Nothing was changed, and asking again is safe.",
    };
  }
  const { key } = result;
  const about = { name: key.name, startsWith: key.startsWith, endsOn: key.endsAt.slice(0, 10) };
  if (result.state === "expired") {
    return {
      state: "expired", ended: false, key: about, otherLiveKeys: null,
      explanation: `This key had already ended by itself on ${memberKeyDate(key.endsAt)}, so there was nothing left to end.`,
    };
  }
  const { otherLiveKeys } = result;
  const others = otherLiveKeys === 0 ? "Your person has no other working key."
    : `Your person's ${otherLiveKeys === 1 ? "other key keeps" : `${otherLiveKeys} other keys keep`} working.`;
  const explanation = {
    live: `Nothing was changed. With confirm: true this key stops working at once and can't be brought back; without it, the key ends by itself on ${memberKeyDate(key.endsAt)}. ${others}`,
    ended: `This key no longer works, here or anywhere on cambridgetcg.com. ${others} What you already read stays where you put it. If you still have the key in your settings, take it out.`,
  }[result.state];
  return { state: result.state, ended: result.state === "ended", key: about, otherLiveKeys, explanation };
}

/** Injected dependencies are internal test/composition seams, never caller arguments. */
export function createDataOperationExecutor(
  deps: DataOperationDependencies = defaultDependencies,
) {
  return async function execute(
    name: string,
    args: unknown,
    /** agent: the app's name when its User-Agent says one we know (knownAgentName). */
    context: { authorization: string | null; agent?: string | null },
  ): Promise<{
    data: Record<string, unknown>;
    isError?: boolean;
    retryAfter?: number;
  }> {
    const definition = ALL_DATA_OPERATION_DEFINITIONS.find(
      (operation) => operation.name === name,
    );
    if (!definition) {
      throw new DataOperationError(
        404,
        "UNKNOWN_OPERATION",
        "Unknown data operation.",
      );
    }

    const agent = context.agent ?? null;
    let actor: { userId: string } | null = null;
    let keyInUse: MemberKeyInUse | null = null;
    let dataApiAuth: Extract<
      Awaited<ReturnType<typeof resolveDataApiBearer>>,
      { ok: true }
    > | null = null;

    if (definition.authority === "member-data-api") {
      const readsPublished = deps.readsPublished ?? defaultDependencies.readsPublished!;
      if (!readsPublished()) {
        throw new DataOperationError(
          404,
          "NOT_PUBLISHED",
          "Derived market data operations are not published.",
        );
      }
      const authenticateDataApi =
        deps.authenticateDataApi ?? defaultDependencies.authenticateDataApi!;
      let auth;
      try {
        auth = await authenticateDataApi(context.authorization);
      } catch {
        throw new DataOperationError(
          503,
          "AUTH_UNAVAILABLE",
          "Data-API authorization is unavailable.",
        );
      }
      if (!auth.ok) {
        if (auth.status === 401) throw keyRefused(auth.why, agent);
        if (auth.status === 429) {
          throw new DataOperationError(
            429,
            "RATE_LIMITED",
            auth.window === "minute"
              ? `${auth.limit} requests per minute per key on your plan. Retry after the reset.`
              : `${auth.limit} requests per month on your plan. The count resets at the start of next month (UTC).`,
            auth.resetSeconds,
          );
        }
        throw new DataOperationError(
          503,
          auth.code === "NOT_PROVISIONED" ? "NOT_PROVISIONED" : "DATA_UNAVAILABLE",
          auth.code === "NOT_PROVISIONED"
            ? "The data API is not provisioned yet."
            : "The data API is unavailable.",
        );
      }
      actor = auth.actor;
      keyInUse = auth.key;
      dataApiAuth = auth;
    } else if (definition.authority === "member-price-read") {
      let auth;
      try {
        auth = await deps.authenticate(context.authorization);
      } catch {
        throw new DataOperationError(
          503,
          "AUTH_UNAVAILABLE",
          "Member authorization is unavailable.",
        );
      }
      if (!auth.ok) {
        if (auth.status === 401) throw keyRefused(auth.why, agent);
        throw new DataOperationError(429, "RATE_LIMITED", "Member key request limit reached.", auth.resetSeconds);
      }
      actor = auth.actor;
      keyInUse = auth.key;
    }

    const validate = validators.get(name)!;
    const inputIssues = validate.input(args);
    if (inputIssues.length > 0) {
      throw new DataOperationError(
        400,
        "INVALID_INPUT",
        "Arguments do not match this operation's input schema.",
        undefined,
        inputIssues,
      );
    }

    const requiredFeature = DERIVED_FEATURE_BY_OP[name];
    if (
      requiredFeature &&
      dataApiAuth &&
      !dataApiAuth.entitlement.features.includes(requiredFeature)
    ) {
      throw new DataOperationError(
        403,
        "INSUFFICIENT_TIER",
        "Your plan does not include this data.",
      );
    }

    const input = args as Record<string, unknown>;
    const now = deps.now();
    let result: Record<string, unknown>;
    let retryAfter: number | undefined;

    try {
      if (name === "key.end") {
        const endKey = deps.endKey ?? defaultDependencies.endKey!;
        const ending = await endKey(context.authorization, input.confirm === true);
        if (!ending.ok) throw keyRefused(ending.why, agent);
        result = { availability: "available", freshness: "fresh", complete: true, data: keyEndAnswer(ending) };
      } else if (name === "identity.resolve") {
        if (typeof input.sku === "string") {
          const syntax = skuIdentity(input.sku);
          const batch = await deps.resolveSkus([input.sku]);
          const match = batch.results[0];
          // The mirror stores a plain card under a longer code, so it misses
          // the plain SKU that /api/v1/universal/card answers. Ask the same
          // lookup before calling a card absent.
          const listed =
            match.status === "not_in_storefront_mirror" && deps.findCard
              ? await deps.findCard(input.sku)
              : null;
          const outage = listed?.miss?.unavailable === true;
          const absence = outage ? null : (listed?.miss?.absence ?? null);
          const others = absence?.listings ?? [];
          const card = match.status === "found" ? match.card : null;
          result = {
            availability:
              match.status === "found" ||
              match.status === "ambiguous_mirror_match" ||
              listed?.row ||
              others.length > 0
                ? "available"
                : outage
                  ? "unavailable"
                  : "absent",
            freshness: "unknown",
            complete: !outage,
            data: {
              lookup: "sku",
              syntax,
              mappingStatus: !syntax
                ? "invalid"
                : match.status === "ambiguous_mirror_match" || others.length > 0
                  ? "ambiguous"
                  : "syntax-only",
              resolution: null,
              mirror: {
                status: listed?.row
                  ? (listed.match?.matched_by ?? "found_in_catalogue")
                  : others.length > 0
                    ? "listings_only"
                    : match.status,
                storedSku: listed?.row
                  ? (listed.match?.stored_sku ?? listed.row.sku)
                  : (card?.sku ?? null),
              },
              card: listed?.row
                ? cardNames(listed.row.name_en || listed.row.card_name, listed.row)
                : card
                  ? cardNames(card.name_en || card.name, {
                      set_code: card.set.code,
                      set_name: card.set.name,
                      card_number: card.card_number,
                      rarity: card.rarity,
                    })
                  : null,
              reasons: [
                "Syntax and a local mirror match do not establish an exact external printing.",
                ...(listed?.row && listed.match ? [listed.match.basis] : []),
                ...(absence ? [WHY_MISSING[absence.reason]] : []),
                ...(others.length > 0 ? [`Ask again with one of these SKUs: ${others.slice(0, 10).join(", ")}.`] : []),
                ...(outage
                  ? ["The card catalogue could not be read just now, so this is not a claim that the card is absent."]
                  : []),
              ],
            },
          };
        } else {
          const resolution = await deps.resolveProvider(
            input.source as string,
            input.sourceProductId as string,
          );
          result = {
            availability:
              resolution.status === "unmapped" ? "absent" : "available",
            freshness: "unknown",
            complete: true,
            data: {
              lookup: "provider",
              syntax: null,
              mappingStatus: resolution.status,
              resolution,
              mirror: null,
              card: null,
              reasons: resolution.reasons,
            },
          };
        }
      } else if (
        name === "observations.read" ||
        name === "observations.explain"
      ) {
        const params = new URLSearchParams();
        for (const [key, value] of Object.entries(input)) {
          if (key === "sourceProductId" || key === "id") continue;
          params.set(key, String(value));
        }
        if (name === "observations.explain") {
          params.set("mode", "history");
          params.set("limit", "1");
        }
        // The use is chosen by the server; no tool/client argument can request display permission.
        const page = await deps.readPrices(
          actor!,
          parseMemberPriceQuery(params),
          "member-api",
        );
        if (page.paused) {
          retryAfter = 86400;
        }
        for (const observation of page.items) {
          assertPriceObservationValues(observation);
          if (!observation.permittedUses.includes("member-api")) {
            throw new Error("invalid-publication-projection");
          }
          assertMemberPricePublicProvenance(observation);
        }
        const pausedPayload = page.paused
          ? {
              source: page.paused.source,
              uses: [...page.paused.uses],
              since: page.paused.since,
            }
          : null;
        result = {
          availability: availability(page),
          freshness: freshness(page, now),
          complete: page.complete,
          data:
            name === "observations.read"
              ? {
                  observations: page.items,
                  count: page.count,
                  total: page.total,
                  nextCursor: page.nextCursor,
                  watermark: page.watermark,
                  asOf: page.asOf,
                  reason: page.reason ?? null,
                  paused: pausedPayload,
                  freshnessEvaluatedAt: now.toISOString(),
                }
              : {
                  observation: page.items[0] ?? null,
                  kind: "source-aggregate",
                  reason: page.reason ?? null,
                  paused: pausedPayload,
                  freshnessEvaluatedAt: now.toISOString(),
                  explanations: page.items.length
                    ? [
                        "This is a source-published aggregate, not an independently observed completed sale.",
                        "Native currency and metric are preserved; no exchange-rate conversion or cross-source average was applied.",
                        "Source time measures the provider update; retrieval and pagination times do not establish source freshness.",
                        "Mapping status and granularity describe different things. Unknown condition, language and finish remain unknown.",
                        "Artifact hashes identify received bytes; they do not prove the underlying source claim or provide raw-file access.",
                      ]
                    : [],
                },
        };
      } else if (name === "market.indices") {
        const params = new URLSearchParams();
        for (const [key, value] of Object.entries(input)) {
          if (value !== undefined) params.set(key, String(value));
        }
        const reader = deps.readMarketIndices ?? defaultDependencies.readMarketIndices!;
        const page = await reader(
          dataApiAuth!.actor,
          dataApiAuth!.entitlement,
          parseIndexQuery(params),
          { now },
        );
        if (page.status === "not-provisioned") {
          throw new DataOperationError(503, "NOT_PROVISIONED", "Derived market data is not provisioned yet.");
        }
        if (page.status === "unavailable") {
          throw new DataOperationError(503, "DATA_UNAVAILABLE", "Market indices are unavailable.");
        }
        result = {
          availability: derivedAvailability(page),
          freshness: derivedFreshness(page.items.map((item) => item.point.asOf), now),
          complete: page.complete,
          data: {
            items: page.items,
            count: page.count,
            nextCursor: page.nextCursor,
            ceiling: page.ceiling,
            asOf: page.asOf,
            history: page.history,
            plan: dataApiAuth!.entitlement.planId,
            derivedMarketContract: DERIVED_MARKET_METHOD_VERSION,
            dataRights: DATA_API_RIGHTS,
          },
        };
      } else if (name === "market.premiums") {
        const params = new URLSearchParams();
        for (const [key, value] of Object.entries(input)) {
          if (value !== undefined) params.set(key, String(value));
        }
        const reader = deps.readMarketPremiums ?? defaultDependencies.readMarketPremiums!;
        const page = await reader(
          dataApiAuth!.actor,
          dataApiAuth!.entitlement,
          parsePremiumQuery(params),
          { now },
        );
        if (page.status === "not-provisioned") {
          throw new DataOperationError(503, "NOT_PROVISIONED", "Derived market data is not provisioned yet.");
        }
        if (page.status === "unavailable") {
          throw new DataOperationError(503, "DATA_UNAVAILABLE", "Market premiums are unavailable.");
        }
        result = {
          availability: derivedAvailability(page),
          freshness: derivedFreshness(page.items.map((item) => item.asOf), now),
          complete: page.complete,
          data: {
            items: page.items,
            count: page.count,
            nextCursor: page.nextCursor,
            ceiling: page.ceiling,
            asOf: page.asOf,
            history: page.history,
            plan: dataApiAuth!.entitlement.planId,
            derivedMarketContract: DERIVED_MARKET_METHOD_VERSION,
            dataRights: DATA_API_RIGHTS,
          },
        };
      } else if (name === "market.radar") {
        const params = new URLSearchParams();
        for (const [key, value] of Object.entries(input)) {
          if (value !== undefined) params.set(key, String(value));
        }
        const reader = deps.readCrossMarketRadar ?? defaultDependencies.readCrossMarketRadar!;
        const page = await reader(
          dataApiAuth!.actor,
          dataApiAuth!.entitlement,
          parseRadarQuery(params),
          { now },
        );
        if (page.status === "not-provisioned") {
          throw new DataOperationError(503, "NOT_PROVISIONED", "Derived market data is not provisioned yet.");
        }
        if (page.status === "unavailable") {
          throw new DataOperationError(503, "DATA_UNAVAILABLE", "Cross-market radar is unavailable.");
        }
        result = {
          availability: derivedAvailability(page),
          freshness: derivedFreshness(page.items.map((item) => item.asOf), now),
          complete: page.complete,
          data: {
            items: page.items,
            count: page.count,
            nextCursor: page.nextCursor,
            ceiling: page.ceiling,
            asOf: page.asOf,
            history: page.history,
            plan: dataApiAuth!.entitlement.planId,
            derivedMarketContract: DERIVED_MARKET_METHOD_VERSION,
            dataRights: DATA_API_RIGHTS,
          },
        };
      } else if (name === "market.reference") {
        const params = new URLSearchParams();
        if (Array.isArray(input.skus)) {
          params.set("sku", (input.skus as string[]).join(","));
        } else {
          for (const [key, value] of Object.entries(input)) {
            if (value !== undefined) params.set(key, String(value));
          }
        }
        const reader = deps.readReferencePrices ?? defaultDependencies.readReferencePrices!;
        const page = await reader(
          dataApiAuth!.actor,
          dataApiAuth!.entitlement,
          parseReferenceQuery(params),
          { now },
        );
        if (page.status === "not-provisioned") {
          throw new DataOperationError(503, "NOT_PROVISIONED", "Derived market data is not provisioned yet.");
        }
        if (page.status === "unavailable") {
          throw new DataOperationError(503, "DATA_UNAVAILABLE", "Reference prices are unavailable.");
        }
        result = {
          availability: derivedAvailability(page),
          freshness: derivedFreshness(page.items.map((item) => item.asOf), now),
          complete: page.complete,
          data: {
            items: page.items,
            count: page.count,
            nextCursor: page.nextCursor,
            ceiling: page.ceiling,
            asOf: page.asOf,
            history: page.history,
            plan: dataApiAuth!.entitlement.planId,
            derivedMarketContract: DERIVED_MARKET_METHOD_VERSION,
            dataRights: DATA_API_RIGHTS,
          },
        };
      } else if (name === "market.reference.history") {
        const params = new URLSearchParams();
        for (const [key, value] of Object.entries(input)) {
          if (value !== undefined) params.set(key, String(value));
        }
        const reader = deps.readReferenceHistory ?? defaultDependencies.readReferenceHistory!;
        const page = await reader(
          dataApiAuth!.actor,
          dataApiAuth!.entitlement,
          parseReferenceHistoryQuery(params),
          { now },
        );
        if (page.status === "not-provisioned") {
          throw new DataOperationError(503, "NOT_PROVISIONED", "Derived market data is not provisioned yet.");
        }
        if (page.status === "unavailable") {
          throw new DataOperationError(503, "DATA_UNAVAILABLE", "Reference price history is unavailable.");
        }
        result = {
          availability: derivedAvailability(page),
          freshness: derivedFreshness(page.items.map((item) => item.asOf), now),
          complete: page.complete,
          data: {
            items: page.items,
            count: page.count,
            nextCursor: page.nextCursor,
            ceiling: page.ceiling,
            asOf: page.asOf,
            history: page.history,
            plan: dataApiAuth!.entitlement.planId,
            derivedMarketContract: DERIVED_MARKET_METHOD_VERSION,
            dataRights: DATA_API_RIGHTS,
          },
        };
      } else if (name === "account.usage") {
        const { entitlement, minute, month } = dataApiAuth!;
        result = {
          availability: "available",
          freshness: "fresh",
          complete: true,
          data: {
            plan: {
              id: entitlement.planId,
              name: DATA_API_PLANS[entitlement.planId].name,
              catalogueVersion: entitlement.catalogueVersion,
            },
            limits: {
              requestsPerMinutePerKey: entitlement.requestsPerMinutePerKey,
              requestsPerMonthPerAccount: entitlement.requestsPerMonthPerAccount,
              historyDays: entitlement.historyDays,
              maxActiveKeys: entitlement.maxActiveKeys,
              maxBatchResolveSize: entitlement.maxBatchResolveSize,
              maxActiveAlerts: entitlement.maxActiveAlerts,
            },
            features: [...entitlement.features],
            minute,
            month,
            key: {
              name: dataApiAuth!.key.name,
              endsOn: dataApiAuth!.key.endsAt.slice(0, 10),
              daysLeft: memberKeyDaysLeft(dataApiAuth!.key.endsAt, now.getTime()),
            },
            metering: DATA_API_METERING,
          },
        };
      } else {
        const datasets = DATASETS.map((entry) => ({
          id: entry.id,
          name: entry.name,
          availability: entry.availability,
          access: datasetAccess(entry),
          license: entry.license,
          recordsPublished: entry.recordsPublished,
          distributions: entry.distributions.map((distribution) => ({
            kind: distribution.kind,
            url: distribution.path,
            label: distribution.label,
          })),
        }));
        const selected = datasets.filter(
          (entry) => !input.id || entry.id === input.id,
        );
        result = {
          availability: selected.length ? "available" : "absent",
          freshness: "unknown",
          complete: true,
          data: {
            metadataLicense: "CC0-1.0",
            recordsLicense:
              "Source-specific; metadata licensing does not license records.",
            datasets: selected,
          },
        };
      }
    } catch (error) {
      if (error instanceof DataOperationError) throw error;
      if (error instanceof DataApiQueryError) {
        throw new DataOperationError(error.status, error.code, error.message);
      }
      if (error instanceof MemberPriceQueryError) {
        throw new DataOperationError(400, "INVALID_INPUT", error.message);
      }
      throw new DataOperationError(
        503,
        "DATA_UNAVAILABLE",
        "The requested data operation is unavailable.",
      );
    }

    const notice = keyInUse ? memberKeyEndingNotice(keyInUse, now.getTime(), agent) : null;
    const data: Record<string, unknown> = {
      schemaVersion: DATA_OPERATION_VERSION,
      operation: name,
      ...result,
      ...(notice ? { notice } : {}),
    };
    if (validate.output(data).length > 0) {
      throw new DataOperationError(
        503,
        "INVALID_RESULT",
        "The data operation could not produce a valid result.",
      );
    }
    return {
      data,
      ...(data.availability === "unavailable" ? { isError: true } : {}),
      ...(retryAfter !== undefined ? { retryAfter } : {}),
    };
  };
}

export const executeDataOperation = createDataOperationExecutor();
