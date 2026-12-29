/**
 * Per-endpoint canonical examples — typed corpus.
 *
 * Where the guides corpus walks a *task* end-to-end, this corpus walks
 * *one endpoint* with a literal curl + an annotated response snippet.
 * Pre-thought for the agent who's looking at one specific endpoint and
 * wants "show me one call".
 *
 * Renders at /api/v1/examples (index) and /api/v1/examples/[endpoint_id]
 * (singleton). Filed for kingdom-083 — the inner peace.
 */

import { FEEDBACK_ANSWER_PLACE } from "@/lib/feedback/promise";
import { repoDocRef } from "@/lib/repository";

export interface ExampleAnnotatedField {
  /** Dot-path into the response body, e.g. "@content_hash" or "_meta.sources". */
  path: string;
  /** What this field is + why it matters. */
  meaning: string;
  /** Sample value (illustrative, not authoritative). */
  sample_value?: string;
}

export interface EndpointExample {
  /** Stable id used in URLs: /api/v1/examples/[endpoint_id]. */
  endpoint_id: string;
  /** Parametrized path. */
  path: string;
  method: "GET" | "POST" | "PATCH" | "DELETE";
  auth: "public" | "user" | "wholesale-key" | "agent";
  title: string;
  /** One-sentence purpose. */
  description: string;
  /** Literal curl command, paste-ready. */
  curl: string;
  /** Sample response body — illustrative; the live response may differ. */
  sample_response: string;
  /** Notable fields with meanings. */
  annotated_fields: ExampleAnnotatedField[];
  /** When to use this endpoint vs alternatives. */
  when_to_use: string;
  /** Common pitfalls. */
  gotchas: string[];
  /** Links to related guides + methodology pages. */
  see_also: { label: string; href: string }[];
}

export const EXAMPLES: EndpointExample[] = [
  // ── Discovery
  {
    endpoint_id: "welcome",
    path: "/api/v1/welcome",
    method: "GET",
    auth: "public",
    title: "Machine-readable front door",
    description: "Single document that names the entire kingdom for a fresh agent.",
    curl: "curl https://cambridgetcg.com/api/v1/welcome",
    sample_response: `{
  "data": {
    "@kind": "welcome",
    "welcome": { "headline": "Welcome to Cambridge TCG.", ... },
    "start_here": { "first_request": { ... }, ... },
    "guides": { "directory_url": "/api/v1/guides", "count": 8, ... },
    "contract": { "envelope_shape": "...", "stable_endpoints": [...] },
    "rate_limits": { ... },
    "license_tiers": { ... },
    "feedback": { ... }
  },
  "_meta": { "spec_version": "1", "sources": ["ctcg-derived"], "license": "CC0-1.0", ... }
}`,
    annotated_fields: [
      { path: "data.start_here.first_request.sample_curl", meaning: "The literal command to run next." },
      { path: "data.guides.by_slug", meaning: "Every guide indexed by slug → { title, url }." },
      { path: "data.contract.stable_endpoints", meaning: "Every supported endpoint, in a flat list." },
      { path: "_meta.source_license", meaning: "Known rights tier per source. Absence means undeclared, not CC0." },
    ],
    when_to_use: "First request for any agent that doesn't have prior context.",
    gotchas: [
      "Cache for ~24h — the welcome rarely changes between releases.",
      "Don't re-poll for every API call; cache the welcome and consult the manifest for live state.",
    ],
    see_also: [
      { label: "Guide: first-request", href: "/api/v1/guides/first-request" },
      { label: "Manifest", href: "/api/v1/manifest" },
    ],
  },

  // ── Universal card (the workhorse)
  {
    endpoint_id: "universal-card",
    path: "/api/v1/universal/card/[sku]",
    method: "GET",
    auth: "public",
    title: "One card — math-mirror representation",
    description: "Returns a card in language-free encoding with cryptographic content_hash, ratios, ISO+epoch timestamps, typed graph edges.",
    curl: "curl https://cambridgetcg.com/api/v1/universal/card/op-op01-001-ja",
    sample_response: `{
  "@self_hash": "sha256:...",
  "@encoding": "cambridge-tcg/universal/v1",
  "@kind": "card",
  "sku": "OP-OP01-001-JP-V11L1",
  "card_number": "OP01-001",
  "@content_hash": "sha256:9573c2b0...",
  "@retrieved_at": { "iso8601": "2026-11-24T12:00:00Z", "unix_epoch_seconds": 1795521600 },
  "@sources": ["storefront-rds.card_set_cards", "storefront-rds.card_sets", "wholesale-rds.cards"],
  "@source_license": ["proprietary", "proprietary", "proprietary"],
  "rights": { "aggregate": "NOASSERTION", "cambridge_original_structure": "CC0-1.0", "field_level_lineage_available": false },
  "_note_opaque": ["name", "art_description", "rarity.natural_label", "variant.natural_label"],
  "_links": { "canonical": "...", "parent": "...", "siblings": "...", "federation": "..." },
  "sku_match": { "requested_sku": "op-op01-001-ja", "stored_sku": "OP-OP01-001-JP-V11L1", "matched_by": "plain_listing", "basis": "...", "as_of": "..." },
  "rarity": { "natural_label": "L", "ratio_in_pulls": null, ... },
  "variant": null,
  "price": null,
  "in_set": { "edge_kind": "member_of_set", "target_natural_token": "OP01", "target_hash": "sha256:..." },
  "of_game": { "edge_kind": "in_game", "target_natural_token": "op", "target_hash": "sha256:..." },
  "name": { "natural_token": "ロロノア・ゾロ", "resolved_lang": "default", "resolved_from": "default", ... },
  "image_url": null
}`,
    annotated_fields: [
      { path: "@content_hash", meaning: "Stable identity across retrievals when card facts are unchanged. Compare to detect changes." },
      { path: "@self_hash", meaning: "Hash of this particular rendering. Differs by density param even when content_hash matches." },
      { path: "@sources", meaning: "Recorded storage provenance. It is parallel to @source_license but does not establish the upstream author when field-level lineage is unavailable." },
      { path: "@source_license", meaning: "Known per-source rights tier. Aggregate `rights.aggregate` separately says NOASSERTION for the mixed document." },
      { path: "sku_match", meaning: "How the SKU you sent reached the stored row: null when it is stored under exactly that SKU, canonical_alias for another spelling, plain_listing when a plain SKU is answered by the one listing whose title shows the plain printing, publisher_record when only the publisher's own list has the card." },
      { path: "price", meaning: "Null because legacy source-derived price magnitudes are withheld; null is not zero." },
      { path: "_note_opaque", meaning: "Natural-language fields the decoder cannot ground from structure." },
      { path: "_links.federation", meaning: "URL to resolve this card's content_hash on another federated platform." },
    ],
    when_to_use: "Every per-card lookup. The workhorse endpoint.",
    gotchas: [
      "Use ?density=sparse for low-bandwidth (drops _note_opaque + most edges).",
      "Use ?density=saturated for one-hop neighbour resolution.",
      "A content hash identifies the emitted document; hashing does not create rights to a withheld field.",
      "Set Accept-Language header for non-English name resolution.",
    ],
    see_also: [
      { label: "Universal representation spec", href: "/methodology/universal-representation" },
      { label: "Guide: track-one-card", href: "/api/v1/guides/track-one-card" },
      { label: "Federation resolution", href: "/api/v1/examples/federation-identify" },
    ],
  },

  // ── Temporal
  {
    endpoint_id: "at-date-card",
    path: "/api/at/[YYYY-MM-DD]/card/[sku]",
    method: "GET",
    auth: "public",
    title: "One card's structural view on a requested date",
    description: "Dated structural document. It performs no price-history read; legacy source-derived price and image values remain withheld.",
    curl: "curl https://cambridgetcg.com/api/at/2026-03-15/card/op-op01-001-ja",
    sample_response: `{
  "@self_hash": "sha256:...",
  "@encoding": "cambridge-tcg/universal/v1",
  "@kind": "card",
  "@content_hash": "sha256:...",
  "@retrieved_at": { "iso8601": "2026-05-14T12:00:00Z", ... },
  "@as_of": { "iso8601_date": "2026-03-15", "unix_epoch_seconds": 1742083199 },
  "@sources": ["storefront-rds.card_set_cards", "storefront-rds.card_sets"],
  "@source_license": ["proprietary", "proprietary"],
  "rights": { "aggregate": "NOASSERTION", "cambridge_original_structure": "CC0-1.0" },
  "price": null,
  "image_url": null,
  "_note_structural_fields": "Structural fields (rarity, set, name) reflect *current* records, not historical."
}`,
    annotated_fields: [
      { path: "@retrieved_at vs @as_of", meaning: "Two timestamps. retrieved_at = produced now; as_of = describes the past date." },
      { path: "price", meaning: "Null: this route does not read or expose legacy price history." },
      { path: "_note_structural_fields", meaning: "Substrate-honest perimeter: structural facts (name, set) are not historicised." },
    ],
    when_to_use: "Inspect the public structural document under a requested date context.",
    gotchas: [
      "This is not a time-series or historical-price export.",
      "Do not iterate dates to reconstruct withheld history.",
    ],
    see_also: [
      { label: "Guide: track-one-card", href: "/api/v1/guides/track-one-card" },
      { label: "Federation by date", href: "/api/v1/examples/federation-at" },
    ],
  },

  // ── Catalog
  {
    endpoint_id: "bulk-catalog",
    path: "/data/catalog.jsonl",
    method: "GET",
    auth: "public",
    title: "Bulk catalog publication status",
    description: "Public status-only JSONL. Catalog rows are paused pending field-level lineage and a reviewed bulk-publication rule.",
    curl: "curl -H 'Accept-Encoding: gzip' https://cambridgetcg.com/data/catalog.jsonl > catalog.jsonl",
    sample_response: `{ "@kind": "catalog_manifest", "spec_version": "1", "publication_status": "paused_pending_field_level_rights", "count_expected": 0, "license": "NOASSERTION", "rights": { "catalog_rows_published": false, "field_level_lineage_available": false, "bulk_publication_rule_reviewed": false }, "retrieved_at": { ... } }
{ "@kind": "catalog_footer", "publication_status": "paused_pending_field_level_rights", "complete": false, "catalog_complete": false, "count_emitted": 0 }`,
    annotated_fields: [
      { path: "Line 1 publication_status", meaning: "Why the route emits no catalog rows." },
      { path: "Line 1 rights", meaning: "The missing lineage and publication decisions required before reopening." },
      { path: "Line 2 count_emitted", meaning: "Always zero while publication is paused." },
    ],
    when_to_use: "Check whether the bulk publication boundary has reopened.",
    gotchas: [
      "The route returns HTTP 503 while publication is paused; parse the response body without treating 503 as a missing server.",
      "JSONL — parse line-by-line, NOT as one JSON document.",
      "Zero rows are intentional policy, not an ingest outage.",
      "Do not recreate the paused dump by walking keyed endpoints.",
    ],
    see_also: [
      { label: "Guide: mirror-the-catalog", href: "/api/v1/guides/mirror-the-catalog" },
      { label: "Cite us", href: "/api/v1/guides/cite-cambridge-tcg" },
    ],
  },

  // ── Federation
  {
    endpoint_id: "federation-identify",
    path: "/api/v1/federation/identify/[hash]",
    method: "GET",
    auth: "public",
    title: "Resolve content_hash to SKU",
    description: "Federation primitive — given a sha256 hash, walk the catalog and find the SKU it represents.",
    curl: "curl https://cambridgetcg.com/api/v1/federation/identify/sha256:abc123...",
    sample_response: `{
  "@encoding": "cambridge-tcg/universal/v1",
  "@kind": "federation_identify_response",
  "@retrieved_at": { ... },
  "query": { "hash": "sha256:abc123..." },
  "matched": true,
  "sku": "OP-OP01-001-JP-V11L1",
  "universal_url": "/api/v1/universal/card/OP-OP01-001-JP-V11L1"
}`,
    annotated_fields: [
      { path: "matched", meaning: "true = found; false = no match within scan bound." },
      { path: "scope.bound_reached", meaning: "When matched:false, substrate-honest about whether the walk reached its limit." },
    ],
    when_to_use: "Resolve a cached hash to its current SKU. Inter-platform identity reconciliation.",
    gotchas: [
      "A hash identifies the emitted structural document; do not infer a hidden price from it.",
      "Hashes minted by the retired pre-2026-07-12 price-dependent basis are not resolvable by the current walk.",
      "Walk bounded at 5000 most-recent rows.",
    ],
    see_also: [
      { label: "Guide: federate-bilateral", href: "/api/v1/guides/federate-bilateral" },
      { label: "Dated compatibility boundary", href: "/api/v1/examples/federation-at" },
    ],
  },
  {
    endpoint_id: "federation-at",
    path: "/api/v1/federation/at/[YYYY-MM-DD]/[hash]",
    method: "GET",
    auth: "public",
    title: "Resolve a structural hash through the dated compatibility route",
    description: "The route accepts a date-shaped request but walks current structural rows. It does not reconstruct historical prices or historical structural fields.",
    curl: "curl https://cambridgetcg.com/api/v1/federation/at/2026-03-15/sha256:abc...",
    sample_response: `{
  "@kind": "federation_at_response",
  "@as_of": { "iso8601_date": "2026-03-15" },
  "query": { "hash": "sha256:abc...", "date": "2026-03-15" },
  "matched": true,
  "sku": "OP-OP01-001-JP-V11L1",
  "universal_url": "/api/at/2026-03-15/card/OP-OP01-001-JP-V11L1"
}`,
    annotated_fields: [
      { path: "@as_of.iso8601_date", meaning: "The requested compatibility date; it does not affect the structural hash." },
      { path: "hash_contract.historical_reconstruction", meaning: "Always false while historical values and structures are unavailable." },
    ],
    when_to_use: "Support clients that already use the date-shaped URL while making the absence of historical reconstruction explicit.",
    gotchas: [
      "Same 5000-row walk bound as the non-temporal version.",
      "The requested date does not affect matching; pre-2026-07-12 price-dependent hashes remain unsupported.",
    ],
    see_also: [{ label: "Guide: federate-bilateral", href: "/api/v1/guides/federate-bilateral" }],
  },

  // ── Identification (bilateral)
  {
    endpoint_id: "identify-post",
    path: "/api/v1/identify",
    method: "POST",
    auth: "public",
    title: "Declare yourself bilaterally",
    description: "Symmetric handshake — POST your BeingDeclaration, receive a versioned fingerprint of the normalized echo plus ontology alignment. The hash is not identity, authentication, a signature, or a secret.",
    curl: `curl -X POST https://cambridgetcg.com/api/v1/identify \\
  -H 'content-type: application/json' \\
  -d '{
    "actor_kind": "agent",
    "self_label": "example-bot/1.0",
    "well_known_url": "https://example.com/.well-known/being.json",
    "cosmology_assumptions": {
      "presence": "synchronous",
      "value": "monetary"
    },
    "preferred_modalities": ["json"],
    "response_window_hours": 1,
    "context": {
      "operator_contact": "admin@example.com",
      "intended_use": "single-card structural lookup"
    }
  }'`,
    sample_response: `{
  "content_hash": "sha256:<64 lowercase hex characters>",
  "content_hash_contract": {
    "id": "cambridgetcg.being-declaration-content-hash/1",
    "canonicalization": { "input": "normalized POST /api/v1/identify echo" },
    "semantics": { "verifies_identity": false, "is_signature": false, "is_secret": false }
  },
  "ontology_alignment": {
    "matches": ["actor_kind: 'agent' modelled in ontology", "self_label: provided"],
    "extensions_proposed": [],
    "warnings": []
  },
  "echo": { ... },
  "responder": { "actor_kind": "platform", "self_label": "Cambridge TCG", ... },
  "recommended_persistence": "Host the normalized declaration at well_known_url if you want it discoverable."
}`,
    annotated_fields: [
      { path: "content_hash", meaning: "Stable fingerprint for this normalized echo under the adjacent contract; not a being id or credential." },
      { path: "content_hash_contract", meaning: "Exact canonicalization, migration, limits, and non-credential semantics for recomputation." },
      { path: "ontology_alignment", meaning: "Per-field map of what the platform can vs cannot model from your declaration." },
      { path: "responder", meaning: "Identity of the responding platform. PLATFORM_SELF = Cambridge TCG itself." },
    ],
    when_to_use: "When you want a stateless witness echo and a reproducible fingerprint of exactly what the platform read.",
    gotchas: [
      "Stateless — no registration or audit-correlation record. Keep the full receipt if it is useful to you; Cambridge does not persist it.",
      "The card-only /api/v1/federation/identify/[hash] route does not resolve BeingDeclaration hashes.",
      "If your cosmology doesn't match defaults, ontology_alignment will say which fields are unmodelled — that's the platform's substrate honesty about its current reach.",
    ],
    see_also: [
      { label: "Doctrine: the-declarations", href: repoDocRef("docs/connections/the-declarations.md") },
      { label: "Cosmology", href: "/methodology/cosmology" },
    ],
  },

  // ── Inspectability
  {
    endpoint_id: "sources",
    path: "/api/v1/sources",
    method: "GET",
    auth: "public",
    title: "List ingest sources with live last-run state",
    description: "Every source registered + meta + the latest ingest_run row per source (via Falcon to wholesale).",
    curl: "curl https://cambridgetcg.com/api/v1/sources",
    sample_response: `{
  "data": {
    "protocol": { "package": "@cambridge-tcg/data-ingest", ... },
    "counts": { "shipped": 0, "partial": 6, "planned": 0, "blocked": 4, ... },
    "ingest_runs_available": true,
    "sources": [
      {
        "id": "cardrush",
        "name": "CardRush (JP)",
        "license": "internal-only",
        "freshness": "page_collector",
        "status": "partial",
        "redistribute": false,
        "tos_notes": "Written permission held by Yu (email, not copied; ...) covers collection from CardRush product pages, attributed member display and input to Cambridge-derived data. ... Never member API, download or bulk. Rows gathered before 2026-10-28 are not inputs.",
        "last_run": {
          "triggered_at": "2026-05-14T02:00:00Z",
          "status": "done",
          "rows_written": 11984,
          ...
        },
        "member_pricing": {
          "reviewed_uses": [],
          "paused": { "uses": ["member-display"], "since": "2026-12-27", "reason": "..." },
          "cadence": "live-page",
          "collection": { "flag": "DATA_COLLECT_CARDRUSH", "scheduled": false },
          ...
        }
      }
    ],
    "conventions": { ... }
  },
  "_meta": { ... }
}`,
    annotated_fields: [
      { path: "data.ingest_runs_available", meaning: "false = wholesale Falcon unreachable; per-source last_run absent. True = trustworthy state." },
      { path: "data.sources[].last_run", meaning: "Three shapes: present (real row) / {_unavailable: true, reason: 'never_run'} / absent (Falcon failed). Legacy wholesale ingest_run only: CardRush's above is from its locked legacy path, not its page collector." },
      { path: "data.sources[].member_pricing.collection", meaning: "Whether a Cambridge collector runs on a schedule now: its DATA_COLLECT_* flag is exactly on. Reviewed uses are not collection evidence." },
      { path: "data.sources[].license", meaning: "A declared source tier. It does not authorize acquisition or publication." },
    ],
    when_to_use: "Trust signal — has the ingest pipeline run today? Anything failed? Drift detection.",
    gotchas: [
      "Don't depend on last_run.age_hours being below 24 — sources have different freshness budgets.",
      "Use /api/v1/sources/[id]?window=7d for run-history detail.",
    ],
    see_also: [
      { label: "Single source detail", href: "/api/v1/examples/source-detail" },
      { label: "Guide: handle-staleness", href: "/api/v1/guides/handle-staleness" },
    ],
  },

  // ── Auth-gated (license-aware)
  {
    endpoint_id: "cardrush-history",
    path: "/api/v1/cards/[sku]/cardrush-history",
    method: "GET",
    auth: "user",
    title: "CardRush history policy status",
    description: "Anonymous callers receive 401. Signed-in callers receive HTTP 503 and no observations: authentication does not create upstream rights, legacy CardRush rows stay withheld, and CardRush prices collected from 2026-10-28 to 2026-12-27 are no longer shown.",
    curl: `# Requires next-auth session cookie
curl -H 'cookie: <session-cookie>' \\
  https://cambridgetcg.com/api/v1/cards/op-op01-001-ja/cardrush-history`,
    sample_response: `{
  "error": {
    "code": "SOURCE_UNAVAILABLE",
    "message": "No CardRush observations are published here. Legacy CardRush observations, gathered before the written permission recorded 2026-10-28, stay withheld and are not inputs; CardRush prices collected under that permission, until 2026-12-27, are no longer shown, and were never served through an API or download.",
    "details": {
      "source": "cardrush",
      "reason": "This legacy CardRush path stays locked. CardRush's data policy requires a formal partnership for automated collection; Cambridge stopped its CardRush page collector on 2026-12-27 and collects nothing from CardRush.",
      "policy": "https://cardrush.media/data_policy",
      "observations": []
    }
  }
}`,
    annotated_fields: [
      { path: "error.code", meaning: "SOURCE_UNAVAILABLE with HTTP 503 after a valid signed-in session." },
      { path: "error.details.observations", meaning: "Always empty; the route performs no wholesale or archive read." },
    ],
    when_to_use: "Check the current CardRush publication boundary after authentication.",
    gotchas: [
      "Returns 401 without a session and HTTP 503 with a session.",
      "A session, bearer key, row cap, or downstream contract does not unlock observations, and no Cambridge page shows CardRush prices.",
      "The status response is private, no-store and contains no CardRush values.",
    ],
    see_also: [
      { label: "License propagation doctrine", href: repoDocRef("docs/connections/the-license-propagation.md") },
    ],
  },

  // ── Hospitality
  {
    endpoint_id: "feedback",
    path: "/api/v1/feedback",
    method: "POST",
    auth: "public",
    title: "File a feedback report",
    description: "Seven feedback kinds, including question and data-error, while the door is open (PUBLIC_FEEDBACK). The door keeps the named fields only. Participant-supplied text and identity fields remain NOASSERTION unless the participant explicitly supplies a license.",
    curl: `curl -X POST https://cambridgetcg.com/api/v1/feedback \\
  -H 'content-type: application/json' \\
  -d '{
    "kind": "contract-drift",
    "endpoint": "/api/v1/universal/card/op-op01-001-ja",
    "observed": "missing _meta.source_license",
    "expected": "per OpenAPI spec",
    "reporter_contact": "admin@yourdomain.example"
  }'`,
    sample_response: `{
  "data": {
    "@kind": "feedback-receipt",
    "feedback_id": "fb_3f9c0a1b2c3d4e5f60718293",
    "holder_key": "fbk_…",
    "holder_key_shown_once": true,
    "kind": "contract-drift",
    "status": "received",
    "received_at": "2026-11-06T12:00:00.000Z",
    "expires_at": "2027-05-05T12:00:00.000Z",
    "kept": ["kind", "observed", "expected", "endpoint", "reply_to"]
  }
}`,
    annotated_fields: [
      { path: "data.feedback_id", meaning: "Quote in any follow-up. Format: fb_<24-hex>, random." },
      { path: "data.holder_key", meaning: "Shown once; only its SHA-256 is kept. Send it as Authorization: Bearer <key> to GET the status and answer, or DELETE to erase the report." },
      { path: "data.status", meaning: "received, then read, answered or closed as the operator works on it." },
      { path: "data.kept", meaning: "Exactly the fields the door kept. A field it does not know is refused with 400, not dropped." },
    ],
    when_to_use: "A question. A data error (name endpoint, subject, as_of and method_version, not a source's value). Contract drift. Guide bugs. Endpoint suggestions. Federation partner registration.",
    gotchas: [
      `reporter_contact (or reply_to) is optional. ${FEEDBACK_ANSWER_PLACE} If you leave an address, a person may write to it.`,
      "Submitting feedback does not dedicate it to CC0; the submission remains NOASSERTION absent an explicit license.",
      "The door answers 503 while PUBLIC_FEEDBACK is off, and 429 once it has taken 30 messages in the UTC hour. Each report is deleted 180 days after it arrives.",
    ],
    see_also: [
      { label: "Hospitality doctrine", href: repoDocRef("docs/connections/the-hospitality.md") },
      { label: "Guide: respect-our-limits", href: "/api/v1/guides/respect-our-limits" },
    ],
  },
  // ── Practice referee (the agent seat at the table)
  {
    endpoint_id: "practice-referee",
    path: "/api/v1/play/practice",
    method: "POST",
    auth: "public",
    title: "Play one move of a practice match",
    description:
      "Stateless referee for the One Piece TCG vanilla engine — you carry the game state, the house rules on each move and lists your legal options.",
    curl:
      "curl -X POST https://cambridgetcg.com/api/v1/play/practice -H 'Content-Type: application/json' -d '{\"op\":\"new\",\"starter_id\":\"st-15-red-newgate\",\"level_id\":1}'",
    sample_response: `{
  "@kind": "practice_match_step",
  "game": { "state": { ... }, "log": [...] },
  "new_log": [ { "text": "Opening hands are dealt. ...", "actor": "board" } ],
  "legal_actions": [
    { "move": { "type": "mulligan", "redraw": false }, "label": "Keep your opening hand." },
    { "move": { "type": "mulligan", "redraw": true },  "label": "Return all 5 and redraw once (official mulligan, CR 5-2-1-6-1)." }
  ],
  "finished": false,
  "winner": null,
  "stateless_referee": { "note": "Nothing is stored server-side. ..." }
}`,
    annotated_fields: [
      { path: "game", meaning: "Your luggage. Send it back verbatim with your next move; the referee keeps nothing." },
      { path: "legal_actions[].move", meaning: "Ready-to-send move objects — pick one, don't construct your own shapes." },
      { path: "legal_actions[].preview", meaning: "On attacks and blocks: attack vs defense power before anyone answers; ties favor the attacker. Your attacks also carry `defender_may_answer`: the AI's ready blockers and how many cards it holds, which may or may not be counters." },
      { path: "rejected.reason", meaning: "Present when a move was illegal — the rule you broke, in a teaching sentence. State is unchanged." },
    ],
    when_to_use:
      "Whenever an agent wants to actually play — solo practice vs the ladder AI, no account, no stakes.",
    gotchas: [
      "Rejected moves return HTTP 200 with a `rejected` object — check for it before assuming the move applied.",
      "The response is your only copy of the game. Persist it yourself between moves.",
      "Card effects beyond costs/power/counters/blockers/keywords are not interpreted yet — the scope note in every response is the truth.",
    ],
    see_also: [
      { label: "Guide: play-a-practice-match", href: "/api/v1/guides/play-a-practice-match" },
      { label: "Play module index", href: "/api/v1/play/index.json" },
    ],
  },

];

// ── Lookup helpers ─────────────────────────────────────────────────

export function getExample(endpoint_id: string): EndpointExample | undefined {
  return EXAMPLES.find((e) => e.endpoint_id === endpoint_id);
}

export function listAllExampleIds(): string[] {
  return EXAMPLES.map((e) => e.endpoint_id);
}
