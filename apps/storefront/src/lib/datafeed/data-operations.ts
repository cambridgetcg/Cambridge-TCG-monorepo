import "server-only";
import { skuIdentity } from "@cambridge-tcg/sku";
import { assertPriceObservationValues } from "@cambridge-tcg/data-spec";
import { assertMemberPricePublicProvenance } from "@/lib/prices/member-price-provenance";
import { resolveCardBatch } from "@/lib/catalog/card-batch";
import { DATASETS, type DatasetEntry } from "@/lib/datasets";
import { resolveMemberBearer } from "./member-keys";
import {
  parseMemberPriceQuery,
  readMemberPrices,
  MemberPriceQueryError,
  type MemberPricePage,
} from "@/lib/prices/member-feed";
import {
  DATA_OPERATION_DEFINITIONS,
  DATA_OPERATION_VERSION,
} from "./data-operation-contracts";
export { listDataOperations } from "./data-operation-contracts";

export class DataOperationError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly retryAfter?: number,
    public readonly issues?: readonly string[],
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

  const expectedType = schema.type;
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
  DATA_OPERATION_DEFINITIONS.map((definition) => [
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
  resolveSkus: typeof resolveCardBatch;
  resolveProvider: (
    source: string,
    sourceProductId: string,
  ) => Promise<ProviderIdentityResolution>;
  readPrices: typeof readMemberPrices;
  now: () => Date;
}

const defaultDependencies: DataOperationDependencies = {
  authenticate: resolveMemberBearer,
  resolveSkus: resolveCardBatch,
  resolveProvider: defaultResolveProvider,
  readPrices: readMemberPrices,
  now: () => new Date(),
};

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

/** Injected dependencies are internal test/composition seams, never caller arguments. */
export function createDataOperationExecutor(
  deps: DataOperationDependencies = defaultDependencies,
) {
  return async function execute(
    name: string,
    args: unknown,
    context: { authorization: string | null },
  ): Promise<{
    data: Record<string, unknown>;
    isError?: boolean;
    retryAfter?: number;
  }> {
    const definition = DATA_OPERATION_DEFINITIONS.find(
      (operation) => operation.name === name,
    );
    if (!definition) {
      throw new DataOperationError(
        404,
        "UNKNOWN_OPERATION",
        "Unknown data operation.",
      );
    }

    let actor: { userId: string } | null = null;
    if (definition.authority === "member-price-read") {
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
        throw new DataOperationError(
          auth.status,
          auth.status === 429 ? "RATE_LIMITED" : "UNAUTHORIZED",
          auth.status === 429
            ? "Member key request limit reached."
            : "A valid member price-read key is required.",
          auth.resetSeconds,
        );
      }
      actor = auth.actor;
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

    const input = args as Record<string, unknown>;
    const now = deps.now();
    let result: Record<string, unknown>;
    let retryAfter: number | undefined;

    try {
      if (name === "identity.resolve") {
        if (typeof input.sku === "string") {
          const syntax = skuIdentity(input.sku);
          const batch = await deps.resolveSkus([input.sku]);
          const match = batch.results[0];
          result = {
            availability:
              match.status === "found" ||
              match.status === "ambiguous_mirror_match"
                ? "available"
                : "absent",
            freshness: "unknown",
            complete: true,
            data: {
              lookup: "sku",
              syntax,
              mappingStatus: !syntax
                ? "invalid"
                : match.status === "ambiguous_mirror_match"
                  ? "ambiguous"
                  : "syntax-only",
              resolution: null,
              mirror: {
                status: match.status,
                storedSku: match.status === "found" ? match.card.sku : null,
              },
              reasons: [
                "Syntax and a local mirror match do not establish an exact external printing.",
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
      if (error instanceof MemberPriceQueryError) {
        throw new DataOperationError(400, "INVALID_INPUT", error.message);
      }
      throw new DataOperationError(
        503,
        "DATA_UNAVAILABLE",
        "The requested data operation is unavailable.",
      );
    }

    const data: Record<string, unknown> = {
      schemaVersion: DATA_OPERATION_VERSION,
      operation: name,
      ...result,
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
