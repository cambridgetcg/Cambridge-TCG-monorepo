/**
 * The words of /auth.md, for the agent that reads them. Addresses, limits, key
 * lives, tool names and the account switch come from the code that acts on
 * them, and guide.test.ts makes every call that stands in here.
 */
import { formatCurlHttpSnippet } from "@/components/agents/snippet-builders";
import { DATA_MCP_PATH } from "@/lib/agents/data-mcp-contract";
import { MEMBER_KEY_EXPIRES_HEADER, type MemberKeyReasonCode } from "@/lib/data-api/key-refusal";
import { DATA_API_PLAN_IDS, DATA_API_PLANS } from "@/lib/data-api/plans";
import { dataApiReadsPublished, MEMBER_KEY_PAGE, NO_SELF_REGISTRATION } from "@/lib/data-api/posture";
import { DATA_OPERATION_PATH, listDataOperations, type DataOperationDefinition } from "@/lib/datafeed/data-operation-contracts";
import { MEMBER_KEY_LIFETIMES, memberKeyLifetimeLabel } from "@/lib/datafeed/member-key-life";
import { isAccountAdmissionOpen } from "@/lib/release/production-gates";

const SITE = "https://cambridgetcg.com";
const MCP = `${SITE}${DATA_MCP_PATH}`;
const OPERATIONS = `${SITE}${DATA_OPERATION_PATH}`;
/** The address /contact gives. */
const CONTACT = "contact@cambridgetcg.com";

const code = (text: string) => `\`${text}\``;
const sh = (...lines: string[]) => ["```sh", ...lines, "```"].join("\n");
const and = new Intl.ListFormat("en-GB", { type: "conjunction" });
const or = new Intl.ListFormat("en-GB", { type: "disjunction" });
const count = (value: number) => value.toLocaleString("en-GB");

/** What each refusal means for the agent. A new code doesn't compile without a line here. */
const REASONS: Record<MemberKeyReasonCode, string> = {
  missing_credentials: "no key came with the call. Give your person the link above.",
  malformed_credentials: "what came isn't a whole key: one is `ctcg_member_` and 43 more characters. Check that all of it was copied, without quotes. An agent key (`ctcg_agt_`) is for the Coverage Hunt game and doesn't work here.",
  unknown_or_revoked_key: "we don't know this key, or it was ended; the message says which. Stop using it and tell your person.",
  key_expired: "the key's last day is over. If you should go on, ask your person for a new one.",
};

const planTable = () => [
  "| Plan | Requests a minute, each key | Requests a month, all keys | Keys at a time | Days of history |",
  "| --- | --- | --- | --- | --- |",
  ...DATA_API_PLAN_IDS.map((id) => DATA_API_PLANS[id]).map((plan) =>
    `| ${plan.name} | ${count(plan.requestsPerMinutePerKey)} | ${count(plan.requestsPerMonthPerAccount)} | ${plan.maxActiveKeys} | ${plan.historyDays ?? "all"} |`),
].join("\n");

export function buildAuthGuide(env: NodeJS.ProcessEnv = process.env): string {
  const derived = dataApiReadsPublished(env);
  const operations = listDataOperations({ includeDerived: derived });
  const thatTake = (authority: DataOperationDefinition["authority"]) => operations.filter((operation) => operation.authority === authority);
  const open = ["catalog.search", ...thatTake("public").map((operation) => operation.name)];
  const keyed = [...thatTake("member-data-api"), ...thatTake("member-price-read")];
  const first = keyed.find((operation) => operation.name === "account.usage") ?? keyed[0];

  return `# How an agent gets access to Cambridge TCG

This is a guide, not a registration protocol. ${NO_SELF_REGISTRATION}

## Open, without a key

Find a card by name, printed number or SKU, in one game:

${sh(`curl '${SITE}/api/v1/search/cards?game=op&q=OP01-001'`)}

Read one card by its SKU:

${sh(`curl '${SITE}/api/v1/universal/card/op-op01-001-ja'`)}

As MCP tools (Streamable HTTP), at ${MCP}: ${and.format(open.map(code))} need no key.

Play a practice game of the One Piece card game. Nothing is stored: you send the game back with each move.

${sh(
  `curl ${SITE}/api/v1/play/practice \\`,
  "  -H 'Content-Type: application/json' \\",
  `  -d '{"op":"new","starter_id":"st-01-red-luffy","level_id":1}'`,
)}

${SITE}/llms.txt and ${SITE}/api/openapi.json list the rest.

## With a key from your person

1. Give your person this link, with your name in it (a space is \`%20\`): ${MEMBER_KEY_PAGE}?for=YOUR-NAME
2. They sign in, pick how long the key lasts (${or.format(MEMBER_KEY_LIFETIMES.map(memberKeyLifetimeLabel))}) and press "Make the key". That step is theirs, not yours.${isAccountAdmissionOpen(env) ? "" : " New accounts are closed for now, so it only works for someone who already has an account."}
3. They put the key in your settings or secret store; the page shows them where. It never goes in the chat, a web address or a repository.
4. You send it with each call, to cambridgetcg.com and nowhere else, in this header: \`Authorization: Bearer ctcg_member_...\`

Over MCP, set that header for ${MCP}. Over HTTP:

${sh(formatCurlHttpSnippet(first, first.example))}

The key opens the same tools at both addresses:

${keyed.map((operation) => `- ${code(operation.name)}: ${operation.title}`).join("\n")}

GET ${OPERATIONS}, without a key, says what each one takes and gives, and what is paused or gets no new data.
${derived ? `
The market reads are plain GET addresses too, with the same header:

${sh(
  `curl '${SITE}/api/v1/market/indices?game=one-piece' \\`,
  `  -H "Authorization: Bearer \${CTCG_MEMBER_TOKEN:?Set CTCG_MEMBER_TOKEN}"`,
)}

How much you can read depends on your person's plan:

${planTable()}

On every plan, \`observations.read\` and \`observations.explain\` stop at 30 requests a minute for each key. They don't count toward the month.

Prices, and what each plan may be used for: ${SITE}/membership. The terms: ${SITE}/terms/data-api.
` : ""}
## When you are refused

A call without a working key gets HTTP 401 with a \`reason_code\` in its JSON. Over MCP it is a tool error (\`isError: true\`) with the \`reason_code\` in \`structuredContent.error\`. The message says what to tell your person. Sending the same key again won't help.

${Object.entries(REASONS).map(([reason, meaning]) => `- ${code(reason)}: ${meaning}`).join("\n")}

Two refusals come with a key that works. Standard MCP clients get them as tool errors too.

- 403 \`INSUFFICIENT_TIER\`: your person's plan doesn't include this data, or not that far back. A new key won't change that.
- 429 \`RATE_LIMITED\`: too many calls this minute, or this month. Wait the number of seconds in the \`Retry-After\` header; over MCP it is also \`retryAfter\` in the error.

A range of dates that starts too early isn't refused. It is cut to what the plan covers, and \`history\` in the answer says \`clipped: true\`. If no rows come back then, that doesn't mean there is no data.

## How a key ends

- Your person can end it at any time, at ${SITE}/account/data. "Sign out everywhere" on that page doesn't end keys: it signs your person out of every browser, and cancels a sign-in link that still waits in their mailbox.
- You can end it: ${code("key.end")}, at either address, with \`confirm: true\` ends the key that sent it, at once, and no other. It can't be undone. Without \`confirm: true\` nothing changes and you hear what would happen. Do it when your person asks, or when someone else may have the key.
- We can end it too, for example if it got out. The refusal then says that we did.
- It works to the end of its last day (UTC), then ends by itself. As that day comes near, the tools' answers carry a \`notice\`: pass it on to your person. Plain GET reads send the exact time in the \`${MEMBER_KEY_EXPIRES_HEADER}\` header; for an older key it can be earlier that day.

## Lost or leaked

End the key first: your person at ${SITE}/account/data, or you with ${code("key.end")} if you still have it. Then write to ${CONTACT} and say which key it was, by its name or its first characters. Never send the key itself. A key is shown only once, so a lost one is replaced, not found.
`;
}
