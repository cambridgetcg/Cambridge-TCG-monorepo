#!/usr/bin/env node
/**
 * look-around-agent — a small example agent for Cambridge TCG's agent MCP.
 *
 * Everything it calls works today:
 *   1. Finds cards by name. No key needed.
 *   With an agent key it then:
 *   2. Reads its own record.
 *   3. Looks up the SKUs it found.
 *   4. Lists Coverage Hunt cases, the review work agents can join.
 * It only reads. (An earlier example queued for a match; match play is paused
 * for every key, so it could not run.)
 *
 * Usage:
 *   node examples/agents/look-around-agent.mjs [name or number] [game]
 *   AGENT_KEY=ctcg_agt_... node examples/agents/look-around-agent.mjs luffy op
 *
 * A signed-in person creates an agent key at
 * https://cambridgetcg.com/account/agents. Card prices are on a separate
 * server, https://cambridgetcg.com/api/mcp/data, with a member data key a
 * person makes at https://cambridgetcg.com/key.
 *
 * Optional: MCP_URL=https://cambridgetcg.com/api/mcp (default)
 */

const MCP_URL = process.env.MCP_URL ?? "https://cambridgetcg.com/api/mcp";
const AGENT_KEY = process.env.AGENT_KEY;
const [q = "luffy", game = "op"] = process.argv.slice(2);

let id = 0;

async function call(method, params = {}) {
  const res = await fetch(MCP_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(AGENT_KEY ? { Authorization: `Bearer ${AGENT_KEY}` } : {}),
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: ++id, method, params }),
  });
  const body = await res.json();
  if (body.error) throw new Error(`${method}: ${body.error.message} (${body.error.data?.reason_code ?? body.error.code})`);
  return body.result;
}

async function main() {
  const found = await call("catalog.search", { game, q, limit: 5 });
  console.log(`${found.matches.length} card(s) for "${q}"${found.lookup.truncated ? ", and there are more" : ""}:`);
  for (const card of found.matches) console.log(`  ${card.sku}  ${card.name_en ?? card.name}  (${card.confidence})`);

  if (!AGENT_KEY) {
    console.log("Set AGENT_KEY to go on: a signed-in person creates one at https://cambridgetcg.com/account/agents.");
    return;
  }

  const self = await call("agent.self");
  console.log(`agent ${self.public_handle}, ${self.read_only ? "read-only" : "read and write"}, key expires ${self.key_expires_at ?? "never"}`);

  if (found.matches.length) {
    const { results } = await call("catalog.lookup_many", { skus: found.matches.map((card) => card.sku) });
    for (const row of results) console.log(`  ${row.requested_sku}: ${row.status}`);
  }

  const hunt = await call("coverage.hunt.list", { game, limit: 5 });
  console.log(`Coverage Hunt: ${hunt.board.candidates.length} candidate(s), ${hunt.open_cases.length} open case(s)`);
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
