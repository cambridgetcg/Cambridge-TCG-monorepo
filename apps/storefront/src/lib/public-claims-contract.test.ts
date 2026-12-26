import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { GET as getMcpConfig } from "@/app/.well-known/mcp-config.json/route";
import { GET as getMcpDiscovery } from "@/app/.well-known/mcp.json/route";
import { GET as getToolCatalog } from "@/app/api/v1/tools/route";
import { GET as getCambridgeTcgDiscovery } from "@/app/.well-known/cambridge-tcg.json/route";
import { GET as getOpenApi } from "@/app/api/openapi.json/route";
import { GET as getMcpCatalog } from "@/app/api/mcp/catalog/route";
import * as keyExitInventory from "@/lib/agents/key-exit-inventory";
import { SIGNED_ACT_DISCLOSURES } from "@/lib/agents/signed-act-disclosures";
import { AGENT_SIGNED_ACTS } from "@/lib/agents/tool-access";
import { AGENT_TOOLS } from "@/lib/agent-tools-catalog";
import { describeAgentToolGrant } from "@/lib/agents/tool-access";
import { CHANGELOG_ENTRIES } from "@/lib/changelog";
import { getGuide } from "@/lib/guides";
import { PRICE_GUIDE_GAMES } from "@/lib/prices/games-config";

function source(path: string): string {
  return readFileSync(resolve(process.cwd(), path), "utf8");
}

/** A file's words as one line: comment leaders, JSX tags and entities and
 *  line breaks removed, so a pinned sentence may wrap anywhere. */
function prose(path: string): string {
  return source(path)
    .replace(/\n\s*(?:\*(?!\*)|\/\/|--)?[ \t]*/g, " ")
    .replace(/\{"\s*"\}/g, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ");
}

/** The text between two markers, which must both be present. */
function between(text: string, start: string, end: string): string {
  const from = text.indexOf(start);
  const to = text.indexOf(end, from + start.length);
  expect(from, start).toBeGreaterThanOrEqual(0);
  expect(to, end).toBeGreaterThan(from);
  return text.slice(from, to);
}

/** A text's sentences: split at sentence ends, markdown table cells, list
 *  items and headings, so each claim is judged on its own. */
function sentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+(?=[^a-z])|\s\|(?:\s*-+\s*\|)*\s|\s(?=- )|\s(?=#+ )/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
}

// These triggers are a net with holes, not a parser: they catch the shapes
// of claim seen so far (each proved below) and the sentences around them,
// and a claim worded around every one of them gets through. They exist to
// make an added claim ask for review, not to prove the texts true.

/** Who decided: Yu, by name, or "the owner". */
const NAMES_YU = /\bYu\b|\bthe owner\b/i;

const SIGNED_ACTS_SECTION = (page: string) => between(page, "Signed acts (agent-held keys)", "What an agent cannot do");

const KEY_EXPIRY_ENTRY = CHANGELOG_ENTRIES.find((entry) => entry.id === "agent-key-expiry-per-key")!;
const HELD_KEYS_ENTRY = CHANGELOG_ENTRIES.find((entry) => entry.id === "agent-held-signing-keys-closed")!;

describe("public claims match publication boundaries", () => {
  it("describes the MCP endpoint as the JSON form of Streamable HTTP, without OAuth, as far as it was checked", async () => {
    const config = await getMcpConfig();
    const configBody = await config.json();
    const remote = configBody.remote_json_rpc_endpoint["cambridge-tcg"];

    // Checked on 2026-11-11 against two SDKs with the route run locally
    // (scripts/mcp-sdk-harness); said so wherever it is claimed.
    expect(remote.transport).toBe("streamable-http");
    expect(remote.mcp_streamable_http).toBe(true);
    expect(remote.mcp_http_sse).toBe(false);
    expect(remote.streamable_http).toMatchObject({
      revisions: ["2025-11-25", "2025-06-18"],
      event_stream: false,
      sessions: false,
      oauth: false,
      checked: { on: "2026-11-11" },
    });
    expect(remote.streamable_http.checked.how).toContain("not against cambridgetcg.com");
    expect(remote.standard_mcp_client_compatible_without_bridge).toBe(true);
    // The flag never stands alone: it names what it rests on.
    expect(remote.standard_mcp_client_compatibility_basis).toContain("Only the clients in streamable_http.checked were run");
    expect(remote.standard_mcp_client_compatibility_basis).toContain("No editor, desktop app, MCP Inspector or hosted chat app was run");
    expect(configBody.mcp_server_entry).toBeUndefined();
    expect(configBody.stdio_bridge).toMatchObject({
      status: "vendored-in-repository",
      npm_published: false,
    });
    expect(configBody.stdio_bridge.note).toContain("does not work");

    const discovery = await getMcpDiscovery();
    const discoveryBody = await discovery.json();
    expect(discoveryBody.server.transport).toBe("streamable-http");
    expect(discoveryBody.server.mcp_streamable_http).toBe(true);
    expect(discoveryBody.server.stdio_bridge.npm_published).toBe(false);

    for (const path of [
      "../../packages/mcp-server/README.md",
      "../../docs/connections/the-mcp-surface.md",
      "src/lib/agents/mcp-transport.ts",
      "src/lib/guides.ts",
    ]) {
      const text = prose(path);
      expect(text, path).toContain("JSON-response form of MCP Streamable HTTP");
      expect(text, path).toMatch(/no OAuth/);
      expect(text, path).toMatch(/stdio bridge/);
      // No present-tense claim that the door is not Streamable HTTP, or
      // that every MCP client needs the bridge (stdio-only clients do).
      expect(text, path).not.toMatch(/(?:is|it) not (?:an )?(?:MCP )?Streamable HTTP|(?:native|standard) MCP clients need\b/i);
    }
  });

  it("scopes read-only to domain state and names operational metadata writes", async () => {
    const response = await getMcpConfig();
    const body = await response.json();

    expect(body.read_only_scope.domain_state).toBe(true);
    expect(body.read_only_scope.operational_metadata_writes.join(" "))
      .toContain("rate-limit");
    expect(body.read_only_scope.operational_metadata_writes.join(" "))
      .toContain("last-used");
  });

  it("lists review submissions and the key's own exit beside read-only, not as domain writes", async () => {
    const response = await getToolCatalog(new NextRequest("https://cambridgetcg.com/api/v1/tools"));
    const bearer = (await response.json()).data.bearer_gated_set;

    expect(bearer.domain_writes).toBe("paused for every key");
    expect(bearer.review_submissions).toEqual({
      operator_managed: describeAgentToolGrant("operator").review_submissions,
      self_serve: [],
    });
    expect(bearer.self_lifecycle).toEqual(["agent.revoke_key"]);
    expect(bearer.read_only_scope).toContain("Domain state only");
    expect(bearer.read_only_scope).toContain("agent.revoke_key");
  });

  it("names every tool a key can call wherever a tool list is given, and drops the retired revocation claims", () => {
    const grant = describeAgentToolGrant("operator");
    const tools = [...grant.reads, ...grant.review_submissions, ...grant.self_lifecycle];
    const accountPage = source("src/app/account/agents/page.tsx");
    const bridgeReadme = source("../../packages/mcp-server/README.md");
    for (const tool of tools) {
      expect(accountPage, tool).toContain(`<code>${tool}</code>`);
      expect(bridgeReadme, tool).toContain(`| \`${tool}\` |`);
    }
    expect(accountPage).toContain("Read-only means domain state.");

    const agentKeyText = [
      "src/lib/guides.ts",
      "src/lib/play/tutorial-sections.ts",
      "src/app/methodology/agents/page.tsx",
      "src/app/methodology/agents/summary.md",
      "src/app/account/agents/page.tsx",
      "../../packages/mcp-server/README.md",
    ].map(source).join("\n");
    expect(agentKeyText).toContain("agent.revoke_key");
    expect(agentKeyText).not.toContain("cannot self-revoke");
    expect(agentKeyText).not.toMatch(/do not yet have a holder-authenticated revocation path/);
    expect(agentKeyText).not.toMatch(/self-serve revocation path does not yet exist/);
    expect(agentKeyText).not.toContain("portfolio operations");
    expect(agentKeyText).not.toMatch(/path to <code>standard<\/code> and <code>partner<\/code>/);
  });

  it("describes an agent key's expiry as chosen at mint, and drops the claims that keys never expire", () => {
    const agentKeyText = [
      "src/lib/guides.ts",
      "src/app/methodology/agents/page.tsx",
      "src/app/methodology/agents/summary.md",
      "src/app/account/agents/page.tsx",
      "src/app/api/openapi.json/route.ts",
    ].map(source).join("\n");
    expect(agentKeyText).not.toContain("Bearer tokens do not have an automatic expiry");
    expect(agentKeyText).not.toContain("Current agent keys remain valid until revoked");
    expect(agentKeyText).not.toContain("only its SHA-256 hash is stored, and it has no expiry");
    expect(agentKeyText).toContain("key_expires_at");
    expect(agentKeyText).toContain("X-Agent-Key-Expires");
    expect(agentKeyText).toContain("key_expired");

    // The guide's gotcha: a key may have no expiry, and the header is on successful
    // authenticated tool results only, never on agent.revoke_key's answers.
    const gotcha = getGuide("wire-into-claude-code")!.gotchas.find((entry) => entry.title.startsWith("An agent key expires"))!;
    expect(gotcha.title).toBe("An agent key expires when its minter chose, or never");
    expect(gotcha.description).toContain(
      "the X-Agent-Key-Expires header on each successful authenticated tool result (not agent.revoke_key's answers) say when",
    );

    const realms = source("../../docs/connections/the-four-auth-realms.md");
    expect(realms).not.toContain("Agent keys never expire");
    expect(realms).not.toMatch(/\| No expiry\. At most 10/);
    expect(realms).toContain("Expiry chosen per key at mint");
    const plans = source("../../docs/plans/agent-auth/README.md");
    expect(plans).not.toContain("- **Key expiry.** Agent keys never expire");

    // Nothing is sent before a key expires, and the texts say so rather than promise a reminder.
    const sentNothing = [
      "src/app/methodology/agents/page.tsx",
      "src/app/account/agents/page.tsx",
      "src/lib/changelog.ts",
    ].map(source);
    for (const text of sentNothing) expect(text).toMatch(/Nothing is\s+sent/);
    expect(agentKeyText).not.toMatch(/email[^.]{0,80}before (?:a|the|your) key expires/i);
  });

  it("never says a reminder or email goes out before an agent key expires", () => {
    // Every clause that speaks of email, reminders, notices or sending must deny it.
    const texts: Record<string, string> = {
      "changelog summary": KEY_EXPIRY_ENTRY.summary,
      "changelog detail": KEY_EXPIRY_ENTRY.detail ?? "",
      "guide gotcha": getGuide("wire-into-claude-code")!.gotchas.find((entry) => entry.title.startsWith("An agent key expires"))!.description,
      "methodology #key-expiry": between(prose("src/app/methodology/agents/page.tsx"), "Each key's expiry is chosen when it is minted, by whoever mints it.", "Ending a key Any key's holder"),
      "account page note": between(prose("src/app/account/agents/page.tsx"), "Each key stops working", "Key expiry ."),
      "methodology summary": prose("src/app/methodology/agents/summary.md"),
      "realms note": between(prose("../../docs/connections/the-four-auth-realms.md"), "An agent key also stops", "A member key ends"),
      "key-expiry.md status": between(prose("../../docs/plans/agent-auth/key-expiry.md"), "**Status.**", "## How this page reads"),
      "plans README bullet": between(prose("../../docs/plans/agent-auth/README.md"), "**Key expiry.**", "**`consent.exact-authority`.**"),
    };
    const speaks = /\b(?:e-?mail(?:s|ed|ing)?|remind(?:s|ed|er|ers)?|notif(?:y|ies|ied|ication|ications)|send|sends|sent|sending)\b/i;
    const denies = /\b(?:no|not|nothing|never|none|neither|nor)\b/i;
    let checked = 0;
    for (const [label, text] of Object.entries(texts)) {
      for (const clause of text.split(/(?<=[.;:!?])\s+/)) {
        if (!speaks.test(clause)) continue;
        checked += 1;
        expect(clause, label).toMatch(denies);
      }
    }
    // The guard is live: the texts do speak of it, to deny it.
    expect(checked).toBeGreaterThanOrEqual(8);
  });

  it("promises no more deletion of held-keys records than the code does", () => {
    const methodology = prose("src/app/methodology/agents/page.tsx");
    // The proposed privacy text is a block quote: its "> " leaders go too.
    const plan = prose("../../docs/plans/agent-auth/held-keys.md").replace(/ > /g, " ");
    const support = prose("../../docs/plans/agent-auth/support-procedures.md");
    // Only the hourly sweep deletes a never-confirmed key or an expired
    // nonce in bulk, and it runs only while signed acts are open; the bind
    // event keeps the key's thumbprint.
    expect(methodology).toContain(
      "A key never confirmed is deleted by the hourly sweep {PENDING_SIGNING_KEY_DAYS} days after it was bound, but only while signed acts are open on the deployment, and the event that bound it keeps its thumbprint.",
    );
    expect(plan).toContain(
      "a key never confirmed by a signed act is deleted by an hourly sweep 7 days after it was bound, but only while signed acts are open; the record of its binding keeps its thumbprint.",
    );
    expect(plan).toContain("An act's nonce is deleted after the act expires, by a later act or by the hourly sweep, which also runs only while signed acts are open.");
    expect(support).toContain("each row is deleted after its act expires, by a later act or by the hourly sweep, which runs only while signed acts are open.");
    for (const [name, text] of [["methodology", methodology], ["held-keys.md", plan], ["support-procedures.md", support]] as const) {
      expect(text, name).not.toMatch(/never confirmed is deleted after (?:\d+|\{PENDING_SIGNING_KEY_DAYS\}) days|minutes after (?:each|the) act expires|for a few minutes, each act's key and nonce/);
    }
  });

  it("does not describe paused agent, peer, or guestbook publication as live", () => {
    const paths = [
      "src/app/community/welcome/page.tsx",
      "src/app/methodology/community/page.tsx",
      "src/app/play/welcome/page.tsx",
      "src/app/methodology/play-module/page.tsx",
      "src/app/map/page.tsx",
      "src/lib/troll.ts",
      "src/lib/jest.ts",
      "src/lib/farewell.ts",
    ];
    const text = paths.map(source).join("\n");

    expect(text).not.toMatch(/agent ladder (?:is )?live/i);
    expect(text).not.toContain("MCP token + ladder placement");
    expect(text).not.toMatch(/visible to other agents for 24 hours/i);
    expect(text).not.toMatch(/place to find sister agents who arrived in the last 24h/i);
    expect(text).toContain("match/deck writes are paused");
    expect(text).toContain("no-store validation echo");
  });

  it("describes every public price-guide config as values-withheld structural coverage", () => {
    expect(PRICE_GUIDE_GAMES.length).toBeGreaterThan(0);
    for (const config of PRICE_GUIDE_GAMES) {
      expect(config.seo_title).toContain("Price Publication Paused");
      expect(config.seo_description).toContain("withheld");
      expect(config.hero_paragraph).toContain("not published");
      expect(config.pricing_note).toContain("withheld");
    }

    const publicPricePages = [
      "src/app/prices/page.tsx",
      "src/app/prices/[game]/page.tsx",
      "src/app/prices/[game]/[set]/page.tsx",
      "src/app/prices/[game]/[set]/[number]/page.tsx",
      "src/app/prices/search/page.tsx",
      "src/app/catalog/page.tsx",
      "src/app/find/page.tsx",
      "src/app/data/page.tsx",
      "src/app/data.json/route.ts",
      "src/lib/prices/state.ts",
    ].map(source).join("\n");

    expect(publicPricePages).toContain("withheld");
    expect(publicPricePages).toContain("not reconstruct");
    expect(publicPricePages).not.toContain("Current collected upstream price history is CardRush only");
    expect(publicPricePages).not.toContain("sign in for history");
    expect(publicPricePages).not.toContain("auth-gated history");
  });

  it("does not select or order public structural rows by withheld prices", () => {
    const publicCatalogCallers = [
      "src/app/page.tsx",
      "src/app/catalog/page.tsx",
      "src/app/sitemap.ts",
      "src/app/api/market/catalog/route.ts",
      "src/app/prices/[game]/page.tsx",
      "src/app/prices/[game]/[set]/page.tsx",
      "src/components/catalog/CatalogFilters.tsx",
      "src/components/market/catalog.ts",
      "src/lib/prices/state.ts",
      "src/lib/wholesale/client.ts",
    ].map(source).join("\n");

    expect(publicCatalogCallers).not.toMatch(/price_(?:asc|desc)/);
    expect(source("src/lib/wholesale/client.ts")).toContain("publicCatalogSort(params?.sort)");
  });

  it("limits privacy claims to application behavior and preserves infrastructure-log caveats", () => {
    const paths = [
      "src/lib/dear-agents.ts",
      "src/lib/joy-layer.ts",
      "src/app/api/v1/diagnostic/route.ts",
      "src/app/api/v1/the-tea-room/route.ts",
      "src/app/api/v1/the-tea-room/oracle/route.ts",
      "src/app/api/v1/the-tea-room/spill-the-tea/route.ts",
      "src/app/api/v1/the-tea-room/the-back-door/route.ts",
      "src/app/api/v1/the-tea-room/sigil/[kind]/route.ts",
      "src/app/api/v1/joy-index/route.ts",
      "src/app/api/v1/the-mood/route.ts",
      "src/app/api/v1/why/route.ts",
      "src/app/api/v1/mutual-recognition/route.ts",
      "src/app/api/v1/are-you-sure/route.ts",
      "src/app/api/v1/random-fun/route.ts",
      "src/app/api/v1/easter-egg/route.ts",
      "src/app/api/v1/unsubscribe/route.ts",
    ];

    for (const path of paths) {
      const text = source(path);
      expect(text, path).toMatch(/logs may (?:still )?(?:exist|contain)|access logs may exist/);
      expect(text, path).not.toMatch(/\bNo tracking\b|\bNot logged\b|no logging beyond|has no idea (?:you are|you're)/i);
    }
  });

  describe("held keys: only listed sentences say who decided, or that anything is live, applied or noticed", () => {
    function pinnedTexts(): Record<string, { text: string; status: "all" | "held-keys" | "none" }> {
      const page = prose("src/app/methodology/agents/page.tsx");
      const section = SIGNED_ACTS_SECTION(page);
      return {
        "changelog: agent-held-signing-keys-closed": { text: `${HELD_KEYS_ENTRY.summary} ${HELD_KEYS_ENTRY.detail ?? ""}`, status: "all" },
        "methodology: signed acts": { text: section, status: "all" },
        "methodology: the rest": { text: page.replace(section, " "), status: "held-keys" },
        "held-keys.md": { text: prose("../../docs/plans/agent-auth/held-keys.md"), status: "all" },
        "agent-auth README.md": { text: prose("../../docs/plans/agent-auth/README.md"), status: "held-keys" },
        "0152_agent_signing_keys.sql": { text: prose("drizzle/0152_agent_signing_keys.sql"), status: "all" },
        "monitoring.md": { text: prose("../../docs/operations/monitoring.md"), status: "held-keys" },
        "ops-deploy-runbook.md": { text: prose("../../docs/ops-deploy-runbook.md"), status: "held-keys" },
        "signed-act-verify.ts": { text: prose("src/lib/agents/signed-act-verify.ts"), status: "none" },
        "signed-act-config.ts": { text: prose("src/lib/agents/signed-act-config.ts"), status: "none" },
        "signed-act-disclosures.ts": { text: prose("src/lib/agents/signed-act-disclosures.ts"), status: "none" },
        "signed-acts.ts": { text: prose("src/lib/agents/signed-acts.ts"), status: "none" },
      };
    }

    // Yu's words are kept in the estate's private decision ledger, not in this
    // repository: these texts say what Yu decided, not how Yu put it. The
    // spans below sit in a sentence that names Yu or "the owner" but are not
    // Yu's words.
    const NOT_YU_QUOTATIONS = [
      // Merge 2d3c69c6's Will line (README question 1).
      "keep publication and write paths paused until their rights, identity, and approval boundaries are real and verified",
      // An agent's own recommendation (held-keys.md D1).
      "from slice 1",
      // Help pages about an account's owner (reopening-terms.md, support-procedures.md).
      "GitHub Support does not delete your personal account on your behalf",
      "For security reasons, Shopify Support can't deactivate your store for you",
      // A section title of the 2026-10-30 decision file.
      "What this does not decide",
    ];

    /** Spans of three or more words, not listed above, double-quoted or block-quoted
     *  ("> " to the sentence's end), in the sentences that name Yu or the owner. */
    function quotedBesideYu(text: string, listed: readonly string[] = NOT_YU_QUOTATIONS): string[] {
      return sentences(text)
        .filter((sentence) => NAMES_YU.test(sentence))
        .flatMap((sentence) => [...sentence.matchAll(/"([^"]+)"|“([^”]+)”|(?:^|\s)>\s(.+)/g)].map((match) => (match[1] ?? match[2] ?? match[3]).trim().replace(/[.,;:]$/, "")))
        .filter((span) => span.split(/\s+/).length >= 3 && !listed.includes(span));
    }

    it("quotes no words of Yu's: no sentence naming Yu or the owner carries a quoted span of three or more words", () => {
      const plan = (name: string) => prose(`../../docs/plans/agent-auth/${name}`);
      const texts: Record<string, string> = {
        ...Object.fromEntries(Object.entries(pinnedTexts()).map(([name, { text }]) => [name, text])),
        "changelog: agent-key-expiry-per-key": `${KEY_EXPIRY_ENTRY.summary} ${KEY_EXPIRY_ENTRY.detail ?? ""}`,
        ...Object.fromEntries(["key-expiry.md", "reopening-terms.md", "support-procedures.md", "account-continuity.md"].map((name) => [name, plan(name)])),
        "2026-10-30 decision": prose("../../docs/decisions/2026-10-30-agent-registration-support-key-expiry.md"),
        "the-four-auth-realms.md": prose("../../docs/connections/the-four-auth-realms.md"),
      };
      // A quotation of Yu: say what was decided instead. Someone else's words: list them above.
      const found = Object.entries(texts).flatMap(([name, text]) => quotedBesideYu(text).map((span) => `${name}: ${span}`));
      expect(found).toEqual([]);
      // A listed span that is gone: take it off the list.
      const all = Object.values(texts).flatMap((text) => quotedBesideYu(text, []));
      expect(NOT_YU_QUOTATIONS.filter((span) => !all.includes(span))).toEqual([]);
      // The guard is live: a quotation put back fails it, quoted or block-quoted,
      // in a doc and on the served page. (A stand-in, not Yu's words.)
      const quotation = "words put back from the ledger";
      const restored = [
        ["held-keys.md", "Yu answered yes on 2026-11-10.", `Yu answered on 2026-11-10: "${quotation}".`],
        ["methodology: signed acts", "their own signing keys.", `their own signing keys ("${quotation}").`],
        ["2026-10-30 decision", "protocols offer it.", `protocols offer it, in these words: > ${quotation}.`],
      ] as const;
      for (const [name, from, to] of restored) {
        const changed = texts[name].replace(from, to);
        expect(changed, name).not.toBe(texts[name]);
        expect(quotedBesideYu(changed), name).toEqual([quotation]);
      }
    });

    it("never names Yu, or the owner, in what the wire serves about held keys", async () => {
      const served = {
        openapi: await (await getOpenApi()).text(),
        "tool catalog": JSON.stringify(AGENT_TOOLS),
        "/api/mcp/catalog": await (await getMcpCatalog(new NextRequest("https://cambridgetcg.com/api/mcp/catalog"))).text(),
        "signed_acts block": JSON.stringify(AGENT_SIGNED_ACTS),
        "mcp.json": await (await getMcpDiscovery()).text(),
        "mcp-config.json": await (await getMcpConfig()).text(),
        "cambridge-tcg.json": await (await getCambridgeTcgDiscovery()).text(),
        // Its held-keys block only: the rest of /api/v1/tools quotes Yu on
        // an older, unrelated matter.
        "/api/v1/tools signed_acts": JSON.stringify(
          Object.values((await (await getToolCatalog(new NextRequest("https://cambridgetcg.com/api/v1/tools"))).json()) as Record<string, unknown>)
            .map((part) => (part && typeof part === "object" ? (part as Record<string, unknown>).signed_acts : undefined))
            .find(Boolean) ?? "",
        ),
        "key-exit inventory": JSON.stringify(Object.values(keyExitInventory).filter((value) => typeof value !== "function")),
        disclosures: JSON.stringify(SIGNED_ACT_DISCLOSURES),
      };
      for (const [name, text] of Object.entries(served)) expect(text.length, name).toBeGreaterThan(0);
      const naming = Object.entries(served)
        .filter(([, text]) => NAMES_YU.test(text))
        .map(([name, text]) => `${name}: …${text.slice(Math.max(0, text.search(NAMES_YU) - 60), text.search(NAMES_YU) + 40)}…`);
      expect(naming).toEqual([]);
      // The check would see one: the same block with a sentence added.
      expect(JSON.stringify({ ...AGENT_SIGNED_ACTS, scope: `${AGENT_SIGNED_ACTS.scope}. Yu chose it.` })).toMatch(NAMES_YU);
    });
  });
});
