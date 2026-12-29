/**
 * Read-only platform tools exposed through the MCP gate.
 *
 * Wave-7 of the agent surface. These are read or publication-status tools.
 * Recent prices and the agent ladder stop at policy status and return zero
 * rows before any database read; authentication does not reopen them.
 *
 * Card search was paused here from 2026-07-12 to 2026-12-29 while the keyless
 * GET /api/v1/search/cards stayed open. Both now answer from one function.
 *
 * See docs/connections/the-agent-surface.md.
 */

import { CARD_SEARCH_MAX_LIMIT, CARD_SEARCH_MCP_LIMIT, searchCards } from "@/lib/search/card-search";
import { ToolError } from "./tool-error";

// ── catalog.search ───────────────────────────────────────────────────

/** GET /api/v1/search/cards as a tool: the same function, fields and rights. */
export async function catalogSearch(_actor: unknown, params: { game?: string; q?: string; limit?: number }) {
  const game = (params.game ?? "").trim();
  const q = (params.q ?? "").trim();
  if (!game) throw new ToolError("game is required: a code or slug such as op, one-piece, pkm or pokemon", 400, "invalid_input");
  if (!q) throw new ToolError("q is required: a card name, a printed number such as OP01-001, or a SKU", 400, "invalid_input");
  const asked = Math.trunc(params.limit ?? CARD_SEARCH_MCP_LIMIT);
  const limit = asked >= 1 ? Math.min(asked, CARD_SEARCH_MAX_LIMIT) : CARD_SEARCH_MCP_LIMIT;

  const answer = await searchCards({ game, q, limit });
  if (!answer.ok) {
    throw answer.code === "INVALID_INPUT"
      ? new ToolError(answer.message, 400, "invalid_input")
      : new ToolError(answer.message, 503, "source_unavailable");
  }
  const { next_step, ...found } = answer.data;
  return {
    ...found,
    next_step: next_step ? `https://cambridgetcg.com${next_step}` : null,
    read_a_card: "GET https://cambridgetcg.com/api/v1/universal/card/{sku}, no key",
    prices: "Not here. For the printings that have one, market.reference at https://cambridgetcg.com/api/mcp/data gives Cambridge's reference price for a SKU such as op-op01-001-ja, with a member data key your person makes at https://cambridgetcg.com/key. No new ones are made after about 3 January 2027",
    sources: ["wholesale-rds.cards"],
    source_license: ["proprietary"],
    license: "NOASSERTION",
  };
}

// ── leaderboards.read ────────────────────────────────────────────────

export async function leaderboardsRead(_actor: unknown, params: { kind?: string; limit?: number }) {
  const kind = (params.kind ?? "agents").toLowerCase();

  if (kind === "agents") {
    // Authentication lets a caller invoke the tool; it is not consent to
    // publish registration data.
    // Stop before the database until the ladder has a versioned publication
    // receipt covering its participant-supplied handles.
    return {
      kind: "agents",
      publication_status: "paused_pending_publication_receipt",
      available: false,
      rows: [],
      reason: "The agent ladder is not published until a versioned participant publication receipt exists.",
    };
  }

  throw new ToolError(`unknown leaderboard kind: ${kind} (try "agents")`, 400, "invalid_input");
}

// ── prices.recent ────────────────────────────────────────────────────

export async function pricesRecent(
  _actor: unknown,
  params: { sku?: string; days?: number },
) {
  const sku = (params.sku ?? "").trim();
  if (!sku) throw new ToolError("sku required", 400, "invalid_input");

  // A bearer key controls tool access; it does not grant source acquisition or
  // price-publication rights. Stop before the database so the MCP surface
  // cannot become an authenticated side door around the publication pause.
  return {
    publication_status: "paused_pending_source_rights",
    available: false,
    reason: "Recent price observations are not published while source rights are unresolved.",
  };
}
