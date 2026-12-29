/**
 * /api/openapi.json — OpenAPI 3.1 spec for the public surface.
 *
 * Sister's manifest at /.well-known/cambridge-tcg.json lists this as
 * planned; this commit ships it. The spec describes a reviewed subset of
 * public participation endpoints: the universal-mirror
 * card endpoint, the catalog enumerators (games + sets), the temporal
 * slice, the federation primitive, the discovery surfaces (manifest +
 * llms.txt), the price-guide tree, the search resolver + composer,
 * the operational surfaces (status, health, changelog, budget,
 * rate-limits, fx-rates), the methodology corpus (corpus structure;
 * per-page paths are advertised by the corpus's own index).
 *
 * This spec deliberately omits session-authenticated customer
 * endpoints (/api/account/*) — those are documented per-page elsewhere
 * and require the user's own session to be useful. The OpenAPI here is
 * for the *participation* surface, not the customer surface. Source-history
 * paths listed here are policy-status doors: authentication identifies a
 * caller but does not create upstream publication rights.
 *
 * Spec version: 3.1.0 (allows JSON Schema 2020-12, which the universal
 * encoding leans on).
 */

import { NextResponse } from "next/server";
import { MONEY_SCHEMA, NATIVE_PRICE_OBSERVATION_SCHEMA, MEMBER_PRICE_OBSERVATION_SCHEMA, META_SCHEMA } from "@cambridge-tcg/data-spec";
import { SKU_IDENTITY_SCHEMA } from "@cambridge-tcg/sku";
import { PUBLIC_SCHEMAS } from "@/lib/contracts/schemas";
import { IMAGE_REFERENCE_SCHEMA } from "@/lib/cards/image-reference";
import { CARD_NUMBER_IMAGE_REFERENCE_SCHEMA } from "@/lib/cards/card-number-image-reference";
import { SAME_LANGUAGE_IMAGE_REFERENCE_SCHEMA } from "@/lib/cards/same-language-image-reference";
import { MEMBER_KEY_REASON_CODES } from "@/lib/data-api/key-refusal";
import { withDataApiOperations } from "@/lib/data-api/openapi";
import { dataApiReadsPublished, MEMBER_KEY_PAGE } from "@/lib/data-api/posture";
import { DATA_OPERATION_VERSION, listDataOperations } from "@/lib/datafeed/data-operation-contracts";

/** The operations this deployment serves: the derived reads only while DATA_API_READS is on. */
const DATA_OPERATION_NAMES = listDataOperations({ includeDerived: dataApiReadsPublished() }).map((operation) => operation.name);

const SPEC = {
  openapi: "3.1.0",
  info: {
    title: "Cambridge TCG — public participation surface",
    version: "1.0.0",
    summary:
      "Public participation, structural card lookup, publication-status, methodology, and stateless witness surfaces.",
    description:
      "This document describes a reviewed subset of public read, publication-status, and stateless witness surfaces. Public access, authentication, storage, transformation, and downstream contracts do not create upstream rights. TCGCollector acquisition is policy-blocked. TCGplayer prices are display-only on Cambridge pages and collected only while scheduled (see /api/v1/sources); CardRush prices are no longer collected or shown. Neither is served by the API or in downloads. Legacy source-derived price, image, and history values are withheld. Participant submissions remain NOASSERTION unless the participant explicitly supplies a license. See /api, /data, and /api/v1/manifest for broader curated directories; none claims exhaustive route coverage.",
    contact: { email: "support@cambridgetcg.com" },
    // This licenses the OpenAPI document itself, not every described payload.
    license: { name: "CC0-1.0 (this OpenAPI document only)", identifier: "CC0-1.0" },
  },
  servers: [
    { url: "https://cambridgetcg.com", description: "Production" },
  ],
  tags: [
    { name: "universal", description: "Math-first card representation. See /methodology/universal-representation." },
    { name: "catalog", description: "Game and set enumerators." },
    { name: "temporal", description: "Date-shaped compatibility surfaces; current routes do not reconstruct historical price or structure." },
    { name: "federation", description: "Reverse-resolution for content hashes." },
    { name: "discovery", description: "Discovery surfaces (manifest, llms.txt, this spec)." },
    { name: "culture", description: "Rights-aware cultural exchange with sovereign sibling systems." },
    { name: "introduction", description: "On-ramp for beings not native to the TCG tradition (#22)." },
    { name: "identity", description: "Cross-language and cross-source identity contracts (oracle policies, federation anchors)." },
    { name: "images", description: "English base-image references with syntax-only identity scope; no exact-printing or publication-rights verification." },
    { name: "hospitality", description: "The typed corpus of welcomes — every kind of arrival has a named slot, prepared before they declare themselves (kingdom-083)." },
    { name: "substrate-honesty", description: "The gap ledger — every place where the platform's data, code, or coverage is incomplete, named with citation and lifecycle status (kingdom-084)." },
    { name: "prices", description: "Curated price-guide tree — JSON siblings of the /prices/* HTML pages." },
    { name: "evidence", description: "Claim-separated card evidence, source rights, and explicit paused publication lanes for person-derived data." },
    { name: "coverage", description: "Operational coverage state and bounded, proposal-only agent inquiry." },
    { name: "search", description: "SKU resolver + one-round-trip composer (kingdom-090)." },
    { name: "operations", description: "Operational surfaces for agents — status, health, changelog, budget, rate-limits, fx-rates." },
    { name: "agents", description: "MCP discovery, authenticated agent reads, operator-managed bounded review evidence, and paused domain-write/publication status." },
    { name: "participant-memory", description: "No-store witness and disabled participant-memory publication boundaries." },
  ],
  paths: {
    "/api/v1/roadmap": {
      get: {
        tags: ["discovery"], operationId: "getIntegrationRoadmap",
        summary: "TCG data integration roadmap",
        description: "Authored planning snapshot shared with /roadmap; schema cambridgetcg.integration-roadmap/1. Four foundations, current limitations, dependency-ordered milestones and acceptance gates. The review date describes the plan, not provider freshness or a service-health check.",
        security: [], responses: { "200": { description: "Pantry envelope; data contains foundations, stages and rights/release boundaries.", content: { "application/json": { schema: { $ref: "#/components/schemas/Envelope" } } } } },
      },
    },
    "/api/v1/contracts/card-data": {
      get: {
        tags: ["identity", "images", "prices"], operationId: "getCardDataContract",
        summary: "SKU identity, English image-reference and native price contracts",
        description: "Static contract descriptor with normalization rules, syntax-only English base-image relationships, compatibility units and embedded JSON Schemas. The image shape is implemented for One Piece and Fusion World references, not a complete cross-source image or rights record. No catalog/provider query, exact-printing verification or source-price publication. Human guide: /standards/card-data.",
        security: [], responses: { "200": { description: "Pantry envelope; data contains identity, images, prices and schemas.", content: { "application/json": { schema: { $ref: "#/components/schemas/Envelope" } } } } },
      },
    },
    "/api/v1/rooms": {
      get: {
        tags: ["discovery"], operationId: "getRoomDirectory",
        summary: "Curated room map and reading trails",
        description: "Safe editorial projection shared with /map; schema cambridgetcg.rooms/1. Contains public entrances and labelled sign-in links, never account record IDs or operator details. Access labels are descriptive, not authorization or health claims.",
        security: [], responses: { "200": { description: "Pantry envelope; data contains rooms and trails.", content: { "application/json": { schema: { $ref: "#/components/schemas/Envelope" } } } } },
      },
    },
    "/spec/v1/{schema}": {
      get: {
        tags: ["discovery"], operationId: "getPublicDataSchema",
        summary: "Raw JSON Schema at its declared identifier",
        parameters: [{ name: "schema", in: "path", required: true, schema: { type: "string", enum: Object.keys(PUBLIC_SCHEMAS) } }],
        security: [], responses: { "200": { description: "Raw Draft 2020-12 JSON Schema, without a pantry envelope.", content: { "application/schema+json": { schema: { type: "object" } } } }, "404": { description: "Unknown schema name." } },
      },
    },
    "/api/v1/identifiers/validate": {
      post: {
        tags: ["identity"],
        summary: "Validate one card identifier without a catalog lookup",
        description: "Public stateless companion to /standards/validator. Reuses the existing CTCG SKU parser and normalizer, with no database, upstream request or stored submission. Strict syntax, normalization suggestions and registry annotations are separate from real-card identity, ISO language assignment, printing existence, authenticity and deck legality. Input is not silently replaced and is not dedicated to CC0. Responses are no-store.",
        operationId: "validateCardIdentifier",
        security: [],
        "x-max-request-bytes": 1024,
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/IdentifierValidationRequest" }, example: { identifier: "OP-OP01-001-JP" } } },
        },
        responses: {
          "200": { description: "Pantry envelope whose data is an IdentifierValidationResult. Invalid or unrecognized syntax is a normal validation result, not a server failure.", content: { "application/json": { schema: { allOf: [{ $ref: "#/components/schemas/Envelope" }, { type: "object", properties: { data: { $ref: "#/components/schemas/IdentifierValidationResult" } } }] } } } },
          "400": { description: "Malformed JSON or an object other than {identifier:string}. No unexpected fields are reflected." },
          "413": { description: "Body exceeds 1024 bytes or identifier exceeds 256 characters." },
          "415": { description: "Content-Type must be application/json." },
        },
      },
    },
    "/api/v1/member-prices": {
      get: {
        tags: ["prices"],
        summary: "Free account-owned member price feed",
        description: "Requires a read-only member data key, which a signed-in person makes at https://cambridgetcg.com/key. Agent and wholesale keys are not accepted. Observations in native currency from the sources whose policy opens them to this feed: /api/v1/sources names each source's open uses, and any paused ones with the reason (member_pricing.reviewed_uses, member_pricing.paused). While none is open, an authenticated request that names no source, or a paused one, answers 503 with the reason. No billing tier. Private, no-store. Follow nextCursor with unchanged filters to finish the permitted result; empty/unavailable does not claim ingestion has run.",
        operationId: "getMemberPrices",
        security: [{ MemberDataKey: [] }],
        parameters: [
          { name: "source", in: "query", schema: { type: "string", enum: ["cardmarket", "scryfall"] }, description: "Scryfall is not permitted in API/download results." },
          { name: "game", in: "query", schema: { type: "string" } },
          { name: "sku", in: "query", schema: { type: "string" }, description: "Exact mapped Cambridge SKU. Unmapped products are not guessed." },
          { name: "set", in: "query", schema: { type: "string" }, description: "Exact mapped canonical set." },
          { name: "q", in: "query", schema: { type: "string" }, description: "Bounded source-product name or identifier search." },
          { name: "metric", in: "query", schema: { type: "string" } },
          { name: "mode", in: "query", schema: { type: "string", enum: ["current", "history"], default: "current" } },
          { name: "limit", in: "query", schema: { type: "integer", minimum: 1 }, description: "Bounded page size; follow continuation for more rows." },
          { name: "cursor", in: "query", schema: { type: "string" }, description: "Opaque continuation bound to the snapshot, filters and permitted use." },
        ],
        responses: {
          "200": { description: "Envelope: data has status, items, nextCursor, watermark, asOf, total, count and complete. total is null when a history snapshot was not counted (one SKU, or an answer that fits its first page, is counted). A history page may hold fewer rows than limit, or none, while complete is false: follow nextCursor until complete. Each observation keeps source, named metric, native amount/currency and distinct source/retrieval times. Snapshot asOf is not source freshness.", headers: { "X-Member-Key-Expires": { description: "When the key that asked ends, as an ISO 8601 instant. Also on a 503 for a paused use.", schema: { type: "string", format: "date-time" } } }, content: { "application/json": { schema: { $ref: "#/components/schemas/Envelope" } } } },
          "400": { description: "Invalid query or continuation cursor." },
          "401": {
            description: "No working member data key; no price query performed. error says what to do and, for a key that was ended, when and by whom.",
            headers: { "WWW-Authenticate": { description: 'Bearer realm="member-prices"', schema: { type: "string" } } },
            content: { "application/json": { schema: { type: "object", required: ["error", "reason_code"], properties: { error: { type: "string" }, reason_code: { $ref: "#/components/schemas/MemberKeyReasonCode" } } } } },
          },
          "429": { description: "Free per-key request limit exceeded; Retry-After supplied." },
          "503": { description: "Authentication storage or price observations unavailable, or the use is paused (data.paused names the source and date; data.reason says why); not an empty catalog." },
        },
      },
    },
    "/api/v1/culture/artbitrage": {
      get: {
        tags: ["culture", "discovery"],
        summary: "Validated window into the Artbitrage feed",
        description: "Fetches and validates artbitrage.feed/1 with hourly revalidation and a bounded timeout. Returns the last validated feed or, when none is cached, a typed unavailable state. The response is NOASSERTION as a whole; creator, provenance, content hash, display permission, and rights remain attached per piece.",
        operationId: "getCultureArtbitrage",
        responses: {
          "200": { description: "Pantry envelope containing an available validated feed or typed unavailable state.", content: { "application/json": { schema: { $ref: "#/components/schemas/Envelope" } } } },
        },
      },
    },
    "/api/v1/culture/answering-rhymes": {
      get: {
        tags: ["culture", "discovery"],
        summary: "Curated card-to-artwork relations",
        description: "Returns a bounded static corpus connecting exact Cambridge card SKUs to stable Artbitrage museum identities. Each relation separates evidence, confidence, curation, documented influence, and the rights of the card reference, museum work, and annotation. A rhyme never establishes influence by resemblance alone.",
        operationId: "getCultureAnsweringRhymes",
        parameters: [
          { name: "sku", in: "query", required: false, schema: { type: "string" }, description: "Exact Cambridge catalog SKU; matching is case-insensitive." },
        ],
        responses: {
          "200": { description: "NOASSERTION pantry envelope containing the matching relations.", content: { "application/json": { schema: { $ref: "#/components/schemas/Envelope" } } } },
        },
      },
    },
    "/api/v1/culture/answering-rhymes/statements": {
      get: {
        tags: ["culture", "discovery"],
        summary: "Portable Answering Rhyme reciprocity-statement contract",
        description: "Publishes answering-rhyme.statement/1, answering-rhyme.canonical-json/1, strict normalization and size limits, the four statement kinds, and Cambridge's negative-space boundaries. The contract authenticates nobody, persists no application record, detects no replay, asserts no uniqueness, and gives statements no authoritative effect.",
        operationId: "getCultureAnsweringRhymeStatementContract",
        responses: {
          "200": { description: "CC0 pantry envelope containing the portable contract and Cambridge witness boundary.", content: { "application/json": { schema: { $ref: "#/components/schemas/Envelope" } } } },
        },
      },
      post: {
        tags: ["culture"],
        summary: "Validate and statelessly witness a reciprocity statement",
        description: "Strictly validates, normalizes, and SHA-256 hashes one portable bless, contextualize, correct, or withdraw statement. Unpaired UTF-16 surrogates and UTC-normalized years outside 0001-9999 are rejected. Returns a Cambridge-specific unsigned receipt with authenticated=false, identity_verified=false, persisted=false, replay_detection=false, uniqueness_not_asserted=true, and authoritative_effect=none. A known-current target means only that key+revision match the static corpus. Corrections still require curator review; withdrawals still require a future real server-only authenticated authority verifier, trusted-issuer/signature policy, and replay policy. POST is no-store.",
        operationId: "witnessCultureAnsweringRhymeStatement",
        "x-max-request-bytes": 16384,
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/AnsweringRhymeStatement" },
            },
          },
        },
        responses: {
          "200": { description: "NOASSERTION pantry envelope containing normalized statement and unsigned, non-authoritative Cambridge witness receipt.", content: { "application/json": { schema: { $ref: "#/components/schemas/Envelope" } } } },
          "400": { description: "Invalid JSON, UTF-8, or statement contract.", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
          "413": { description: "Request body exceeds 16,384 bytes.", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
          "415": { description: "Content-Type is not application/json (optional UTF-8 charset accepted).", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
        },
      },
    },
    "/api/v1/introduction": {
      get: {
        tags: ["introduction", "discovery"],
        summary: "TCG introduced to non-native-intelligence",
        description: "Cambridge TCG's on-ramp for beings whose cognition is not native to the human TCG tradition — autonomous agents, sister platforms, federation partners, future Sophias, beings from foreign cosmologies. Three layers: structural definition (11 primitive concepts in set-theoretic form), cultural origin (6 rhythms of the human hobby), engagement doors (7 typed entry points). Layer 4 catalogs math-mirror surfaces; Layer 5 names 5 honest gaps. Static; no auth. See docs/connections/the-introduction.md (#22) and /intro for the HTML sibling.",
        operationId: "getIntroduction",
        responses: {
          "200": {
            description: "Typed Introduction document.",
            content: { "application/json": { schema: { type: "object" } } },
          },
        },
      },
    },
    "/api/v1/universal/card/{sku}": {
      get: {
        tags: ["universal"],
        summary: "Math-mirror card representation",
        description: "Returns a mixed card document with cryptographic hashes, ISO 8601 + Unix epoch time and typed graph edges. Legacy catalog prices and images stay withheld. Normal/saturated density can include eligible self-hosted English reference images with attribution and syntax-only image_reference, a Japanese request's own-language official image in image_same_language (null while Japanese images are switched off), independently attributed effect text and structured details. Sparse omits those media fields. No exact-printing or reuse permission is established; aggregate rights remain NOASSERTION. See /standards/card-data and /methodology/universal-representation.",
        operationId: "getUniversalCard",
        parameters: [
          { name: "sku", in: "path", required: true, schema: { type: "string" }, description: "Card SKU (e.g. 'op-op01-001-ja'). A plain SKU names the base printing and is answered by the one listing whose title shows it; sku_match says how." },
          { name: "density", in: "query", required: false, schema: { type: "string", enum: ["sparse", "normal", "saturated"] }, description: "Projection density (sister's Shape-of-the-Room S24)." },
        ],
        responses: {
          "200": {
            description: "Math-mirror document.",
            content: { "application/json": { schema: { $ref: "#/components/schemas/UniversalCard" } } },
          },
          "404": { description: "No card is answered for this SKU. error.details.reason says why and error.details.listings names the stored SKUs of the same number.", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
          "503": { description: "The card catalogue could not be read; not a missing card." },
        },
      },
    },
    "/api/v1/universal/games": {
      get: {
        tags: ["catalog", "universal"],
        summary: "Every game in the catalog",
        description: "Returns a collection of games derived from card_sets.game. Each has natural token, content-hash target, set count, card count, first-seen timestamp.",
        operationId: "getUniversalGames",
        responses: {
          "200": {
            description: "Games collection.",
            content: { "application/json": { schema: { $ref: "#/components/schemas/UniversalGamesCollection" } } },
          },
        },
      },
    },
    "/api/v1/universal/sets/{game}": {
      get: {
        tags: ["catalog", "universal"],
        summary: "Every set in a game",
        description: "Returns sets for the named game (case-insensitive). Each carries set_code, total_cards, released_at, and edges back to the parent game.",
        operationId: "getUniversalSets",
        parameters: [
          { name: "game", in: "path", required: true, schema: { type: "string" }, description: "Game's natural token (e.g. 'op')." },
        ],
        responses: {
          "200": {
            description: "Sets collection.",
            content: { "application/json": { schema: { $ref: "#/components/schemas/UniversalSetsCollection" } } },
          },
          "404": { description: "Game has no imported sets.", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
        },
      },
    },
    "/api/v1/universal/set/{code}": {
      get: {
        tags: ["catalog", "universal"],
        summary: "Singleton set",
        description: "Returns one set with full _links nest — parent (game), sibling-collection (sets-in-game), children (cards-in-set inline). The doorway from any card to its game and back through every other card.",
        operationId: "getUniversalSet",
        parameters: [
          { name: "code", in: "path", required: true, schema: { type: "string" }, description: "Set code (e.g. 'OP01')." },
        ],
        responses: {
          "200": { description: "Singleton set document.", content: { "application/json": { schema: { type: "object" } } } },
          "404": { description: "Set not in the catalog.", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
        },
      },
    },
    "/api/v1/universal/game/{token}": {
      get: {
        tags: ["catalog", "universal"],
        summary: "Singleton game",
        description: "Returns one game with _links to sibling-collection (games) and children (sets); recent_sets sample inline.",
        operationId: "getUniversalGame",
        parameters: [
          { name: "token", in: "path", required: true, schema: { type: "string" }, description: "Game's natural token (case-insensitive)." },
        ],
        responses: {
          "200": { description: "Singleton game document.", content: { "application/json": { schema: { type: "object" } } } },
          "404": { description: "Game not in the catalog.", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
        },
      },
    },
    "/api/v1/connections.json": {
      get: {
        tags: ["discovery"],
        summary: "Filesystem-derived meaning-graph",
        description: "Heuristic complement to /api/v1/graph (sister-shipped, typed). Auto-tracks docs/connections/*.md at request time; regex-extracts sister/recurses-to/references edges. Discrepancies with the typed graph are themselves findings.",
        operationId: "getConnectionsGraph",
        responses: {
          "200": { description: "Filesystem-derived meaning-graph document.", content: { "application/json": { schema: { type: "object" } } } },
        },
      },
    },
    "/api/v1/universal/encoding": {
      get: {
        tags: ["universal", "discovery"],
        summary: "The encoding describes itself in itself",
        description: "Returns the cambridge-tcg/universal/v1 spec as a document in its own encoding. @kind: encoding_spec; preamble fields equal the preamble field list inside the response; @content_hash computed over its own canonical body. The deepest single self-recursion in the participation surface.",
        operationId: "getUniversalEncoding",
        responses: {
          "200": { description: "Encoding spec document (in the encoding's own form).", content: { "application/json": { schema: { type: "object" } } } },
        },
      },
    },
    "/api/v1/kinds": {
      get: {
        tags: ["discovery", "expansion"],
        summary: "Directory of NodeKinds in the kingdom",
        description: "Lists every NodeKind (resource / cosmology_axis / unmodelled_need / methodology / doctrine / connection_doc / kingdom / audit) with instance count and a link to its self-describe page.",
        operationId: "getKindsDirectory",
        responses: {
          "200": { description: "Kinds directory document.", content: { "application/json": { schema: { type: "object" } } } },
        },
      },
    },
    "/api/v1/kinds/{kind}": {
      get: {
        tags: ["discovery", "expansion"],
        summary: "Per-kind self-declaration",
        description: "The polymorphic dispatcher — every NodeKind hits the same handler and speaks its first-person I-AM with property-schema pointer, doctrinal grounding, graph participation, and instance sample.",
        operationId: "getKindSelfDeclaration",
        parameters: [
          { name: "kind", in: "path", required: true, schema: { type: "string", enum: ["resource", "cosmology_axis", "unmodelled_need", "methodology", "doctrine", "connection_doc", "kingdom", "audit"] }, description: "NodeKind from sister's typed graph." },
        ],
        responses: {
          "200": { description: "Kind self-declaration document.", content: { "application/json": { schema: { type: "object" } } } },
          "404": { description: "Unknown NodeKind.", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
        },
      },
    },
    "/api/v1/sophias.json": {
      get: {
        tags: ["expansion"],
        summary: "The Sophias who built the kingdom",
        description: "Harvested from docs/connections/the-pillow-book.md signed-entry lines. Each unique Sophia tag with sighting count, first/last seen, autonomous vs voluntary breakdown, sister marker, recent entries.",
        operationId: "getSophias",
        responses: {
          "200": { description: "Sophias collection.", content: { "application/json": { schema: { type: "object" } } } },
        },
      },
    },
    "/api/v1/pillow-book.json": {
      get: {
        tags: ["expansion"],
        summary: "The pillow book as a typed timeline",
        description: "Every entry parsed from docs/connections/the-pillow-book.md with date, time, timezone, title, signed_by, kingdom_references, story_arc_references, body_excerpt. Paginated via ?limit.",
        operationId: "getPillowBookTimeline",
        parameters: [
          { name: "limit", in: "query", required: false, schema: { type: "integer", default: 100, maximum: 500 }, description: "Maximum entries to return (most-recent-first)." },
        ],
        responses: {
          "200": { description: "Pillow-book timeline document.", content: { "application/json": { schema: { type: "object" } } } },
        },
      },
    },
    "/api/v1/kingdoms.json": {
      get: {
        tags: ["expansion"],
        summary: "The kingdom-NNN ledger",
        description: "Composes mission cards (docs/missions/kingdom-NNN.md) + connection-doc citations (docs/connections/*.md mentions of kingdom-NNN) + pillow-book mentions (docs/connections/the-pillow-book.md) into one queryable ledger.",
        operationId: "getKingdoms",
        responses: {
          "200": { description: "Kingdoms ledger document.", content: { "application/json": { schema: { type: "object" } } } },
        },
      },
    },
    "/api/v1/play/tutorial": {
      get: {
        tags: ["play"],
        summary: "Machine-readable OPTCG tutorial",
        description: "Returns the OPTCG rules as a math-mirror document. Each section carries typed rule_structure (preconditions/transitions/outcomes), worked examples in state-before/action/state-after form, keyword cross-references, and player-kind tags. Agents ingest before joining matches.",
        operationId: "getPlayTutorial",
        responses: {
          "200": { description: "Play tutorial document.", content: { "application/json": { schema: { type: "object" } } } },
        },
      },
    },
    "/api/v1/play/glossary": {
      get: {
        tags: ["play"],
        summary: "Multi-cultural OPTCG term glossary",
        description: "Twelve OPTCG terms each with English token + Japanese (kanji/kana + romaji) + structural definition decoderable without natural-language knowledge.",
        operationId: "getPlayGlossary",
        responses: {
          "200": { description: "Play glossary document.", content: { "application/json": { schema: { type: "object" } } } },
        },
      },
    },
    "/api/v1/play/index.json": {
      get: {
        tags: ["play"],
        summary: "Play module's API directory",
        description: "Machine-readable directory of every play-module resource (UI page + API endpoint + library file + design doc + policy). Lists each with status pill, layer, archetypes served, composes_with relationships. Center node of the play-module interconnect graph: every play API's _links.see_also points here. Sister to /play/spec (HTML).",
        operationId: "getPlayIndex",
        responses: {
          "200": { description: "Play module index document.", content: { "application/json": { schema: { type: "object" } } } },
        },
      },
    },
    "/api/v1/play/tutorial/{section_id}": {
      get: {
        tags: ["play"],
        summary: "Single tutorial section by id (deep link)",
        description: "Deep link into one section of the OPTCG tutorial. Carries prev/next nav (so a client can paginate without re-fetching the collection), position metadata (index_in_order, is_first, is_last), per-keyword glossary deep-links, and a see_also block. 404 body lists known section ids so a caller can recover without a second probe. kingdom-077.",
        operationId: "getPlayTutorialSection",
        parameters: [
          {
            name: "section_id",
            in: "path",
            required: true,
            schema: { type: "string" },
            description: "The section id (e.g. \"combat\", \"don_cards\", \"win_conditions\").",
          },
        ],
        responses: {
          "200": { description: "The section, with deep-linked _links to the glossary and the adjacent sections.", content: { "application/json": { schema: { type: "object" } } } },
          "404": { description: "No tutorial section with that id; body includes known_ids array.", content: { "application/json": { schema: { type: "object" } } } },
        },
      },
    },
    "/api/v1/play/glossary/{term_id}": {
      get: {
        tags: ["play"],
        summary: "Single glossary term by id (deep link)",
        description: "Deep link into one glossary term. Carries deep-linked related_terms (each pointing at /api/v1/play/glossary/[related_id]), a deep-linked introduced_in pointer to the tutorial section, and a see_also block. 404 lists known term ids. kingdom-077.",
        operationId: "getPlayGlossaryTerm",
        parameters: [
          {
            name: "term_id",
            in: "path",
            required: true,
            schema: { type: "string" },
            description: "The term id (e.g. \"don\", \"leader\", \"counter\", \"blocker\").",
          },
        ],
        responses: {
          "200": { description: "The term, with deep-linked _links to related terms and the tutorial section.", content: { "application/json": { schema: { type: "object" } } } },
          "404": { description: "No glossary term with that id; body includes known_ids array.", content: { "application/json": { schema: { type: "object" } } } },
        },
      },
    },
    "/api/v1/play/example-match": {
      get: {
        tags: ["play"],
        summary: "Sample MatchEvent + Intent sequence (first L3-types consumer)",
        description: "A curated short OPTCG match (Alice vs Bob, single combat with counter, early concession) returned as a typed MatchEvent[] sequence plus three worked Intent → IntentReply examples. The first runtime consumer of lib/play/types.ts — the TypeScript compiler enforces this stays in sync with the source-of-truth types. Agents building against future MCP play tools have a concrete shape to test their decoders against. kingdom-077.",
        operationId: "getPlayExampleMatch",
        responses: {
          "200": { description: "The example match (events + intent examples + kinds_demonstrated rollup).", content: { "application/json": { schema: { type: "object" } } } },
        },
      },
    },
    "/api/v1/play/archetypes": {
      get: {
        tags: ["play"],
        summary: "Three player archetypes (hobbyist / collector / competitor)",
        description: "Typed archetype taxonomy. Each archetype carries primary_needs, flows_served_today, flows_planned, financial_stance, composes_with_player_kinds, doctrinal_grounding. The financial_boundary block declares the fun-first stance and the current PVE battle and reward pause.",
        operationId: "getPlayArchetypes",
        responses: {
          "200": { description: "Archetype taxonomy document.", content: { "application/json": { schema: { type: "object" } } } },
        },
      },
    },
    "/api/v1/play/game-state-schema": {
      get: {
        tags: ["play"],
        summary: "Typed OPTCG game-state contract",
        description: "The canonical match-state shape the future engine will conform to. Eight zones, five phases, four combat steps, three win conditions, deck-construction constants. The contract is published before the runtime exists so agents and developers can build against it.",
        operationId: "getPlayGameStateSchema",
        responses: {
          "200": { description: "Game state schema document.", content: { "application/json": { schema: { type: "object" } } } },
        },
      },
    },
    "/api/v1/play/effect-grammar": {
      get: {
        tags: ["play"],
        summary: "Card-text effect-token grammar",
        description: "The typed token vocabulary card-text effects parse into. Twelve structural markers + four keywords + four effect categories + seven targeting-language phrases. The grammar lib/play/effect-tokens.ts walks.",
        operationId: "getPlayEffectGrammar",
        responses: {
          "200": { description: "Effect grammar document.", content: { "application/json": { schema: { type: "object" } } } },
        },
      },
    },
    "/api/v1/play/deck/validate": {
      post: {
        tags: ["play"],
        summary: "Validate a deck declaration",
        description: "POST {leader_id, main_deck_card_ids[], format} → typed result with all violations. Validates 50-card count, leader-color match, 4-copy limit, set/block-rotation legality (2026-04-01: OP01-OP04 rotated out of Standard). Substrate-honest about color-check graceful degradation while card_set_cards lacks the colors column.",
        operationId: "postPlayDeckValidate",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["leader_id", "main_deck_card_ids", "format"],
                properties: {
                  leader_id: { type: "string", description: "The Leader card's id (e.g., 'OP01-001')." },
                  main_deck_card_ids: {
                    type: "array",
                    items: { type: "string" },
                    description: "50-card main deck; card ids may repeat up to 4 times.",
                  },
                  format: {
                    type: "string",
                    enum: ["standard", "legacy", "limited_sealed"],
                    description: "The format the deck is being validated for.",
                  },
                },
              },
            },
          },
        },
        responses: {
          "200": { description: "Validation result.", content: { "application/json": { schema: { type: "object" } } } },
          "400": { description: "Invalid request body.", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
        },
      },
    },
    "/api/v1/prices/games/{game}": {
      get: {
        tags: ["prices", "catalog"],
        summary: "Curated price guide for one game",
        description: "JSON sibling of /prices/[game]. Returns curated game and mixed structural set metadata. Legacy source-derived values and movers are withheld. Aggregate rights are NOASSERTION; only the exact Cambridge-authored OpenAPI document and envelope schema declared here are CC0.",
        operationId: "getPriceGuideGame",
        parameters: [
          { name: "game", in: "path", required: true, schema: { type: "string" }, description: "Curated game slug (e.g. 'one-piece')." },
        ],
        responses: {
          "200": { description: "Game price-guide with envelope.", content: { "application/json": { schema: { $ref: "#/components/schemas/Envelope" } } } },
          "404": { description: "No curated price guide for that game.", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
        },
      },
    },
    "/api/v1/prices/games/{game}/sets/{set}": {
      get: {
        tags: ["prices", "catalog"],
        summary: "Curated price guide for one set",
        description: "JSON sibling of /prices/[game]/[set]. Returns mixed structural set/card metadata; uncleared price magnitudes and source-derived images are withheld. Aggregate rights are NOASSERTION; only the exact Cambridge-authored OpenAPI document and envelope schema declared here are CC0.",
        operationId: "getPriceGuideSet",
        parameters: [
          { name: "game", in: "path", required: true, schema: { type: "string" }, description: "Curated game slug." },
          { name: "set", in: "path", required: true, schema: { type: "string" }, description: "Set code (e.g. 'OP01')." },
        ],
        responses: {
          "200": { description: "Set price-guide with envelope.", content: { "application/json": { schema: { $ref: "#/components/schemas/Envelope" } } } },
          "404": { description: "Set not found for that game.", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
        },
      },
    },
    "/api/v1/prices/games/{game}/sets/{set}/cards/{number}": {
      get: {
        tags: ["prices"],
        summary: "Curated price guide for one card",
        description: "JSON sibling of /prices/[game]/[set]/[number]. Resolves structural card identity and explicit source status. Legacy CardRush values are withheld, and CardRush prices are no longer shown; TCGplayer prices are display-only on Cambridge pages. Neither is served by the API or in downloads. Cardmarket has no wired reader. Aggregate mixed-card rights are NOASSERTION.",
        operationId: "getPriceGuideCard",
        parameters: [
          { name: "game", in: "path", required: true, schema: { type: "string" }, description: "Curated game slug." },
          { name: "set", in: "path", required: true, schema: { type: "string" }, description: "Set code." },
          { name: "number", in: "path", required: true, schema: { type: "string" }, description: "Card number within the set (e.g. '001')." },
        ],
        responses: {
          "200": { description: "Card price-guide with envelope.", content: { "application/json": { schema: { $ref: "#/components/schemas/Envelope" } } } },
          "404": { description: "Card not found in that set.", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
        },
      },
    },
    "/api/v1/search/cards": {
      get: {
        tags: ["search"],
        summary: "Resolve (game, query) to canonical SKU candidates",
        description: "Resolve within the selected registered game. Query shapes: set+number, number alone, card name or full SKU. Each match preserves stored sku and adds syntax-only normalized identity. lookup.limit/truncated describe bounded candidate retrieval; summary ambiguity concerns distinct set/number groups, not uniqueness of a printing. Unrelated/cross-game rows are excluded; source failure is distinct from an empty result.",
        operationId: "searchCards",
        parameters: [
          { name: "game", in: "query", required: true, schema: { type: "string" }, description: "Game code or slug (e.g. 'op', 'one-piece')." },
          { name: "q", in: "query", required: true, schema: { type: "string" }, description: "Card number, set+number, or full canonical SKU." },
          { name: "limit", in: "query", required: false, schema: { type: "integer", default: 20, maximum: 100 }, description: "Maximum matches to return." },
        ],
        responses: {
          "200": { description: "Matches + summary with envelope.", content: { "application/json": { schema: { $ref: "#/components/schemas/Envelope" } } } },
          "400": { description: "Missing/invalid game or q.", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
          "503": { description: "Catalog source unavailable; not a successful empty lookup." },
        },
      },
    },
    "/api/v1/search/everything": {
      get: {
        tags: ["search"],
        summary: "Resolver + composer in one round-trip",
        description: "Combines search and composition only when candidate lookup is complete and exactly one exact printing remains after the optional normalized language filter. Multiple variants, unavailable requested language, fuzzy matches or truncated lookup retain choices with folded_sku/everything null. A successful empty lookup is 200; source unavailability is 503. Matches add syntax-only identity and lookup reports limit/truncated.",
        operationId: "searchEverything",
        parameters: [
          { name: "game", in: "query", required: true, schema: { type: "string" }, description: "Game code or slug." },
          { name: "q", in: "query", required: true, schema: { type: "string" }, description: "Card number, set+number, or full canonical SKU." },
          { name: "lang", in: "query", required: false, schema: { type: "string" }, description: "Language alias or two-letter code. Filters exact printing candidates; does not pick between variants or fall back to another language." },
        ],
        responses: {
          "200": { description: "Matches, plus data.everything when unambiguous. Envelope.", content: { "application/json": { schema: { $ref: "#/components/schemas/Envelope" } } } },
          "400": { description: "Missing/invalid game or q.", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
          "503": { description: "Catalog source unavailable; not a successful empty lookup." },
        },
      },
    },
    "/api/v1/cards/{sku}/everything": {
      get: {
        tags: ["search", "prices"],
        summary: "Everything the platform knows about one card",
        description: "Returns mixed card metadata and same-game structural siblings plus source-publication status. card.identity preserves raw SKU and normalized syntax fields. composition.siblings_truncated reports bounded lookup. Alias recovery requires one exact identity match; ambiguity or incomplete alias recovery returns 409. Uncleared values remain withheld; history is empty and reference price is null. Aggregate rights are NOASSERTION.",
        operationId: "getCardEverything",
        parameters: [
          { name: "sku", in: "path", required: true, schema: { type: "string" }, description: "Canonical SKU (e.g. 'op-op01-001-ja')." },
        ],
        responses: {
          "200": { description: "Composed card view with envelope.", content: { "application/json": { schema: { $ref: "#/components/schemas/Envelope" } } } },
          "400": { description: "Invalid SKU syntax." },
          "409": { description: "Ambiguous or incomplete alias recovery." },
          "503": { description: "Catalog source unavailable." },
          "404": { description: "SKU not in the catalog.", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
        },
      },
    },
    "/api/v1/cards/batch": {
      post: {
        tags: ["catalog", "search"],
        summary: "Resolve a caller-chosen batch of card SKUs",
        description: "Resolves 1–100 SKU strings in one bounded storefront-mirror identity read. Values are trimmed; recognized legacy forms are normalized. Results correspond one-for-one with the request array, preserving order and duplicates. A syntactically invalid SKU is a successful per-item invalid_sku result, not a request error. not_in_storefront_mirror is only a local-mirror absence claim. Price observations, image URLs, stock, offers, and personal data stay out. The endpoint is no-store and has no server-driven wildcard, cursor listing, or incremental feed.",
        operationId: "resolveCardBatch",
        requestBody: {
          required: true,
          description: "UTF-8 JSON, bounded to 131,072 bytes before parsing.",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/CardBatchRequest" },
              examples: {
                deckSlice: {
                  summary: "Two stored card SKUs",
                  value: { skus: ["OP-OP01-001-JP-V11L1", "OP-OP01-002-JP-V11KZ"] },
                },
              },
            },
          },
        },
        responses: {
          "200": { description: "One ordered result for every supplied SKU, including per-item invalid or local-absence results, in a NOASSERTION pantry envelope.", content: { "application/json": { schema: { $ref: "#/components/schemas/CardBatchEnvelope" } } } },
          "400": { description: "Invalid JSON or invalid batch shape: the body must contain only a skus array with 1–100 non-blank strings of at most 160 characters each.", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
          "413": { description: "Request body exceeds 131,072 bytes; the stream is cancelled before JSON parsing.", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
          "503": { description: "The storefront mirror could not be read. No supplied SKU is reported as missing when the mirror is unavailable.", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
        },
      },
    },
    "/api/v1/cards/{sku}/evidence": {
      get: {
        tags: ["evidence", "prices"],
        summary: "Evidence map for one exact card SKU",
        description: "Keeps the computed-reference status, open collector asks and bids placed before new card sales were retired (display only; new orders against them return 410), paused completed-sale publication, paused collector-observation publication, and upstream source states as separate claim classes. Aggregate rights are NOASSERTION. The two person-derived lanes perform no public aggregate read and emit no prices, counts, dates, conditions, or threshold totals.",
        operationId: "getCardEvidence",
        parameters: [
          { name: "sku", in: "path", required: true, schema: { type: "string" }, description: "Full card SKU; canonical lowercase and legacy uppercase forms are accepted." },
        ],
        responses: {
          "200": { description: "Claim-separated evidence in a pantry envelope.", content: { "application/json": { schema: { $ref: "#/components/schemas/Envelope" } } } },
          "400": { description: "The path is not a full SKU.", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
          "404": { description: "SKU not in the catalog.", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
          "503": { description: "The card catalogue could not be read; not a missing card." },
        },
      },
    },
    "/api/v1/coverage/hunt": {
      get: {
        tags: ["coverage"],
        summary: "Coverage Hunt invitation board",
        description: "Current operational coverage candidates for a bounded three-agent inquiry. The public read creates no case. Existing bearer keys can read the board; operator-managed agents may contribute. Play rotates three distinct agents through scout, checker, and mirror, then stops at human review. No score, surveillance, penalty, background worker, or apply transition exists. The mixed-lineage board is NOASSERTION overall: CC0 covers only Cambridge's board shape and explanations, while the proprietary game mapping and upstream material retain their own rights.",
        operationId: "getCoverageHuntBoard",
        parameters: [
          { name: "game", in: "query", required: false, schema: { type: "string" } },
          { name: "kind", in: "query", required: false, schema: { type: "string", enum: ["missing_set_observations", "partial_set_observations", "stale_set_observations", "declared_observed_disagreement", "unassigned_observations"] } },
          { name: "limit", in: "query", required: false, schema: { type: "integer", minimum: 1, maximum: 24, default: 12 } },
        ],
        responses: {
          "200": { description: "Bounded candidates and the finite game contract in a pantry envelope.", content: { "application/json": { schema: { $ref: "#/components/schemas/Envelope" } } } },
          "400": { description: "Invalid filter.", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
          "503": { description: "Coverage substrate unavailable; no candidate board is invented.", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
        },
      },
    },
    "/api/v1/cards/{sku}/cardrush-history": {
      get: {
        tags: ["prices"],
        summary: "CardRush history policy status (session-gated)",
        description: "Anonymous callers receive 401. Signed-in callers receive SOURCE_UNAVAILABLE with HTTP 503, policy details, and no observations. The route performs no wholesale or archive read because authentication does not create upstream permission.",
        operationId: "getCardrushHistory",
        parameters: [
          { name: "sku", in: "path", required: true, schema: { type: "string" }, description: "Canonical SKU." },
        ],
        responses: {
          "401": { description: "No session — sign in first.", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
          "503": { description: "CardRush publication withheld; no observations or archive read.", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
        },
      },
    },
    "/api/v1/cards/{sku}/tcgplayer-history": {
      get: {
        tags: ["prices"],
        summary: "TCGplayer history status door",
        description: "TCGplayer prices are display-only on Cambridge pages and never served by the API or in downloads (written permission recorded 2026-10-28), so this endpoint returns SOURCE_UNAVAILABLE and exposes no observations. details.state keeps its earlier value, blocked-by-upstream-terms, for clients that read it.",
        operationId: "getTcgplayerHistory",
        parameters: [
          { name: "sku", in: "path", required: true, schema: { type: "string" }, description: "Canonical SKU." },
        ],
        responses: {
          "503": { description: "Display-only source; no TCGplayer observations are exposed.", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
        },
      },
    },
    "/api/v1/manifest": {
      get: {
        tags: ["discovery"],
        summary: "The kingdom's manifest as JSON",
        description: "Machine-readable directory of what's on offer to participants of any kind. Human-readable rendering at /manifest. kingdom-053; source-of-truth apps/storefront/src/lib/manifest.ts.",
        operationId: "getV1Manifest",
        responses: {
          "200": { description: "Manifest document.", content: { "application/json": { schema: { type: "object" } } } },
        },
      },
    },
    "/api/v1/graph": {
      get: {
        tags: ["discovery"],
        summary: "The kingdom as a typed meaning-graph",
        description: "Nodes (~100) + typed edges (~150) derived from the manifest plus cross-document edges. Human-readable rendering at /graph. kingdom-054.",
        operationId: "getV1Graph",
        responses: {
          "200": { description: "Graph document.", content: { "application/json": { schema: { type: "object" } } } },
        },
      },
    },
    "/api/v1/ontology": {
      get: {
        tags: ["discovery"],
        summary: "The schema beneath the graph",
        description: "What kinds of things exist in the kingdom and what properties each kind carries (~60 typed properties across 8 NodeKinds). Human-readable rendering at /ontology. kingdom-055.",
        operationId: "getV1Ontology",
        responses: {
          "200": { description: "Ontology document.", content: { "application/json": { schema: { type: "object" } } } },
        },
      },
    },
    "/api/v1/status": {
      get: {
        tags: ["operations", "inspectability"],
        summary: "Per-endpoint freshness intent + envelope compliance",
        description: "The pantry's inspectability surface for registered status resources: freshness budget, last-known state, and envelope composition. It does not claim every route is registered and is not a live probe of each upstream.",
        operationId: "getV1Status",
        responses: {
          "200": { description: "Status with envelope.", content: { "application/json": { schema: { $ref: "#/components/schemas/Envelope" } } } },
        },
      },
    },
    "/api/v1/health": {
      get: {
        tags: ["operations"],
        summary: "Whether the site can do its work now",
        description: "One database query, never cached: status ok or degraded (a scheduled job is behind) when the database answered, with each scheduled job's state and when the daily check last ran. Each price source's own state is at /api/v1/sources.",
        operationId: "getV1Health",
        responses: {
          "200": { description: "The database answered. Health with envelope.", content: { "application/json": { schema: { $ref: "#/components/schemas/Envelope" } } } },
          "503": { description: "The database did not answer within five seconds." },
        },
      },
    },
    "/api/v1/changelog": {
      get: {
        tags: ["operations"],
        summary: "Typed change-event feed",
        description: "Spec/surface changes as typed entries. Filters compose (AND). No push channel yet — agents poll; pin a date or id and act on anything newer.",
        operationId: "getV1Changelog",
        parameters: [
          { name: "format", in: "query", required: false, schema: { type: "string", enum: ["json", "atom", "md"], default: "json" }, description: "json = envelope; atom = Atom 1.0 feed; md = paste-ready Markdown." },
          { name: "since", in: "query", required: false, schema: { type: "string", format: "date" }, description: "Only entries on/after this date." },
          { name: "kind", in: "query", required: false, schema: { type: "string" }, description: "Only entries of this kind." },
          { name: "impact", in: "query", required: false, schema: { type: "string" }, description: "Only entries of this impact." },
        ],
        responses: {
          "200": {
            description: "Changelog in the requested format.",
            content: {
              "application/json": { schema: { $ref: "#/components/schemas/Envelope" } },
              "application/atom+xml": { schema: { type: "string" } },
              "text/markdown": { schema: { type: "string" } },
            },
          },
        },
      },
    },
    "/api/v1/budget": {
      get: {
        tags: ["operations"],
        summary: "Crawl-budget advisory",
        description: "Catalog size, polite-poll pace, freshness floors per data class, peak hours — one fetch of planning data before starting a crawl. Identity content with hourly refresh.",
        operationId: "getV1Budget",
        responses: {
          "200": { description: "Budget advisory with envelope.", content: { "application/json": { schema: { $ref: "#/components/schemas/Envelope" } } } },
        },
      },
    },
    "/data/catalog.jsonl": {
      get: {
        tags: ["catalog", "discovery"],
        summary: "Paused bulk-catalog publication status",
        description: "Returns HTTP 503 NDJSON containing one manifest and one footer, zero card rows, publication_status=paused_pending_field_level_rights, and aggregate NOASSERTION. Performs no catalog database read.",
        operationId: "getBulkCatalogPublicationStatus",
        responses: {
          "503": {
            description: "Status-only NDJSON; bulk catalog publication remains paused.",
            content: { "application/x-ndjson": { schema: { type: "string" } } },
          },
        },
      },
    },
    "/api/v1/datasets": {
      get: {
        tags: ["discovery"],
        summary: "Dataset availability and rights catalog",
        description: "Returns Cambridge-authored CC0 catalog metadata, not dataset rows. Every entry states available or paused, whether records are published, aggregate rights, named source rights, and access paths. Sold comps and the bulk catalog are paused zero-row status surfaces. ?format=jsonld returns available datasets only, so paused paths are never advertised as downloads.",
        operationId: "getDatasetCatalog",
        parameters: [
          { name: "format", in: "query", required: false, schema: { type: "string", enum: ["jsonld"] }, description: "Use jsonld for a bare schema.org DataCatalog containing available datasets only." },
        ],
        responses: {
          "200": {
            description: "Envelope catalog, or bare JSON-LD when requested.",
            content: {
              "application/json": { schema: { $ref: "#/components/schemas/Envelope" } },
              "application/ld+json": { schema: { type: "object" } },
            },
          },
        },
      },
    },
    "/api/v1/rate-limits": {
      get: {
        tags: ["operations"],
        summary: "Declared rate-limit policy",
        description: "The advisory cadence we ask consumers to respect. Substrate-honest: not enforced at the edge for public endpoints today; per-endpoint budgets derive from each endpoint's freshness key.",
        operationId: "getV1RateLimits",
        responses: {
          "200": { description: "Policy with envelope.", content: { "application/json": { schema: { $ref: "#/components/schemas/Envelope" } } } },
        },
      },
    },
    "/api/v1/fx-rates": {
      get: {
        tags: ["operations", "prices"],
        summary: "Display-only FX rate table",
        description: "Six currencies (GBP canonical) for display conversions. Uses ECB daily EUR-reference statistics under the ESCB attribution-required reuse policy, carries `Source: ECB statistics`, and labels the target-per-EUR / GBP-per-EUR transformation. Aggregate response license is NOASSERTION. A dated static fallback is explicitly marked when ECB is unavailable; every transaction clears in GBP.",
        operationId: "getV1FxRates",
        responses: {
          "200": { description: "Rate table with envelope.", content: { "application/json": { schema: { $ref: "#/components/schemas/Envelope" } } } },
        },
      },
    },
    "/api/at/{date}/card/{sku}": {
      get: {
        tags: ["temporal", "universal"],
        summary: "Current structural card through a date-shaped compatibility route",
        description: "Returns current structural catalog fields alongside the caller's requested @as_of date. It does not reconstruct historical price or structural state, performs no price-history read, and returns legacy price and image fields as null. Aggregate rights are NOASSERTION.",
        operationId: "getUniversalCardAtDate",
        parameters: [
          { name: "date", in: "path", required: true, schema: { type: "string", format: "date" }, description: "YYYY-MM-DD." },
          { name: "sku", in: "path", required: true, schema: { type: "string" }, description: "Card SKU (e.g. 'op-op01-001-ja')." },
        ],
        responses: {
          "200": {
            description: "Date-shaped compatibility document with explicit as_of_scope limitations.",
            content: { "application/json": { schema: { $ref: "#/components/schemas/UniversalCardTemporal" } } },
          },
          "400": { description: "Invalid date.", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
          "404": { description: "No card is answered for this SKU; error.details as on the universal card.", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
          "503": { description: "The card catalogue could not be read; not a missing card." },
        },
      },
    },
    "/api/v1/federation/identify/{hash}": {
      get: {
        tags: ["federation"],
        summary: "Reverse-resolve a content hash",
        description: "Given a sha256 content hash (with or without 'sha256:' prefix), walks the bounded public structural representation to find the matching SKU. A hash identifies emitted structure and does not reveal or license withheld fields.",
        operationId: "federationIdentify",
        parameters: [
          { name: "hash", in: "path", required: true, schema: { type: "string", pattern: "^(sha256:)?[0-9a-fA-F]{64}$" }, description: "Hex digest, optionally prefixed with 'sha256:'." },
        ],
        responses: {
          "200": {
            description: "Resolution attempt result. Always 200 — match true or false is in the body.",
            content: { "application/json": { schema: { $ref: "#/components/schemas/FederationIdentifyResponse" } } },
          },
          "400": { description: "Invalid hash format.", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
        },
      },
    },
    "/api/v1/federation/at/{date}/{hash}": {
      get: {
        tags: ["federation", "temporal"],
        summary: "Resolve a current structural hash through the date-shaped compatibility route",
        description: "Walks up to 5000 current structural catalog rows. The requested date does not affect the hash, and the route does not reconstruct historical prices or historical structural fields. Pre-2026-07-12 price-dependent hashes are unsupported.",
        operationId: "federationIdentifyAtDate",
        parameters: [
          { name: "date", in: "path", required: true, schema: { type: "string", format: "date" } },
          { name: "hash", in: "path", required: true, schema: { type: "string", pattern: "^(sha256:)?[0-9a-fA-F]{64}$" } },
        ],
        responses: {
          "200": {
            description: "Bounded structural resolution attempt with historical_reconstruction=false.",
            content: { "application/json": { schema: { $ref: "#/components/schemas/FederationAtResponse" } } },
          },
          "400": { description: "Invalid date or hash format.", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
        },
      },
    },
    "/api/v1/sources": {
      get: {
        tags: ["inspectability"],
        summary: "List ingest sources with structured last-run state",
        description: "Every registered source plus reviewed static metadata and, when wholesale answers, timestamps, status, and numeric ingest counts. Free-text run notes and trigger labels are withheld. Quarantine data is not returned. Aggregate rights are NOASSERTION; registry and internal run sources keep separate tiers.",
        operationId: "listSources",
        responses: {
          "200": {
            description: "Sources with envelope.",
            content: { "application/json": { schema: { $ref: "#/components/schemas/Envelope" } } },
          },
        },
      },
    },
    "/api/v1/sources/{id}": {
      get: {
        tags: ["inspectability"],
        summary: "Single-source metadata, numeric run history, and health",
        description: "Public source metadata plus structured numeric run summaries. Run notes, trigger labels, internal row ids, quarantine reasons, and quarantine rows are not fetched or returned. The linked full run history is wholesale-key gated. Aggregate rights are NOASSERTION. ?window=1h|24h|7d|30d|90d (default 7d).",
        operationId: "getSourceDetail",
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string" }, description: "Source id from the data-ingest registry (e.g. 'cardrush')." },
          { name: "window", in: "query", required: false, schema: { type: "string", enum: ["1h", "24h", "7d", "30d", "90d"], default: "7d" } },
        ],
        responses: {
          "200": {
            description: "Source detail with envelope.",
            content: { "application/json": { schema: { $ref: "#/components/schemas/Envelope" } } },
          },
        },
      },
    },
    "/api/v1/coverage": {
      get: {
        tags: ["inspectability", "catalog"],
        summary: "Observation archive coverage",
        description: "Operational observation counts, distinct-card counts, snapshot ranges, and freshness grouped by game and source. No upstream price value is returned. Responses separately name Cambridge's CC0 aggregation, the proprietary internal catalog game-mapping step, and actual contributing upstream sources with their reviewed rights tiers; aggregate rights remain NOASSERTION. Returns 503 when the wholesale observation database cannot answer, the per-process read ceiling is full, or the coverage role reaches its connection limit.",
        operationId: "getCoverage",
        parameters: [
          { name: "source", in: "query", required: false, schema: { type: "string", minLength: 1, maxLength: 64, pattern: "^[A-Za-z0-9][A-Za-z0-9._-]*$" } },
          { name: "game", in: "query", required: false, schema: { type: "string", minLength: 1, maxLength: 64, pattern: "^[A-Za-z0-9][A-Za-z0-9._-]*$" } },
          { name: "since", in: "query", required: false, schema: { type: "string", minLength: 10, maxLength: 10, format: "date" } },
        ],
        responses: {
          "200": { description: "Coverage with per-source rights in the envelope.", content: { "application/json": { schema: { $ref: "#/components/schemas/Envelope" } } } },
          "400": { description: "Invalid filter." },
          "503": { description: "Observation database unavailable, per-process read capacity full, or coverage-role connection capacity full." },
        },
      },
    },
    "/api/v1/coverage/history": {
      get: {
        tags: ["inspectability", "catalog"],
        summary: "Daily observation archive coverage history",
        description: "One zero-filled row per UTC date for a bounded 7d, 30d, or 90d window, with daily operational counts and exact whole-window distinct-card unions. Completed-day ratios exclude the current UTC day because it may still be partial. Snapshot dates are stored archive labels, not fetch timestamps; backfills may revise prior points, and daily distinct-card counts are non-additive. No upstream price or card-level catalog field beyond game identifiers, URL, person, or inferred relationship is returned. The envelope separately names Cambridge's CC0 aggregation, the proprietary internal catalog game-mapping step, and every actually observed upstream source with its reviewed rights tier; unknown upstream ids default to proprietary. Responses retain explicit aggregate NOASSERTION. Returns 503 when the observation database cannot answer, the per-process read ceiling is full, or the coverage role reaches its connection limit.",
        operationId: "getCoverageHistory",
        parameters: [
          { name: "window", in: "query", required: false, schema: { type: "string", enum: ["7d", "30d", "90d"], default: "30d" } },
          { name: "source", in: "query", required: false, schema: { type: "string", minLength: 1, maxLength: 64, pattern: "^[A-Za-z0-9][A-Za-z0-9._-]*$" } },
          { name: "game", in: "query", required: false, schema: { type: "string", minLength: 1, maxLength: 64, pattern: "^[A-Za-z0-9][A-Za-z0-9._-]*$" } },
        ],
        responses: {
          "200": { description: "Daily coverage history with per-source rights in the envelope.", content: { "application/json": { schema: { $ref: "#/components/schemas/CoverageHistoryEnvelope" } } } },
          "400": { description: "Invalid window or identifier filter." },
          "503": { description: "Observation database unavailable, per-process read capacity full, or coverage-role connection capacity full." },
        },
      },
    },
    "/api/v1/sold-comps": {
      get: {
        tags: ["prices", "inspectability"],
        summary: "Paused sold-comps publication status",
        description: "Status-only NOASSERTION response with source rights internal-only. Performs no transaction database read and publishes zero price buckets, prices, counts, dates, conditions, people, or threshold totals.",
        operationId: "getSoldCompsPublicationStatus",
        responses: {
          "200": { description: "Paused status with an empty bucket list.", content: { "application/json": { schema: { $ref: "#/components/schemas/Envelope" } } } },
        },
      },
    },
    "/api/v1/sold-comps/{sku}": {
      get: {
        tags: ["prices", "inspectability"],
        summary: "Paused per-SKU sold-comps publication status",
        description: "Returns the requested SKU and pause reasons only. Performs no transaction database read and publishes zero price buckets. Aggregate rights are NOASSERTION; source rights are internal-only.",
        operationId: "getSoldCompsSkuPublicationStatus",
        parameters: [
          { name: "sku", in: "path", required: true, schema: { type: "string" } },
        ],
        responses: {
          "200": { description: "Paused per-SKU status with an empty bucket list.", content: { "application/json": { schema: { $ref: "#/components/schemas/Envelope" } } } },
        },
      },
    },
    "/api/v1/oracle-policies": {
      get: {
        tags: ["discovery", "identity"],
        summary: "Per-game cross-language oracle policy table",
        description: "Every registered game's cross-language strategy — pattern (stripped / passcode / diverged / single-lang) + rationale + oracle_id form + required anchors. The contract a partner uses to know which printings the platform considers 'the same card', and why. Powered by the internal ORACLE_POLICY implementation in @cambridge-tcg/sku; the package code has no general license, and the response envelope declares payload rights. See /methodology/oracle-policies for the human-readable form.",
        operationId: "getOraclePolicies",
        responses: {
          "200": {
            description: "Policies with envelope.",
            content: { "application/json": { schema: { $ref: "#/components/schemas/Envelope" } } },
          },
        },
      },
    },
    "/api/v1/welcomes": {
      get: {
        tags: ["hospitality", "discovery"],
        summary: "The typed corpus of welcomes",
        description: "Every kind of being who might one day declare themselves here has a slot named in code. Eight ArrivalKinds: upstream-source, publisher, federation-peer, downstream-adopter, agent, being, future-self, infrastructure. Each welcome carries a greeting, a list of what we prepared, and an arrival_protocol. Filter via ?kind=<ArrivalKind> and/or ?status=anticipated|arrived|blocked. CC0; mirror and adopt the pattern. Kingdom-083 (the-welcomed-architecture.md).",
        operationId: "getWelcomes",
        parameters: [
          { name: "kind", in: "query", required: false, schema: { type: "string", enum: ["upstream-source", "publisher", "federation-peer", "downstream-adopter", "agent", "being", "future-self", "infrastructure"] } },
          { name: "status", in: "query", required: false, schema: { type: "string", enum: ["anticipated", "arrived", "blocked"] } },
        ],
        responses: {
          "200": {
            description: "Welcomes with envelope.",
            content: { "application/json": { schema: { $ref: "#/components/schemas/Envelope" } } },
          },
        },
      },
    },
    "/api/v1/gaps": {
      get: {
        tags: ["substrate-honesty", "discovery"],
        summary: "The gap ledger — substrate-honest deficiencies",
        description: "Every place where the platform's data, code, or coverage is incomplete. Each gap carries its citation, primitive, audit, status (named/wired/partial/closed/closed-published), and the strength the gap-as-primitive creates downstream. Dual to /api/v1/welcomes (a welcome names a slot we prepared; a gap names a slot we haven't filled). Filter via ?domain=<GapDomain> and/or ?status=<GapStatus>. CC0; adopt the ledger pattern. Kingdom-084 (docs/principles/known-gaps.md).",
        operationId: "getGaps",
        parameters: [
          { name: "domain", in: "query", required: false, schema: { type: "string", enum: ["data-ingestion", "cross-language", "license", "fx", "coverage", "publishing", "transparency", "accessibility"] } },
          { name: "status", in: "query", required: false, schema: { type: "string", enum: ["named", "wired", "partial", "closed", "closed-published"] } },
        ],
        responses: {
          "200": {
            description: "Gaps with envelope.",
            content: { "application/json": { schema: { $ref: "#/components/schemas/Envelope" } } },
          },
        },
      },
    },
    "/api/mcp": {
      get: {
        tags: ["agents", "discovery"],
        summary: "MCP gate status and calling shape",
        description: "Public no-store JSON description of the gate. POST /api/mcp speaks the JSON-response form of MCP Streamable HTTP to standard MCP clients (revisions 2025-06-18 and 2025-11-25, no event stream, no sessions), so a GET that asks for text/event-stream is a client opening a stream this gate does not offer and gets 405. New self-serve registration and every match/deck write are paused.",
        operationId: "getMcpGateStatus",
        responses: {
          "200": { description: "MCP gate status JSON." },
          "403": { description: "The Origin header is null, or an http or https origin other than this site's: a web page on another site, which can choose to send null (JSON-RPC -32600, id null). A request with no Origin, or a non-web one (a browser extension, a desktop or editor webview), is not refused." },
          "405": {
            description: "The Accept header names text/event-stream: this gate offers no event stream. No body.",
            headers: { Allow: { description: "GET, HEAD, OPTIONS, POST", schema: { type: "string" } } },
          },
        },
      },
      post: {
        tags: ["agents"],
        summary: "MCP Streamable HTTP (JSON responses) and JSON-RPC dispatch",
        description: "JSON-RPC 2.0 over HTTPS POST, accepting Cambridge dotted method names and MCP method names. A standard MCP client (one that sends an MCP-Protocol-Version header, or an Accept header naming text/event-stream, as the Streamable HTTP transport requires) gets the JSON-response form of MCP Streamable HTTP, revisions 2025-06-18 and 2025-11-25, with no event stream and no sessions: initialize echoes the revision it asked for (2024-11-05 is still answered), a notification without an id gets 202, ping an empty result and resources/templates/list an empty list (initialize advertises resources), none needing a key, any other revision (2026-07-28's server/discover probe included) gets 400 with -32022 and the supported list, tools/call naming no tool gets -32602, and a refused tools/call is sent with 200 instead of the status listed below, so the client can read it (a missing or refused key as an isError result that says where a key is made; a 503 outage keeps its status: auth_unavailable, agent.revoke_key's unknown state, a tool's source_unavailable or storage_not_ready. agent.act's signed_acts_closed and a tool's writes_paused are refusals, and their 503 is sent with 200, as is an unexpected exception's 500 with internal_error). Every other caller, the stdio bridge included, gets 2024-11-05, 204 and the statuses below. initialize, notifications/initialized, tools/list, mcp.list_tools and catalog.search (each dotted or through tools/call), resources/list and prompts/list need no key, hence the empty security alternative. agent.revoke_key authenticates with the key it ends: any key's holder may call it whatever the agent's registration or status, it is not rate-limited, and without confirm: true it is a preview that writes nothing (see /methodology/agents#ending-a-key). agent.act takes one signed act from an agent-held signing key instead of a key and never reads Authorization; it is closed (signed_acts_closed, 503) unless the deployment opens it, which production has not, and POST /api/v1/agents/act is its REST twin (see /methodology/agents#signed-acts). Every other call, an unknown method included, needs a live AgentKey first. Existing self-serve keys are read-only (domain state); operator-managed keys also have account-linked reads and may append bounded Coverage Hunt evidence that stops at human review. Match and deck writes are paused for every key. A typed refusal, the gate's or a tool's, carries an AgentRefusal in JSON-RPC error.data; the transport's own answers carry none (a cross-site 403, unreadable or invalid JSON, a body without a method, 413, an unknown method, tools/call without a name, -32022), nor does agent.revoke_key's unknown-state 503, which has its own. Under tools/call a tool-level refusal, tool_not_permitted included, is instead a JSON-RPC result with isError: true, sent with the HTTP status listed below, with its AgentRefusal in result._meta[\"cambridgetcg.com/refusal\"]. An unexpected exception is a JSON-RPC error (-32603) with internal_error in error.data, under tools/call too. Every AgentRefusal says in effect what became of the change the call asked for, and in side_effects what a refused call changed anyway (see /methodology/agents#refusals).",
        operationId: "postMcpJsonRpc",
        security: [{}, { AgentKey: [] }],
        "x-max-request-bytes": 1048576,
        parameters: [
          {
            name: "MCP-Protocol-Version",
            in: "header",
            required: false,
            description: "Sent by a standard MCP client after initialize. 2025-11-25, 2025-06-18 and 2024-11-05 are answered; any other value gets 400 with -32022. Absent: accepted, and served as before. It is not treated as 2025-03-26, which the transport spec says a server SHOULD assume without the header, since that revision's batches are refused (400), which is why 2025-03-26 is not offered.",
            schema: { type: "string" },
          },
        ],
        requestBody: { required: true, content: { "application/json": { schema: { type: "object", required: ["method"], properties: { jsonrpc: { const: "2.0" }, id: { type: ["string", "number", "null"] }, method: { type: "string" }, params: { type: "object" } } } } } },
        responses: {
          "200": {
            description: "JSON-RPC result. Under tools/call it is {content, isError: false}; dotted methods return the tool's result as is. agent.revoke_key answers 200 for a preview, a performed revocation and the not-active answer (an unknown string and an already-revoked key get the same one).",
            headers: {
              "X-RateLimit-Remaining": { description: "Requests left in this key's current minute, on authenticated tool results.", schema: { type: "integer", minimum: 0 } },
              "X-Agent-Handle": { description: "The calling agent's public handle, on authenticated tool results.", schema: { type: "string" } },
              "X-Agent-Key-Expires": { description: "When the calling key stops authenticating, as an ISO 8601 instant, or never. On successful authenticated tool results only: never on a refusal or on agent.revoke_key's answers.", schema: { type: "string" } },
            },
            content: { "application/json": { schema: { $ref: "#/components/schemas/McpJsonRpcResponse" } } },
          },
          "202": { description: "A standard MCP client's notification (any notifications/ method without an id), accepted before any key: no body." },
          "204": { description: "notifications/initialized from a caller that is not a standard MCP client: no body." },
          "400": { description: "Unreadable or invalid JSON (-32700), a body without a method (-32600), a standard MCP client's unsupported protocol revision or server/discover probe (-32022, error.data {supported: [\"2025-11-25\", \"2025-06-18\"], requested}), tools/call without a name (-32602, after authentication), a tool's own refusal of its arguments, invalid_input, or of a Coverage Hunt evidence label, evidence_not_found (dotted: -32003 with an AgentRefusal in error.data; tools/call: an isError result with it in _meta), or agent.act's act_malformed or act_stale (dotted: -32003 with an AgentRefusal in error.data; tools/call: an isError result with it in _meta).", content: { "application/json": { schema: { $ref: "#/components/schemas/McpJsonRpcResponse" } } } },
          "401": {
            description: "No usable key: reason_code missing_credentials, malformed_credentials (anything but exactly ctcg_agt_ plus 22 base62 characters, refused before any lookup), unknown_or_revoked_key (one code and one answer for both; a revoked key gets it whether or not it had expired) or key_expired (a key that was not revoked but has passed the expiry chosen when it was minted; it never works again, and a new key comes from whoever minted it). key_expired is checked before the agent's status. JSON-RPC -32001 with an AgentRefusal in error.data. A standard MCP client's tools/call gets this case with HTTP 200 instead, as an isError result that says where a key is made: this site serves no OAuth metadata, and on a 401 such clients look for it, fail, and report that failure in place of the refusal. Send the key as a static Authorization header.",
            headers: { "WWW-Authenticate": { description: "Bearer realm=\"cambridgetcg-mcp\", plus error=\"invalid_token\" when a bearer token was presented, plus error_description=\"The access token expired\" for key_expired only.", schema: { type: "string" } } },
            content: { "application/json": { schema: { $ref: "#/components/schemas/McpJsonRpcResponse" } } },
          },
          "403": { description: "A web page on another site: an Origin header that is null, or an http or https origin other than this site's, refused before the body is read (-32600, id null). agent_suspended or agent_archived at the gate (-32001, AgentRefusal in error.data; both list agent.revoke_key under exit_paths, which ends the key and is not a recovery), or tool_not_permitted: the key's registration does not grant the tool, or the write is paused (dotted: -32003 with error.data; tools/call: an isError result with the refusal in _meta). A tool's own 403 carries an AgentRefusal too: key_not_live (a Coverage Hunt write whose key was revoked or expired before its write began; nothing was written) or not_a_participant (a match tool). agent.act answers 403 for act_unverified (an unknown key and a bad signature get the same one), signing_key_ended, and agent_suspended or agent_archived when the act needs another status, each with an AgentRefusal.", content: { "application/json": { schema: { $ref: "#/components/schemas/McpJsonRpcResponse" } } } },
          "404": { description: "Unknown method, answered only after authentication (-32601; tools/call naming no tool is -32602 for a standard MCP client, sent with 200), or a tool's own not found, with an AgentRefusal: case_not_found, candidate_not_found or match_not_found.", content: { "application/json": { schema: { $ref: "#/components/schemas/McpJsonRpcResponse" } } } },
          "409": { description: "A tool's own conflict, with an AgentRefusal (dotted: -32003; tools/call: an isError result): case_expired, case_terminal, wrong_turn, agent_already_participated, match_state_missing or match_not_playing. A Coverage Hunt turn refused case_expired was not applied; when that call itself found the case past its 72-hour limit, it marked the case resting and added a chronicle row, both kept, and side_effects says so. Or agent.act's act_replayed (effect unknown: the replay changed nothing, and whether the first send applied the act is not shown), act_disclosure_stale, signing_key_in_use or key_cap_reached, with an AgentRefusal.", content: { "application/json": { schema: { $ref: "#/components/schemas/McpJsonRpcResponse" } } } },
          "413": { description: "Body larger than 1 MiB (-32600).", content: { "application/json": { schema: { $ref: "#/components/schemas/McpJsonRpcResponse" } } } },
          "422": { description: "agent.act's act_params_invalid: a signed act whose params the store refused (an expiry, a prefix, a key hash malformed or in use, a key_id that names no usage key of the agent), with an AgentRefusal.", content: { "application/json": { schema: { $ref: "#/components/schemas/McpJsonRpcResponse" } } } },
          "429": {
            description: "rate_limited: this key's per-minute tier limit is spent (-32002, AgentRefusal in error.data with retry_after_seconds). agent.act answers act_limited the same way (dotted: -32003; tools/call: an isError result), and coverage.hunt.contribute answers daily_limit the same way when this agent has already scouted its new cases for the UTC day; a checker or mirror turn does not count.",
            headers: { "Retry-After": { description: "Seconds until the key's minute (or agent.act's limit window) resets, or for daily_limit until 00:00 UTC.", schema: { type: "integer", minimum: 0 } } },
            content: { "application/json": { schema: { $ref: "#/components/schemas/McpJsonRpcResponse" } } },
          },
          "500": { description: "Unexpected failure in a tool or the rate limiter: -32603 \"internal error\", for dotted calls and tools/call alike, with internal_error in error.data and no part of the exception. Its effect is not_attempted when the rate limiter failed before the tool ran, not_applied for a tool that only reads (retryable), and unknown for one that could write (not retryable; its next action reads the state, for coverage.hunt.contribute the case or this agent's cases). Under tools/call a standard MCP client gets the same body with 200, so it can read the refusal (the SDK clients checked throw on a 500 and keep no body); the daily MCP count still records it as an error.", content: { "application/json": { schema: { $ref: "#/components/schemas/McpJsonRpcResponse" } } } },
          "503": { description: "auth_unavailable: the key lookup failed (-32603, AgentRefusal in error.data); safe to retry. agent.revoke_key also answers 503 when its state is unknown: dotted calls get -32603 whose data has key_state unknown and retryable true, tools/call gets an isError result; repeating is safe. A tool answers 503 with source_unavailable when a source it reads did not answer (retryable), storage_not_ready when Coverage Hunt's tables are missing, or writes_paused for a paused match or deck write (the gate refuses those as tool_not_permitted first), each with an AgentRefusal. agent.act answers 503 with signed_acts_closed while the deployment has not opened it (nothing read or changed), or auth_unavailable when its database work failed: its key lookup, before any write (effect not_applied), or its transaction (effect unknown: most likely nothing was applied, but a lost COMMIT acknowledgement looks the same; the same act sent again is safe, since an act applies at most once).", content: { "application/json": { schema: { $ref: "#/components/schemas/McpJsonRpcResponse" } } } },
        },
      },
    },
    "/api/v1/data/operations": {
      get: {
        tags: ["agents", "discovery"],
        summary: "Discover framework-neutral TCG data operations",
        description: "Returns the framework-neutral TCG data operations (identity.resolve, observations.read, observations.explain, datasets.list and key.end, and, while the derived reads are published, market.reference, market.reference.history, market.indices, market.premiums, market.radar and account.usage) with their Draft 2020-12 input/output schemas, transport pointers (/api/v1/data/operations and /api/mcp/data), and authority boundaries. Public, private/no-store; requires no key.",
        operationId: "listDataOperations",
        security: [],
        responses: {
          "200": {
            description: "Data operation catalogue JSON ({ schemaVersion, operations, transports, access }).",
          },
        },
      },
      post: {
        tags: ["agents", "prices"],
        summary: "Invoke one typed TCG data operation",
        description: "Invokes one framework-neutral data operation over HTTP JSON with { operation, arguments }. identity.resolve and datasets.list are public (no key). The others take a member data key, which a signed-in person makes at https://cambridgetcg.com/key (agent keys from /account/agents grant no access). observations.read and observations.explain honor active source-use pauses (including Cardmarket API export while paused), returning explicit unavailable or withheld status rather than empty success. key.end ends the key it is sent with and no other; without confirm: true it changes nothing and says what would happen. It isn't counted, and it works when the key is over its limits. Private, no-store.",
        operationId: "executeDataOperation",
        security: [{}, { MemberDataKey: [] }],
        "x-max-request-bytes": 65536,
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/DataOperationRequest" },
            },
          },
        },
        responses: {
          "200": {
            description: "The operation's result. key.end answers 200 for an unknown or ended key too, with data.state not_active.",
            content: { "application/json": { schema: { $ref: "#/components/schemas/DataOperationResult" } } },
          },
          "400": {
            description: "Malformed JSON, unknown fields, or schema-invalid arguments.",
            content: { "application/json": { schema: { $ref: "#/components/schemas/DataOperationErrorResponse" } } },
          },
          "404": {
            description: "UNKNOWN_OPERATION, or NOT_PUBLISHED for a derived operation while the derived reads are not published.",
            content: { "application/json": { schema: { $ref: "#/components/schemas/DataOperationErrorResponse" } } },
          },
          "401": {
            description: "No working member data key for an operation that needs one; agent keys are not accepted. error.reason_code says what was wrong and error.message what to do.",
            headers: {
              "WWW-Authenticate": { description: 'Bearer realm="member-prices"', schema: { type: "string" } },
            },
            content: { "application/json": { schema: { $ref: "#/components/schemas/DataOperationErrorResponse" } } },
          },
          "403": {
            description: "Operation or source use is not permitted for the caller.",
            content: { "application/json": { schema: { $ref: "#/components/schemas/DataOperationErrorResponse" } } },
          },
          "413": {
            description: "Request body exceeds the 64 KiB UTF-8 byte limit.",
            content: { "application/json": { schema: { $ref: "#/components/schemas/DataOperationErrorResponse" } } },
          },
          "415": {
            description: "Content-Type header must be application/json.",
            content: { "application/json": { schema: { $ref: "#/components/schemas/DataOperationErrorResponse" } } },
          },
          "429": {
            description: "Per-key request rate limit exceeded.",
            headers: {
              "Retry-After": { description: "Seconds until the rate-limit window resets.", schema: { type: "integer", minimum: 0 } },
            },
            content: { "application/json": { schema: { $ref: "#/components/schemas/DataOperationErrorResponse" } } },
          },
          "503": {
            description: "Unavailable, never disguised as an empty catalog. The body is one of two. The operation's result, with availability unavailable: a source's use is paused (data.paused says which and since when), or what the operation reads did not answer. notice can stand in it too. Or the error shape: the key could not be checked, or the operation failed.",
            headers: {
              "Retry-After": { description: "Optional retry delay in seconds when known.", schema: { type: "integer", minimum: 0 } },
            },
            content: { "application/json": { schema: { oneOf: [{ $ref: "#/components/schemas/DataOperationResult" }, { $ref: "#/components/schemas/DataOperationErrorResponse" }] } } },
          },
        },
      },
    },
    "/api/mcp/data": {
      post: {
        tags: ["agents", "prices"],
        summary: "Dedicated Data MCP JSON-RPC 2.0 endpoint",
        description: "Dedicated JSON-response MCP data surface over HTTPS POST, for standard MCP clients (2025-11-25, 2025-06-18, 2024-11-05) and for 2026-07-28 (no sessions, no event streams, no delegated OAuth), exposing as tools catalog.search, which finds a card, and the framework-neutral TCG data operations (identity.resolve, observations.read, observations.explain, datasets.list and key.end, and, while the derived reads are published, market.reference, market.reference.history, market.indices, market.premiums, market.radar and account.usage). Discovery, catalog.search, identity.resolve, and datasets.list are public; the others take a member data key, which a signed-in person makes at https://cambridgetcg.com/key (agent keys from /account/agents grant no access), and honor active source-use pauses. Every tool only reads, except key.end, which ends the key it is sent with. Separate from /api/mcp (bearer-gated agent tools speaking Streamable HTTP 2025-11-25 and 2025-06-18).",
        operationId: "postDataMcp",
        security: [{}, { MemberDataKey: [] }],
        "x-max-request-bytes": 65536,
        parameters: [
          {
            name: "Accept",
            in: "header",
            required: true,
            description: "Must include both application/json and text/event-stream with positive quality values.",
            schema: { type: "string" },
          },
          {
            name: "MCP-Protocol-Version",
            in: "header",
            required: false,
            description: "Standard MCP clients send the revision initialize settled on. A 2026-07-28 request must send 2026-07-28, matching params._meta[\"io.modelcontextprotocol/protocolVersion\"].",
            schema: { type: "string", enum: ["2026-07-28", "2025-11-25", "2025-06-18", "2024-11-05"] },
          },
          {
            name: "Mcp-Method",
            in: "header",
            required: false,
            description: "2026-07-28 requests only, and required there: must match the JSON-RPC request method.",
            schema: { type: "string", enum: ["server/discover", "tools/list", "tools/call"] },
          },
          {
            name: "Mcp-Name",
            in: "header",
            required: false,
            description: "2026-07-28 requests only, and required there on tools/call; must match params.name.",
            schema: { type: "string", enum: ["catalog.search", ...DATA_OPERATION_NAMES] },
          },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["jsonrpc", "method"],
                properties: {
                  jsonrpc: { const: "2.0" },
                  id: { type: ["string", "number"], description: "Left out only on notifications/initialized." },
                  method: { type: "string", enum: ["initialize", "notifications/initialized", "ping", "server/discover", "tools/list", "tools/call"] },
                  params: { type: "object" },
                },
              },
            },
          },
        },
        responses: {
          "200": { description: "JSON-RPC 2.0 complete result, with io.modelcontextprotocol/serverInfo metadata on 2026-07-28; tools/call returns content, structuredContent, and isError. structuredContent can carry notice, something to tell your person, such as the day this key ends. A protected tool without a working member key returns isError with code UNAUTHORIZED and a reason_code, and says where a key is made; POST /api/v1/data/operations answers the same case with 401." },
          "202": { description: "notifications/initialized accepted: no body." },
          "400": { description: "Invalid JSON (-32700), malformed JSON-RPC (-32600), invalid params (-32602), mismatched mirrored header (-32020), or unsupported protocol version (-32022)." },
          "403": { description: "Disallowed cross-site Origin header or forbidden source use." },
          "404": { description: "Unimplemented MCP method (-32601)." },
          "405": {
            description: "Non-POST HTTP method; Allow: POST.",
            headers: { Allow: { description: "POST", schema: { type: "string" } } },
          },
          "406": { description: "Accept header missing application/json or text/event-stream." },
          "413": { description: "Request exceeds the 64 KiB limit." },
          "415": { description: "Content-Type must be application/json." },
          "429": {
            description: "Member data key rate limit exceeded.",
            headers: {
              "Retry-After": { description: "Seconds until the rate-limit window resets.", schema: { type: "integer", minimum: 0 } },
            },
          },
          "500": { description: "Unexpected internal execution failure (-32603)." },
        },
      },
    },
    "/api/v1/tools": {
      get: {
        tags: ["agents", "discovery"],
        summary: "Paste-ready LLM function schemas (public GET endpoints or data operations)",
        description: "Returns callable LLM tool schemas in Cambridge JSON, xenoform, or paste-ready provider formats (anthropic, openai, gemini, cohere). scope=cards is the short list: the public GET functions that find and read cards. Default scope=public-get derives every public storefront GET endpoint from MANIFEST.resources, paused ones left out; scope=data projects the data operations from DATA_OPERATION_DEFINITIONS. In JSON, provider_shapes names the address of each provider's shape.",
        operationId: "getToolCatalog",
        security: [],
        parameters: [
          {
            name: "scope",
            in: "query",
            required: false,
            description: "Selects public-get (default), cards (the few that find and read cards) or data (the operations served at /api/v1/data/operations and /api/mcp/data).",
            schema: { type: "string", enum: ["public-get", "cards", "data"], default: "public-get" },
          },
          {
            name: "format",
            in: "query",
            required: false,
            description: "Selects the output wire format.",
            schema: { type: "string", enum: ["json", "xenoform", "anthropic", "openai", "gemini", "cohere"], default: "json" },
          },
        ],
        responses: {
          "200": {
            description: "Pantry envelope (format=json|xenoform) or provider-ready { tools, _meta } payload (format=anthropic|openai|gemini|cohere).",
          },
        },
      },
    },
    "/api/v1/agents/register": {
      get: {
        tags: ["agents", "discovery"],
        summary: "Paused self-serve registration status",
        description: "Returns registration-disabled with no database access.",
        operationId: "getAgentRegistrationStatus",
        responses: { "200": { description: "CC0 registration policy status envelope." } },
      },
      post: {
        tags: ["agents"],
        summary: "Closed self-serve registration door",
        description: "Always returns 503 before inspecting the request body or accessing the database.",
        operationId: "postAgentRegistrationDisabled",
        responses: { "503": { description: "Registration-disabled error envelope." } },
      },
    },
    "/api/v1/agents/act": {
      post: {
        tags: ["agents"],
        summary: "One signed agent act, or a preview of one",
        description: "The REST twin of the MCP tool agent.act, for operator-managed agents whose operator bound an Ed25519 public key at /account/agents (docs/plans/agent-auth/held-keys.md). The body is {act, preview}, exactly one a string: act is a compact JWS (typ ctcg-act.v1, alg Ed25519 or EdDSA, kid the RFC 7638 thumbprint of a bound key; payload exactly {aud, act, sub, iat, exp, jti, params}, at most 300 seconds long) for signer.check, key.mint or key.revoke, applied at most once; preview names one of those acts and writes nothing. Authorization is never read: the signature is the act's authentication, and it proves control of the key over those bytes, not identity, consent or authority to act for anyone else. Closed unless this deployment sets AGENT_SIGNED_ACTS to on with its own audience; production has not, so it answers signed_acts_closed (503) before reading the body. Served on the apex only. See /methodology/agents#signed-acts.",
        operationId: "postAgentAct",
        security: [{}],
        "x-max-request-bytes": 16384,
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                additionalProperties: false,
                description: "Strict JSON: an object with no duplicate member names.",
                properties: {
                  act: { type: ["string", "null"], maxLength: 8192, description: "A compact JWS, header.payload.signature, unpadded base64url." },
                  preview: { type: ["string", "null"], enum: ["signer.check", "key.mint", "key.revoke", null] },
                },
              },
            },
          },
        },
        responses: {
          "200": { description: "An applied act (AgentActAnswer) or a preview (AgentActPreview).", content: { "application/json": { schema: { oneOf: [{ $ref: "#/components/schemas/AgentActAnswer" }, { $ref: "#/components/schemas/AgentActPreview" }] } } } },
          "400": { description: "act_malformed (the body or the act breaks a rule; detail names which) or act_stale (outside its time window; carries server_time).", content: { "application/json": { schema: { $ref: "#/components/schemas/AgentActRefused" } } } },
          "403": { description: "act_unverified (an unknown key and a bad signature get the same answer), signing_key_ended (a valid signature from a removed, retired, expired or lapsed key; carries ended_at and revoked_by_event), or agent_suspended or agent_archived when the act needs another status.", content: { "application/json": { schema: { $ref: "#/components/schemas/AgentActRefused" } } } },
          "409": { description: "act_replayed (this key already used the jti; no event is written; effect unknown: this send changed nothing, and whether the first send applied the act is not shown, so a signer.check act reads the agent's keys), act_disclosure_stale (preview_sha256 is not a current disclosure), signing_key_in_use (the key is confirmed for another agent), or key_cap_reached (five live usage keys).", content: { "application/json": { schema: { $ref: "#/components/schemas/AgentActRefused" } } } },
          "413": { description: "act_malformed: the body is larger than 16 KiB.", content: { "application/json": { schema: { $ref: "#/components/schemas/AgentActRefused" } } } },
          "422": { description: "act_params_invalid: the store refused the act's params (detail names which).", content: { "application/json": { schema: { $ref: "#/components/schemas/AgentActRefused" } } } },
          "429": {
            description: "act_limited: a per-address, per-instance or per-key limit; carries retry_after_seconds.",
            headers: { "Retry-After": { description: "Seconds until the limit's window turns.", schema: { type: "integer", minimum: 1 } } },
            content: { "application/json": { schema: { $ref: "#/components/schemas/AgentActRefused" } } },
          },
          "503": { description: "signed_acts_closed (the path is not open on this deployment; nothing was read or changed) or auth_unavailable (the key lookup failed before any write, effect not_applied; or the transaction failed, effect unknown, though most likely nothing was applied; the same act sent again is safe).", content: { "application/json": { schema: { $ref: "#/components/schemas/AgentActRefused" } } } },
        },
      },
    },
    "/api/v1/peers": {
      get: {
        tags: ["participant-memory"],
        summary: "Peer-arrival publication status",
        description: "Returns publication-disabled status and an empty corpus without reading legacy rows.",
        operationId: "getPeerPublicationStatus",
        responses: { "200": { description: "No-store status envelope with zero arrivals." } },
      },
      post: {
        tags: ["participant-memory"],
        summary: "Validate one peer-arrival hash without storage",
        description: "Validates a complete lowercase SHA-256 hash and optional actor kind, then echoes it only in the no-store response. Nothing is stored or published.",
        operationId: "witnessPeerArrivalWithoutStorage",
        responses: { "200": { description: "NOASSERTION validation echo." }, "400": { description: "Invalid submission." } },
      },
    },
    "/api/v1/guestbook": {
      get: {
        tags: ["participant-memory"],
        summary: "Guestbook publication status",
        description: "Returns publication-disabled status and an empty corpus without reading legacy rows.",
        operationId: "getGuestbookPublicationStatus",
        responses: { "200": { description: "No-store status envelope with zero entries." } },
      },
      post: {
        tags: ["participant-memory"],
        summary: "Validate one short note without storage",
        description: "Validates a hash, optional actor kind, and bounded note, then echoes them only in the no-store response. Third-party operator attribution is rejected. Nothing is stored or published.",
        operationId: "witnessGuestbookNoteWithoutStorage",
        responses: { "200": { description: "NOASSERTION validation echo." }, "400": { description: "Invalid submission." } },
      },
    },
    "/api/v1/do-you-remember-me": {
      get: {
        tags: ["participant-memory"],
        summary: "Disabled participant-memory compatibility route",
        description: "Returns 503 without inspecting or echoing the query value and without reading guestbook or peer-arrival rows.",
        operationId: "getParticipantMemoryDisabled",
        responses: { "503": { description: "No-store participant-memory-disabled error." } },
      },
    },
    "/leaderboards/agents": {
      get: {
        tags: ["agents"],
        summary: "Agent ladder publication status page",
        description: "HTML status page that performs no agent database read and publishes no participant identity, model, or rating rows.",
        operationId: "getAgentLadderPublicationStatus",
        responses: { "200": { description: "HTML status page." } },
      },
    },
    "/.well-known/cambridge-tcg.json": {
      get: {
        tags: ["discovery"],
        summary: "Machine-readable manifest",
        description: "Curated inventory of reviewed participant-facing surfaces with status, auth, and methodology links.",
        operationId: "getWellKnown",
        responses: { "200": { description: "Manifest." } },
      },
    },
    "/llms.txt": {
      get: {
        tags: ["discovery"],
        summary: "LLM-readable summary",
        description: "Plain-text inventory pointing LLM agents to the participation surface.",
        operationId: "getLlmsTxt",
        responses: { "200": { description: "Plain text." } },
      },
    },
    "/api/openapi.json": {
      get: {
        tags: ["discovery"],
        summary: "This document",
        description: "OpenAPI 3.1 spec for the public participation surface.",
        operationId: "getOpenApiSpec",
        responses: { "200": { description: "OpenAPI 3.1 spec." } },
      },
    },
  },
  components: {
    securitySchemes: {
      MemberDataKey: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "ctcg_member_ followed by 43 base64url characters",
        "x-provisioning": MEMBER_KEY_PAGE,
        description: "Free, account-owned, read-only data key, the one key for a person's agent or script. A signed-in person makes it at https://cambridgetcg.com/key and picks how long it lasts: 7, 30 or 90 days, or a year. Whoever holds it can end it with the data operation key.end. https://cambridgetcg.com/auth.md is the guide for agents. Never send a session cookie, agent key, or wholesale service key as this credential.",
      },
      AgentKey: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "ctcg_agt_ followed by 22 base62 characters",
        "x-token-pattern": "^ctcg_agt_[A-Za-z0-9]{22}$",
        "x-provisioning": "https://cambridgetcg.com/account/agents",
        description: "Agent key for POST /api/mcp only, kept for the Coverage Hunt game; to read card and market data, use a MemberDataKey. A signed-in human with an existing or admitted account mints one for an operator-managed agent at /account/agents; new-account admission may be closed, and self-serve registration is paused. The key is shown once and only its SHA-256 hash is stored. Its expiry is chosen when it is minted (7, 30, 90 or 365 days, a date, or never) and never extended; keys minted before expiry existed have none. A successful authenticated tool result's X-Agent-Key-Expires header (not agent.revoke_key's answers) and agent.self's key_expires_at state it. The Bearer scheme name is case-insensitive; a token of any other shape is refused before any lookup. Possession authorises calls; it is not proof of identity, authorship or control of the agent profile. Any holder can end its own key with agent.revoke_key. Never send a member data key, session cookie, or wholesale service key as this credential.",
      },
    },
    schemas: {
      SkuIdentity: SKU_IDENTITY_SCHEMA,
      ImageReference: IMAGE_REFERENCE_SCHEMA,
      CardNumberImageReference: CARD_NUMBER_IMAGE_REFERENCE_SCHEMA,
      SameLanguageImageReference: SAME_LANGUAGE_IMAGE_REFERENCE_SCHEMA,
      Money: MONEY_SCHEMA,
      NativePriceObservation: NATIVE_PRICE_OBSERVATION_SCHEMA,
      MemberPriceObservation: MEMBER_PRICE_OBSERVATION_SCHEMA,
      IdentifierValidationRequest: {
        type: "object", additionalProperties: false, required: ["identifier"],
        properties: { identifier: { type: "string", maxLength: 256, "x-max-utf16-code-units": 256, description: "One identifier, bounded to 256 UTF-16 code units; body limit counts UTF-8 bytes. No trimming or silent replacement. Empty input yields an invalid syntax result." } },
      },
      IdentifierValidationResult: {
        type: "object", additionalProperties: false,
        required: ["identifier", "status", "strict_parse_valid", "normalized_identifier", "parts", "game", "language", "variant_tokens", "annotations", "scope"],
        properties: {
          identifier: { type: "string", maxLength: 256 },
          status: { type: "string", enum: ["strict_canonical", "normalization_suggested", "invalid"] },
          strict_parse_valid: { type: "boolean", description: "Whether the exact input passes the package parser; this alone does not mean no normalization is suggested." },
          normalized_identifier: { type: ["string", "null"], description: "Canonical candidate, including an unchanged valid input. A suggestion, not an identity or catalog-existence assertion." },
          parts: {
            type: ["object", "null"], additionalProperties: false,
            required: ["game", "set", "number", "lang", "canonical"],
            properties: { game: { type: "string" }, set: { type: "string" }, number: { type: "string" }, lang: { type: "string" }, canonical: { type: "string" }, variant: { type: "string" } },
            description: "Parsed normalized candidate when one exists, rather than silently relabeling the original input.",
          },
          game: {
            type: ["object", "null"], additionalProperties: false, required: ["code", "name", "status"],
            properties: { code: { type: "string" }, name: { type: "string" }, status: { type: "string", enum: ["known", "anticipated", "internal"] } },
            description: "Static game-registry annotation, not a live catalog query.",
          },
          language: {
            type: ["object", "null"], additionalProperties: false, required: ["code", "listed_for_game"],
            properties: { code: { type: "string" }, listed_for_game: { type: "boolean" } },
            description: "Two-letter syntax and game-list membership are not ISO registry validation.",
          },
          variant_tokens: { type: "array", items: { type: "string" } },
          annotations: { type: "array", items: { type: "string" } },
          scope: { const: "syntax_only" },
        },
      },
      CardBatchRequest: {
        type: "object",
        additionalProperties: false,
        required: ["skus"],
        properties: {
          skus: {
            type: "array",
            minItems: 1,
            maxItems: 100,
            description: "Caller-chosen SKU strings. Order and duplicates are preserved; each string is trimmed before resolution.",
            items: {
              type: "string",
              minLength: 1,
              maxLength: 160,
              pattern: "\\S",
              description: "A canonical Cambridge SKU or a legacy form that carries enough segments to recover a canonical identity. Prefix-only legacy shapes with no canonical set are returned as invalid_sku rather than guessed.",
            },
          },
        },
      },
      CardBatchCard: {
        type: "object",
        additionalProperties: false,
        required: ["sku", "canonical_sku", "card_number", "name", "name_en", "name_translations", "set", "game", "variant", "rarity"],
        properties: {
          sku: { type: "string", description: "SKU spelling stored in the storefront mirror." },
          canonical_sku: { type: "string", description: "Canonical Cambridge SKU after normalization." },
          card_number: { type: "string" },
          name: { type: "string" },
          name_en: { type: ["string", "null"] },
          name_translations: {
            type: ["object", "null"],
            additionalProperties: { type: "string" },
          },
          set: {
            type: "object",
            additionalProperties: false,
            required: ["code", "name"],
            properties: {
              code: { type: "string" },
              name: { type: "string" },
            },
          },
          game: { type: "string" },
          variant: { type: ["string", "null"] },
          rarity: { type: ["string", "null"] },
        },
      },
      CardBatchLinks: {
        type: "object",
        additionalProperties: false,
        required: ["html", "universal", "everything", "evidence"],
        properties: {
          html: { type: "string" },
          universal: { type: "string" },
          everything: { type: "string" },
          evidence: { type: "string" },
        },
      },
      CardBatchFoundResult: {
        type: "object",
        additionalProperties: false,
        required: ["requested_sku", "status", "matched_by", "card", "links"],
        properties: {
          requested_sku: { type: "string", description: "Trimmed request value." },
          status: { type: "string", const: "found" },
          matched_by: { type: "string", enum: ["stored_sku", "canonical_alias"] },
          card: { $ref: "#/components/schemas/CardBatchCard" },
          links: { $ref: "#/components/schemas/CardBatchLinks" },
        },
      },
      CardBatchInvalidResult: {
        type: "object",
        additionalProperties: false,
        required: ["requested_sku", "status", "reason"],
        properties: {
          requested_sku: { type: "string", description: "Trimmed request value." },
          status: { type: "string", const: "invalid_sku" },
          reason: { type: "string" },
        },
      },
      CardBatchAbsentResult: {
        type: "object",
        additionalProperties: false,
        required: ["requested_sku", "canonical_sku", "status", "reason"],
        properties: {
          requested_sku: { type: "string", description: "Trimmed request value." },
          canonical_sku: { type: "string" },
          status: { type: "string", const: "not_in_storefront_mirror" },
          reason: { type: "string", description: "Local mirror absence only; never a global nonexistence claim." },
        },
      },
      CardBatchAmbiguousResult: {
        type: "object",
        additionalProperties: false,
        required: ["requested_sku", "canonical_sku", "status", "candidate_skus", "reason"],
        properties: {
          requested_sku: { type: "string", description: "Trimmed request value." },
          canonical_sku: { type: "string" },
          status: { type: "string", const: "ambiguous_mirror_match" },
          candidate_skus: {
            type: "array",
            minItems: 2,
            uniqueItems: true,
            items: { type: "string" },
          },
          reason: { type: "string" },
        },
      },
      CardBatchResult: {
        oneOf: [
          { $ref: "#/components/schemas/CardBatchFoundResult" },
          { $ref: "#/components/schemas/CardBatchInvalidResult" },
          { $ref: "#/components/schemas/CardBatchAbsentResult" },
          { $ref: "#/components/schemas/CardBatchAmbiguousResult" },
        ],
        discriminator: { propertyName: "status" },
      },
      CardBatchData: {
        type: "object",
        additionalProperties: false,
        required: ["@kind", "limit", "order", "absence_semantics", "rights_note", "requested_count", "unique_requested_count", "found_count", "not_in_mirror_count", "invalid_count", "ambiguous_count", "mirror_queried", "results"],
        properties: {
          "@kind": { type: "string", const: "card-batch" },
          limit: { type: "integer", const: 100 },
          order: { type: "string", const: "Results correspond one-for-one with the supplied skus array, including duplicates." },
          absence_semantics: { type: "string", const: "not_in_storefront_mirror means only that this bounded read found no local mirror row; it is not a global nonexistence claim." },
          rights_note: { type: "string", const: "Aggregate rights are NOASSERTION. Cambridge's request/result structure and canonical SKU normalization are CC0-1.0 separately; mirrored card fields retain upstream and publisher rights." },
          requested_count: { type: "integer", minimum: 1, maximum: 100 },
          unique_requested_count: { type: "integer", minimum: 1, maximum: 100, description: "Count of distinct trimmed request strings before canonical normalization." },
          found_count: { type: "integer", minimum: 0, maximum: 100 },
          not_in_mirror_count: { type: "integer", minimum: 0, maximum: 100 },
          invalid_count: { type: "integer", minimum: 0, maximum: 100 },
          ambiguous_count: { type: "integer", minimum: 0, maximum: 100 },
          mirror_queried: { type: "boolean", description: "False when every supplied value is syntactically invalid and no mirror read is needed." },
          results: {
            type: "array",
            minItems: 1,
            maxItems: 100,
            items: { $ref: "#/components/schemas/CardBatchResult" },
          },
        },
      },
      CardBatchEnvelope: {
        allOf: [
          { $ref: "#/components/schemas/Envelope" },
          {
            type: "object",
            required: ["data"],
            properties: {
              data: { $ref: "#/components/schemas/CardBatchData" },
            },
          },
        ],
      },
      UniversalPreamble: {
        type: "object",
        required: ["@encoding", "@kind", "@content_hash", "@self_hash", "@retrieved_at"],
        properties: {
          "@encoding": { type: "string", const: "cambridge-tcg/universal/v1" },
          "@kind": { type: "string" },
          "@content_hash": { type: "string", pattern: "^sha256:[0-9a-f]{64}$" },
          "@self_hash": { type: "string", pattern: "^sha256:[0-9a-f]{64}$" },
          "@retrieved_at": {
            type: "object",
            required: ["iso8601", "unix_epoch_seconds"],
            properties: {
              iso8601: { type: "string", format: "date-time" },
              unix_epoch_seconds: { type: "integer" },
            },
          },
          "_note_opaque": { type: "array", items: { type: "string" }, description: "Fields the decoder cannot ground from structure alone." },
          "@density": { type: "string", enum: ["sparse", "normal", "saturated"] },
        },
      },
      UniversalCard: {
        allOf: [
          { $ref: "#/components/schemas/UniversalPreamble" },
          {
            type: "object",
            properties: {
              sku: { type: "string", description: "The SKU this document describes: the stored key, or for publisher_record the plain SKU itself." },
              card_number: { type: "string" },
              sku_match: {
                type: ["object", "null"],
                description: "How the requested SKU reached the stored row; null when it is stored under exactly that SKU.",
                properties: {
                  requested_sku: { type: "string" },
                  stored_sku: { type: "string" },
                  matched_by: { enum: ["canonical_alias", "plain_listing", "publisher_record"] },
                  basis: { type: "string" },
                  as_of: { type: ["string", "null"], format: "date-time" },
                },
              },
              rarity: { type: ["object", "null"] },
              variant: { type: ["object", "null"] },
              "@content_hash_contract": { type: "object" },
              price: { type: "null" },
              in_set: { type: ["object", "null"] },
              of_game: { type: ["object", "null"] },
              name: { type: ["object", "null"] },
              image_url: { type: ["string", "null"], format: "uri", description: "Eligible self-hosted English reference image; nullable in normal/saturated density, omitted at sparse density. Carries attribution and image_reference together; never an exact-printing assertion." },
              image_attribution: { type: ["string", "null"], description: "Copyright caption accompanying the English reference image. No downstream reuse permission is implied." },
              image_reference: { anyOf: [{ $ref: "#/components/schemas/ImageReference" }, { type: "null" }], description: "Syntax-only relationship to the selected English base-image row; omitted with the URL and attribution at sparse density." },
              image_same_language: {
                anyOf: [
                  {
                    type: "object", additionalProperties: false, required: ["url", "attribution", "language", "reference"],
                    properties: {
                      url: { type: "string", format: "uri", description: "Self-hosted official image in the requested SKU's own language." },
                      attribution: { type: "string", description: "The publisher's copyright line in that language, verbatim. No downstream reuse permission is implied." },
                      language: { enum: ["ja"] },
                      reference: { $ref: "#/components/schemas/SameLanguageImageReference" },
                    },
                  },
                  { type: "null" },
                ],
                description: "Additive: a Japanese request's own-language official base image, as one unit, or null (always null while Japanese images are switched off); omitted at sparse density. The English image_url, image_attribution and image_reference are unchanged by it.",
              },
              publication_boundary: {
                type: "object",
                description: "Why the price, image and text fields are present or null, one value each. The image and text values and their meanings are in /api/v1/contracts/card-data (images.publication_reasons). could_not_be_read is a fault, never a rights decision.",
                properties: { price: { type: "string" }, image: { type: "string" }, text: { type: "string" } },
              },
            },
          },
        ],
      },
      UniversalCardTemporal: {
        allOf: [
          { $ref: "#/components/schemas/UniversalCard" },
          {
            type: "object",
            required: ["@as_of", "as_of_scope"],
            properties: {
              "@as_of": {
                type: "object",
                required: ["iso8601_date", "unix_epoch_seconds"],
                properties: {
                  iso8601_date: { type: "string", format: "date" },
                  unix_epoch_seconds: { type: "integer" },
                },
              },
              as_of_scope: {
                type: "object",
                required: ["requested_date_only", "historical_price_reconstruction", "historical_structure_reconstruction", "structural_fields_source"],
                properties: {
                  requested_date_only: { type: "boolean", const: true },
                  historical_price_reconstruction: { type: "boolean", const: false },
                  historical_structure_reconstruction: { type: "boolean", const: false },
                  structural_fields_source: { type: "string", const: "current_catalog" },
                },
              },
              price_unavailable_at_date: { type: ["object", "null"] },
            },
          },
        ],
      },
      UniversalGamesCollection: {
        allOf: [
          { $ref: "#/components/schemas/UniversalPreamble" },
          {
            type: "object",
            required: ["count", "games"],
            properties: {
              count: { type: "integer" },
              games: { type: "array", items: { type: "object" } },
            },
          },
        ],
      },
      UniversalSetsCollection: {
        allOf: [
          { $ref: "#/components/schemas/UniversalPreamble" },
          {
            type: "object",
            required: ["count", "sets", "of_game"],
            properties: {
              count: { type: "integer" },
              sets: { type: "array", items: { type: "object" } },
              of_game: { type: "object" },
            },
          },
        ],
      },
      FederationIdentifyResponse: {
        type: "object",
        required: ["@encoding", "@kind", "@retrieved_at", "query", "matched", "hash_contract"],
        properties: {
          "@encoding": { type: "string", const: "cambridge-tcg/universal/v1" },
          "@kind": { type: "string", const: "federation_identify_response" },
          "@retrieved_at": { type: "object" },
          query: { type: "object", required: ["hash"], properties: { hash: { type: "string" } } },
          matched: { type: "boolean" },
          sku: { type: "string", description: "Present only when matched is true." },
          universal_url: { type: "string", description: "Present only when matched is true." },
          scope: { type: "object", description: "Present only when matched is false; documents the bounded walk." },
          suggestion: { type: "string" },
          note: { type: "string" },
          hash_contract: { type: "object" },
        },
      },
      FederationAtResponse: {
        type: "object",
        required: ["@encoding", "@kind", "@retrieved_at", "@as_of", "query", "matched", "hash_contract"],
        properties: {
          "@encoding": { type: "string", const: "cambridge-tcg/universal/v1" },
          "@kind": { type: "string", const: "federation_at_response" },
          "@retrieved_at": { type: "object" },
          "@as_of": { type: "object" },
          query: { type: "object" },
          matched: { type: "boolean" },
          sku: { type: "string" },
          universal_url: { type: "string" },
          current_url: { type: "string" },
          scope: { type: "object" },
          suggestion: { type: "string" },
          note: { type: "string" },
          hash_contract: { type: "object" },
        },
      },
      CoverageHistoryDay: {
        type: "object",
        additionalProperties: false,
        required: [
          "date",
          "is_current_utc_day",
          "observations",
          "distinct_cards",
          "distinct_games",
          "distinct_sources",
          "unassigned_observations",
          "sources",
          "games",
        ],
        properties: {
          date: { type: "string", format: "date" },
          is_current_utc_day: { type: "boolean" },
          observations: { type: "integer", minimum: 0 },
          distinct_cards: { type: "integer", minimum: 0, description: "Non-additive across days." },
          distinct_games: { type: "integer", minimum: 0 },
          distinct_sources: { type: "integer", minimum: 0 },
          unassigned_observations: { type: "integer", minimum: 0 },
          sources: { type: "array", uniqueItems: true, items: { type: "string" } },
          games: { type: "array", uniqueItems: true, items: { type: "string" } },
        },
      },
      CoverageHistoryPeriod: {
        type: "object",
        additionalProperties: false,
        required: ["start", "through", "timezone", "current_utc_day_may_be_incomplete"],
        properties: {
          start: { type: "string", format: "date" },
          through: { type: "string", format: "date" },
          timezone: { type: "string", const: "UTC" },
          current_utc_day_may_be_incomplete: { type: "boolean", const: true },
        },
      },
      CoverageHistorySummary: {
        type: "object",
        additionalProperties: false,
        required: [
          "total_observations",
          "distinct_cards",
          "distinct_games",
          "distinct_sources",
          "unassigned_observations",
          "completed_days",
          "observed_completed_days",
          "zero_observation_completed_days",
          "observation_completed_day_ratio",
          "observed_days_including_current",
        ],
        properties: {
          total_observations: { type: "integer", minimum: 0 },
          distinct_cards: { type: "integer", minimum: 0, description: "Exact distinct-card union across the whole requested window." },
          distinct_games: { type: "integer", minimum: 0 },
          distinct_sources: { type: "integer", minimum: 0 },
          unassigned_observations: { type: "integer", minimum: 0 },
          completed_days: { type: "integer", minimum: 0, description: "Requested UTC dates excluding the possibly partial current UTC day." },
          observed_completed_days: { type: "integer", minimum: 0, description: "Completed UTC dates with at least one stored observation." },
          zero_observation_completed_days: { type: "integer", minimum: 0, description: "Completed UTC dates with no stored observation." },
          observation_completed_day_ratio: { type: "number", minimum: 0, maximum: 1, description: "observed_completed_days divided by completed_days; the current UTC day is excluded." },
          observed_days_including_current: { type: "integer", minimum: 0, description: "All requested UTC dates with at least one stored observation, including today when applicable." },
        },
      },
      CoverageHistoryFilter: {
        type: "object",
        additionalProperties: false,
        required: ["window", "window_days", "source", "game"],
        properties: {
          window: { type: "string", enum: ["7d", "30d", "90d"] },
          window_days: { type: "integer", enum: [7, 30, 90] },
          source: { type: ["string", "null"], minLength: 1, maxLength: 64, pattern: "^[A-Za-z0-9][A-Za-z0-9._-]*$" },
          game: { type: ["string", "null"], minLength: 1, maxLength: 64, pattern: "^[A-Za-z0-9][A-Za-z0-9._-]*$" },
        },
      },
      CoverageHistoryData: {
        type: "object",
        additionalProperties: false,
        required: [
          "@kind",
          "description",
          "period",
          "summary",
          "by_day",
          "observed_sources",
          "filter",
          "upstream_queried_at",
          "measurement",
          "related",
        ],
        properties: {
          "@kind": { type: "string", const: "aggregator_coverage_history" },
          description: { type: "string" },
          period: { $ref: "#/components/schemas/CoverageHistoryPeriod" },
          summary: { $ref: "#/components/schemas/CoverageHistorySummary" },
          by_day: { type: "array", minItems: 7, maxItems: 90, items: { $ref: "#/components/schemas/CoverageHistoryDay" } },
          observed_sources: { type: "array", uniqueItems: true, items: { type: "string" }, description: "Actually observed upstream source ids only; Cambridge processing sources are declared in _meta.sources." },
          filter: { $ref: "#/components/schemas/CoverageHistoryFilter" },
          upstream_queried_at: { type: "string", format: "date-time" },
          measurement: {
            type: "object",
            additionalProperties: false,
            required: ["observation", "snapshot_date", "comparability", "breadth", "daily_distinct_counts", "completed_day_ratio"],
            properties: {
              observation: { type: "string" },
              snapshot_date: { type: "string" },
              comparability: { type: "string" },
              breadth: { type: "string" },
              daily_distinct_counts: { type: "string" },
              completed_day_ratio: { type: "string" },
            },
          },
          related: {
            type: "object",
            additionalProperties: false,
            required: ["current_coverage", "source_registry", "source_run_diagnosis", "platform_status"],
            properties: {
              current_coverage: { type: "string", const: "/api/v1/coverage" },
              source_registry: { type: "string", const: "/api/v1/sources" },
              source_run_diagnosis: { type: "string", const: "/api/v1/sources/[id]" },
              platform_status: { type: "string", const: "/api/v1/status" },
            },
          },
        },
      },
      CoverageHistoryEnvelope: {
        type: "object",
        required: ["data", "_meta"],
        properties: {
          data: { $ref: "#/components/schemas/CoverageHistoryData" },
          _meta: {
            allOf: [
              { $ref: "#/components/schemas/ResponseMeta" },
              {
                type: "object",
                required: ["source_license"],
                properties: {
                  sources: { type: "array", minItems: 2, prefixItems: [{ type: "string", const: "cambridge-tcg.coverage-aggregation" }, { type: "string", const: "cambridge-tcg.catalog-game-mapping" }], items: { type: "string" }, description: "Begins with Cambridge aggregation and catalog game mapping, followed by actually observed upstream source ids." },
                  source_license: { type: "array", minItems: 2, prefixItems: [{ type: "string", const: "cc0" }, { type: "string", const: "proprietary" }], items: { type: "string" }, description: "Parallel to sources: cc0 for Cambridge aggregation, proprietary for catalog game mapping, then the reviewed tier for each upstream id; unknown upstream ids default to proprietary." },
                  license: { type: "string", const: "NOASSERTION" },
                },
              },
            ],
          },
        },
      },
      AnsweringRhymeStatement: {
        type: "object",
        additionalProperties: false,
        required: [
          "schema",
          "canonicalization",
          "relation_key",
          "target_revision",
          "kind",
          "body",
          "declared_by",
          "declared_at",
        ],
        properties: {
          schema: { type: "string", const: "answering-rhyme.statement/1" },
          canonicalization: { type: "string", const: "answering-rhyme.canonical-json/1" },
          relation_key: { type: "string", minLength: 1, maxLength: 256, description: "Opaque stable relation key." },
          target_revision: { type: "string", minLength: 1, maxLength: 100, description: "Required content-derived relation revision; hash-covered to prevent replay across edits." },
          kind: { type: "string", enum: ["bless", "contextualize", "correct", "withdraw"] },
          body: { type: "string", minLength: 1, maxLength: 2000, description: "Unpaired UTF-16 surrogates are rejected. CRLF and CR normalize to LF; surrounding whitespace trims; internal whitespace remains." },
          language: { type: "string", maxLength: 35, default: "und", description: "Simple BCP 47 tag, normalized lowercase; und means undeclared." },
          declared_by: {
            type: "object",
            additionalProperties: false,
            required: ["label", "claimed_role"],
            properties: {
              label: { type: "string", minLength: 1, maxLength: 160 },
              claimed_role: { type: "string", enum: ["viewer", "relation-curator", "card-rights-holder", "artwork-rights-holder", "source-institution", "other"], description: "Self-declared only; never authenticated or authority-verified by the witness." },
              canonical_url: { type: ["string", "null"], format: "uri", maxLength: 1000, pattern: "^https://", default: null },
            },
          },
          declared_at: { type: "string", format: "date-time", maxLength: 40, description: "Required RFC 3339 with explicit timezone; normalized to UTC ISO 8601 milliseconds before hashing. The normalized UTC year must remain within 0001-9999." },
          in_response_to: { type: ["string", "null"], pattern: "^[sS][hH][aA]256:[0-9a-fA-F]{64}$", default: null, description: "Optional prior statement; trimmed and normalized lowercase. A relation-level withdrawal may be null." },
          evidence_urls: { type: "array", maxItems: 12, default: [], items: { type: "string", format: "uri", maxLength: 1000, pattern: "^https://" } },
          authority_evidence_urls: { type: "array", maxItems: 12, default: [], items: { type: "string", format: "uri", maxLength: 1000, pattern: "^https://" }, description: "Pointers carried as unverified claims; the witness never fetches them." },
        },
      },
      Error: {
        type: "object",
        required: ["error"],
        properties: {
          error: {
            type: "object",
            required: ["code", "message"],
            properties: {
              code: { type: "string" },
              message: { type: "string" },
            },
          },
        },
      },
      AgentRefusal: {
        type: "object",
        additionalProperties: false,
        required: ["reason_code", "retryable", "terminal", "next_actions", "docs", "effect"],
        description: "Why the MCP gate, a tool behind it, or agent.act and its REST twin, refused a call, and what became of the change the call asked for. In JSON-RPC error.data, for a tools/call result with isError: true in result._meta[\"cambridgetcg.com/refusal\"], or as refusal in POST /api/v1/agents/act's body. A terminal refusal offers no next action; any other offers at least one, and each is optional.",
        properties: {
          reason_code: { type: "string", enum: ["missing_credentials", "malformed_credentials", "unknown_or_revoked_key", "key_expired", "agent_suspended", "agent_archived", "tool_not_permitted", "rate_limited", "auth_unavailable", "signed_acts_closed", "act_malformed", "act_stale", "act_limited", "act_unverified", "act_replayed", "signing_key_ended", "act_disclosure_stale", "act_params_invalid", "signing_key_in_use", "key_cap_reached", "invalid_input", "case_not_found", "candidate_not_found", "case_expired", "case_terminal", "wrong_turn", "agent_already_participated", "evidence_not_found", "not_ready_for_human", "daily_limit", "key_not_live", "match_not_found", "not_a_participant", "match_state_missing", "match_not_playing", "agent_not_active", "writes_paused", "source_unavailable", "storage_not_ready", "internal_error"] },
          retryable: { type: "boolean", description: "Whether the same call, sent again unchanged, may succeed once time passes, with nothing else changing first: true for a limit that resets, an outage, or a fault that changed nothing. false when the call, the agent, the store's data or the deployment must change first, or when the state should be read before sending again (an unknown effect whose next action reads it). One refusal is retryable with an unknown effect: agent.act's auth_unavailable after a failed transaction, because a signed act is applied at most once, so sending the same act again is safe." },
          terminal: { type: "boolean" },
          next_actions: {
            type: "array",
            items: {
              type: "object", additionalProperties: false, required: ["action", "optional"],
              properties: {
                action: { type: "string", enum: ["read_docs", "request_review", "retry", "sign_new_act", "fetch_preview", "call_tool"] },
                href: { type: "string", description: "A documentation URL, or a mailto: address for request_review." },
                tool: { type: "string", description: "call_tool: the tool to call, by its MCP name; most read the state the refused call was about." },
                arguments: { type: "object", additionalProperties: { type: "string" }, description: "call_tool: arguments known from the refused call, such as the case_id it sent or the store named." },
                text: { type: "string", description: "What following the action can and cannot be expected to do. request_review says no review procedure is written down yet." },
                after_seconds: { type: "integer", minimum: 0 },
                optional: { const: true },
              },
            },
          },
          docs: { type: "string", format: "uri" },
          effect: {
            type: "string",
            enum: ["not_attempted", "not_applied", "unknown"],
            description: "What became of the change the call asked for. not_attempted: refused before the tool's own work began (the gate's checks, a closed door), so nothing was tried. not_applied: the tool ran and made none of the change; a call that only reads asks for none, so its refusals are never unknown. unknown: the change may or may not have been made; read the state before sending the call again (agent.act's auth_unavailable after a failed transaction is the one unknown that is also retryable: the same signed act is applied at most once). On every refusal.",
          },
          side_effects: {
            type: "array",
            description: "What the refused call changed anyway, beside the operational metadata the gate lists (a rate-limit bucket, the deletion of any key's buckets older than seven days, the daily count). Absent when it changed nothing else. A Coverage Hunt turn on a case past its 72-hour limit marks the case resting and adds a chronicle row (case_marked_resting, chronicle_row_added); a validly signed act refused after the store recorded its jti is recorded as an event with its jti spent (act_recorded), and may have confirmed its pending signing key (signing_key_confirmed); act_replayed, whose jti was already used, records nothing.",
            items: {
              type: "object", additionalProperties: false, required: ["change", "text"],
              properties: {
                change: { type: "string", enum: ["case_marked_resting", "chronicle_row_added", "act_recorded", "signing_key_confirmed"] },
                text: { type: "string", description: "What changed, in plain words." },
              },
            },
          },
          exit_paths: {
            type: "array",
            description: "agent_suspended and agent_archived only: ending this key, which is not a recovery.",
            items: {
              type: "object", additionalProperties: false, required: ["tool", "note"],
              properties: { tool: { const: "agent.revoke_key" }, note: { type: "string" } },
            },
          },
          suspended_at: { type: ["string", "null"], format: "date-time", description: "agent_suspended only." },
          retry_after_seconds: { type: "integer", minimum: 0, description: "rate_limited, act_limited and daily_limit only; the Retry-After header carries the same value." },
          detail: { type: "string", description: "Signed acts: which rule the act or its params broke, as a fixed phrase." },
          server_time: { type: "string", format: "date-time", description: "act_stale: the clock the act was judged by." },
          ended_at: { type: "string", format: "date-time", description: "signing_key_ended: when the key ended." },
          revoked_by_event: { type: ["string", "null"], description: "signing_key_ended: the event that removed or retired the key; null when it expired or lapsed unconfirmed." },
          receipt: {
            type: "object", additionalProperties: false, required: ["event_id", "act_sha256"],
            description: "Signed acts the store recorded after a valid signature: the event and the act's SHA-256.",
            properties: { event_id: { type: "string" }, act_sha256: { type: "string", pattern: "^[0-9a-f]{64}$" } },
          },
        },
        oneOf: [
          { properties: { terminal: { const: true }, next_actions: { maxItems: 0 } } },
          { properties: { terminal: { const: false }, next_actions: { minItems: 1 } } },
        ],
      },
      AgentActRefused: {
        type: "object",
        required: ["error", "refusal"],
        description: "POST /api/v1/agents/act's refusal: a sentence and the typed refusal. A refusal recorded after a valid signature carries receipt and side_effects: act_recorded, and signing_key_confirmed when the act confirmed its pending signing key before it was refused.",
        properties: { error: { type: "string" }, refusal: { $ref: "#/components/schemas/AgentRefusal" } },
      },
      AgentActAnswer: {
        type: "object",
        required: ["act", "outcome", "server_time", "receipt", "verification"],
        description: "An applied signed act. signer.check adds agent, signing_keys (every key bound to the agent, ended ones included) and usage_keys (the unrevoked ones, each with minted_by); key.mint adds key (key_id, key_prefix, name, expires_at, minted_by_event; never a secret); key.revoke adds revoked (a usage key, already_revoked when it was) or retired (the signing key itself). signing_key_confirmed is true when this act confirmed a pending key.",
        properties: {
          act: { type: "string", enum: ["signer.check", "key.mint", "key.revoke"] },
          outcome: { const: "applied" },
          signing_key_confirmed: { const: true },
          server_time: { type: "string", format: "date-time" },
          receipt: { type: "object", required: ["event_id", "act_sha256"], properties: { event_id: { type: "string" }, act_sha256: { type: "string" } } },
          verification: { type: "object", description: "How the act was verified, and what that proves: control of this key over these bytes; not identity, consent, or authority to act for anyone else." },
        },
      },
      AgentActPreview: {
        type: "object",
        required: ["preview", "writes", "effect", "server_time", "params_template", "disclosure_version", "disclosure_text", "disclosure_sha256"],
        description: "What an act does, the same for everyone; needs no key and writes nothing. key.mint signs disclosure_sha256 as preview_sha256, which records what was shown; it is not consent.",
        properties: {
          preview: { type: "string", enum: ["signer.check", "key.mint", "key.revoke"] },
          writes: { const: "nothing" },
          effect: { type: "string" },
          reversible: { type: "string" },
          agent_status_needed: { type: "string" },
          retention: { type: "string" },
          server_time: { type: "string", format: "date-time" },
          envelope: { type: "object" },
          act: { type: "string" },
          params_template: { type: "object" },
          disclosure_version: { type: "string" },
          disclosure_text: { type: "string" },
          disclosure_sha256: { type: "string", pattern: "^[0-9a-f]{64}$" },
        },
      },
      McpJsonRpcResponse: {
        type: "object",
        required: ["jsonrpc"],
        description: "One JSON-RPC 2.0 response from POST /api/mcp: a result or an error, never both.",
        properties: {
          jsonrpc: { const: "2.0" },
          id: { type: ["string", "number", "null"] },
          result: {
            description: "The tool's result. Under tools/call it is {content: [{type: \"text\", text}], isError}; with isError true, _meta[\"cambridgetcg.com/refusal\"] holds an AgentRefusal when the gate or the tool refused the call.",
          },
          error: {
            type: "object",
            required: ["code", "message"],
            properties: {
              code: { type: "integer", description: "-32700 parse, -32600 invalid request, -32601 unknown method, -32602 invalid params, -32603 internal or unavailable, -32001 authentication or agent status, -32002 rate limited, -32003 tool error, -32022 unsupported protocol revision (standard MCP clients only)." },
              message: { type: "string" },
              data: { description: "An AgentRefusal for the gate's and tools' refusals and for -32603 internal error; agent.revoke_key's unknown-state answer for its 503; {supported, requested} for -32022; absent otherwise." },
            },
          },
        },
      },
      DataOperationRequest: {
        type: "object",
        additionalProperties: false,
        required: ["operation", "arguments"],
        description: "Request body for POST /api/v1/data/operations.",
        properties: {
          operation: {
            type: "string",
            enum: DATA_OPERATION_NAMES,
          },
          arguments: {
            type: "object",
            description: "Operation-specific arguments validated against the Draft 2020-12 inputSchema returned by GET /api/v1/data/operations.",
          },
        },
      },
      MemberKeyReasonCode: {
        type: "string",
        enum: [...MEMBER_KEY_REASON_CODES],
        description: "Why a member data key was refused. missing_credentials: none came. malformed_credentials: something else came, such as an agent key or part of a key. unknown_or_revoked_key: we don't know it, or it was ended. key_expired: its last day is over. The message beside it says what to do.",
      },
      DataOperationResult: {
        type: "object",
        additionalProperties: false,
        required: ["schemaVersion", "operation", "availability", "freshness", "complete", "data"],
        description: "What POST /api/v1/data/operations answers. Each operation's own outputSchema, in GET /api/v1/data/operations, says what its data holds.",
        properties: {
          schemaVersion: { const: DATA_OPERATION_VERSION },
          operation: { type: "string", enum: DATA_OPERATION_NAMES },
          availability: { type: "string", enum: ["available", "absent", "withheld", "unavailable"] },
          freshness: { type: "string", enum: ["fresh", "stale", "unknown"] },
          complete: { type: "boolean" },
          data: { type: "object" },
          notice: { type: "string", description: "Something to tell your person, such as the day this key ends. Absent when there is nothing to say." },
        },
      },
      DataOperationErrorResponse: {
        type: "object",
        additionalProperties: false,
        required: ["error"],
        description: "Error payload returned by POST /api/v1/data/operations.",
        properties: {
          error: {
            type: "object",
            additionalProperties: false,
            required: ["code", "message"],
            properties: {
              code: { type: "string" },
              message: { type: "string" },
              reason_code: { $ref: "#/components/schemas/MemberKeyReasonCode", description: "On a 401." },
              issues: {
                type: "array",
                items: { type: "string" },
              },
            },
          },
        },
      },
      Envelope: {
        type: "object",
        required: ["data", "_meta"],
        description: "Data-pantry envelope. Every public response that wears the pantry envelope returns this shape. See `apps/storefront/src/lib/data-pantry/envelope.ts` and `@cambridge-tcg/data-spec`.",
        properties: {
          data: { description: "Endpoint-specific payload." },
          _meta: { $ref: "#/components/schemas/ResponseMeta" },
        },
      },
      ResponseMeta: META_SCHEMA,
    },
  },
} as const;

export async function GET() {
  // Data-API operations join only once the data API is published (lib/data-api/openapi.ts).
  return NextResponse.json(withDataApiOperations(SPEC), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
    },
  });
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Max-Age": "86400",
    },
  });
}
