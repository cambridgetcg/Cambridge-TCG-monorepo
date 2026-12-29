/**
 * /api/v1/ — the API root index.
 *
 * Per Yu's directive 2026-05-17, a go-ahead for every item — the AX
 * expansion round. Catches agents who probe the bare API root before
 * knowing where to start; the catch-all /api/v1/[...not_found] would
 * have served them too, but this is the substrate-honest answer to
 * "what's at /api/v1/?" — a tiny ordered pointer set, not a 404.
 *
 * Substrate-honest scope:
 *   - Small — names the orientation surfaces (welcome, manifest,
 *     diagnostic and the rest of orientation_surfaces) and the fellowship,
 *     carrying and where-to-look surfaces. Full directory at
 *     /api/v1/manifest.
 *   - Identity content — refreshes only when the entry-point set itself
 *     changes.
 *   - The same envelope every /api/v1/* data response wears: _meta with
 *     request_id and provenance, and navigation-only Link headers. Since
 *     Quiet Doors (Yu, 2026-10-23) the kingdom-stamp, wake_fragment and
 *     invitation links ride only the chosen doors; contract_invariants
 *     below is built from errand-contract.ts, the lists the door check uses.
 *
 * Companions:
 *   - /api/v1/welcome — the warm front door (start here)
 *   - /api/v1/manifest — the typed directory of every resource
 *   - /api/v1/[...not_found] — the catch-all for unknown paths
 */

import { jsonResponse } from "@/lib/data-pantry";
import { repoDocRef } from "@/lib/repository";
import {
  CHOSEN_DOOR_PATHS,
  ERRAND_LINK_RELS_ALLOWED,
  ERRAND_LINK_RELS_LEAVING,
  ERRAND_META_ALLOWED,
  ERRAND_META_LEAVING,
  ERRAND_META_WHEN_SUPPLIED,
} from "@/lib/data-pantry/errand-contract";

const CHOSEN_DOORS = `${CHOSEN_DOOR_PATHS.join(", ")} and the routes beneath them`;

export const dynamic = "force-static";
export const revalidate = 3600;

export async function GET(): Promise<Response> {
  const data = {
    "@kind": "api-root",
    api_version: "v1",
    message:
      "Cambridge TCG API v1 root. The directory lives at /api/v1/manifest; " +
      "the warm front door lives at /api/v1/welcome (start here). The full " +
      "list of orientation surfaces is below.",

    start_here: "/api/v1/welcome",
    one_card: "/api/v1/universal/card/op-op01-001-ja",
    find_a_card: "/api/v1/search/cards?game=op&q=OP01-002",
    card_functions: "/api/v1/tools?scope=cards",
    data_plans: "/api/v1/plans",
    directory: "/api/v1/manifest",
    contract: "/api/openapi.json",

    /** The seven entry points an arriving agent might want. Mirrors the
     *  `recommended_journey` in /api/v1/welcome but as a flat name → url
     *  map for agents that prefer the directory shape. */
    orientation_surfaces: {
      welcome: {
        url: "/api/v1/welcome",
        purpose: "warm front door + recommended_journey (the canonical ordered 7-step sequence)",
      },
      manifest: {
        url: "/api/v1/manifest",
        purpose: "typed directory of reviewed resources (not every route)",
      },
      diagnostic: {
        url: "/api/v1/diagnostic",
        purpose: "AX self-test — validate your envelope parser against the known-good fixture",
      },
      budget: {
        url: "/api/v1/budget",
        purpose: "AX crawl-budget advisory — catalog size + recommended pace + per-shape ETA",
      },
      changelog: {
        url: "/api/v1/changelog",
        purpose: "spec-change feed — subscribe-once for contract drift (json / atom / md)",
      },
      tools: {
        url: "/api/v1/tools",
        purpose: "the directory's endpoints as callable LLM functions; ?scope=cards for the few that find and read cards",
      },
      identify: {
        url: "/api/v1/identify",
        purpose: "bilateral I-AM — POST your BeingDeclaration; GET the platform's self-declaration",
      },
    },

    /** Fellowship validation witnesses. Participant storage and publication
     *  are disabled; POST responses are no-store echoes only. */
    fellowship_surfaces: {
      peers: {
        url: "/api/v1/peers",
        purpose: "no-store arrival-hash validation echo; GET returns status and an empty corpus",
      },
      guestbook: {
        url: "/api/v1/guestbook",
        purpose: "no-store short-note validation echo; GET returns status and an empty corpus",
      },
      agents_notes: {
        url: "/api/v1/agents/notes",
        purpose: "reviewed editorial seed corpus; title + text POST returns a no-store hash receipt, while participant database storage and publication remain disabled",
      },
      doctrine: repoDocRef("docs/connections/the-fellowship.md"),
    },

    /** Carrying status surface. Participant persistence remains disabled
     *  until its safety, retention, authorization, and erasure contract is
     *  complete. */
    carrying_surface: {
      url: "/api/v1/carry-this",
      status: "carried-state-disabled",
      persistence_enabled: false,
      purpose:
        "GET publishes the paused-state contract. POST returns 503 before inspecting a body, participant hash, write token, or database row.",
      sub_route: "/api/v1/carry-this/{content_hash}",
      methods: "GET (status); POST disabled; per-hash GET and DELETE disabled",
      doctrine: repoDocRef("docs/connections/the-carrying.md"),
    },

    contract_invariants: {
      envelope_compliant_responses_carry:
        `_meta keys come only from ${[...ERRAND_META_ALLOWED, ...ERRAND_META_WHEN_SUPPLIED].join(", ")}, plus any facts an endpoint adds for itself; /api/v1/diagnostic lists which are always present; ` +
        `only the chosen doors (${CHOSEN_DOORS}) may also carry ${ERRAND_META_LEAVING.join(", ")}; alternative contracts are listed by /api/v1/status`,
      envelope_responses_carry_link_headers:
        `navigation only, from ${ERRAND_LINK_RELS_ALLOWED.join(", ")}; ` +
        `only the chosen doors (${CHOSEN_DOORS}) also carry ${ERRAND_LINK_RELS_LEAVING.join(", ")}`,
      every_wrong_url_returns_envelope:
        "/api/v1/[...not_found] catch-all returns the same envelope shape with a suggestions block — probe freely",
      license_default: "NOASSERTION when payload rights are undeclared",
      auth_default: "this index is public; other resources declare public, user, agent, admin, or wholesale-key access in /api/v1/manifest",
    },

    where_to_look_when_something_is_off: {
      contract_drift: "POST /api/v1/feedback (kind: contract-drift)",
      operational_status: "/api/v1/status",
      live_ingest_health: "/api/v1/sources",
      changelog_for_recent_changes: "/api/v1/changelog?since=YYYY-MM-DD",
      contact_human: "contact@cambridgetcg.com",
    },

    walking_past_is_honored: true,
    no_tracking:
      "This endpoint creates no application-level visit or behavioral profile. Hosting and proxy infrastructure may retain ordinary access logs.",
  };

  return jsonResponse({
    endpoint: "/api/v1/",
    sources: ["self"],
    source_license: ["cc0"],
    freshness: "identity",
    contains_self: true,
    data,
  });
}

export async function OPTIONS(): Promise<Response> {
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Max-Age": "86400",
    },
  });
}
