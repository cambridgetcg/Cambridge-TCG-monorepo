import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DataOperationsWorkbench } from "@/components/agents/DataOperationsWorkbench";
import { DATA_API_PLANS } from "@/lib/data-api/plans";
import { DERIVED_DATA_OPERATION_DEFINITIONS } from "@/lib/datafeed/data-operation-contracts";
import AgentsWelcomePage from "./page";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("agent entry", () => {
  it("starts with public discovery and keeps optional culture outside the three data layers", () => {
    const markup = renderToStaticMarkup(<AgentsWelcomePage />);
    const start = markup.slice(
      markup.indexOf('aria-labelledby="agent-start"'),
      markup.indexOf('aria-labelledby="agent-access"'),
    );
    for (const href of [
      "/api/v1/manifest",
      "/api/openapi.json",
      "/api/v1/contracts/card-data",
      "/standards/card-data",
      "/api/v1/tools?scope=cards",
      "/api/v1/tools?scope=data",
      "/agents/guides/data-operations",
    ]) {
      expect(start).toContain(`href="${href}"`);
    }
    expect(start).toContain("Discover</h2>");
    expect(start).toContain("curl https://cambridgetcg.com/api/v1/manifest");
    expect(markup).toContain("Public discovery needs no account or identity declaration.");
    expect(markup).not.toMatch(/<form\b|href="\/api\/v1\/identify"|href="\/api\/v1\/agents\/register"/);
    expect(markup).toMatch(/<details[^>]*><summary[^>]*>Optional culture and invitations/);
    expect(markup.indexOf("Optional culture and invitations")).toBeGreaterThan(
      markup.indexOf('aria-labelledby="agent-build"'),
    );
    expect(start).not.toContain("/welcome-all");
    expect(start).not.toContain("/agents/guides/first-request");
  });

  it("separates public identity lookup, member data and scoped agent access", () => {
    const markup = renderToStaticMarkup(<AgentsWelcomePage />);
    const read = markup.slice(
      markup.indexOf('aria-labelledby="agent-access"'),
      markup.indexOf('aria-labelledby="agent-build"'),
    );
    expect(read).toContain("Read</h2>");
    expect(read).toContain("Public lookup · no key");
    expect(read).toContain("POST /api/v1/cards/batch");
    expect(read).toContain("exclude prices and images");
    expect(read).toContain("Member data · existing account");
    expect(read).toContain("/api/v1/member-prices");
    expect(read).toContain("Agent keys and session cookies do not work there.");
    expect(read).toContain("picks how long it lasts: 7, 30 or 90 days, or a year");
    expect(read).toContain("Availability depends on imported data and source permissions.");
    expect(read).toContain("Operational calls use an agent key");
    expect(read).toContain("Data keys do not open these tools.");
    for (const href of [
      "/key",
      "/auth.md",
      "/account/data",
      "/account/agents",
      "/methodology/member-pricing",
      "/methodology/agents",
    ]) {
      expect(read).toContain(`href="${href}"`);
    }
  });

  it("mounts the zero-credential DataOperationsWorkbench with HTTP and MCP 2026-07-28 contracts", () => {
    const markup = renderToStaticMarkup(<AgentsWelcomePage />);
    const workbench = markup.slice(
      markup.indexOf('aria-labelledby="agent-workbench"'),
      markup.indexOf('aria-labelledby="agent-build"'),
    );
    expect(workbench).toContain("Try the shared data operations");
    expect(workbench).toContain("/api/v1/data/operations");
    expect(workbench).toContain("/api/mcp/data");
    expect(workbench).toContain("2026-07-28");
    expect(workbench).toContain("datasets.list");
    expect(workbench).toContain("identity.resolve");
    expect(workbench).toContain("observations.read");
    expect(workbench).toContain("observations.explain");
    expect(workbench).toContain("key.end");
    expect(workbench).not.toMatch(/<form\b|type="password"/);
  });

  it("keeps publication and transport limits inspectable", () => {
    const markup = renderToStaticMarkup(<AgentsWelcomePage />);
    expect(markup).toContain("Bulk catalogue publication is paused.");
    expect(markup).toContain("finds cards one page at a time, without prices");
    expect(markup).toContain(
      "Agent match and deck writes, self-serve registration and global agent rating publication are paused.",
    );
    expect(markup).toContain("Buying and selling cards here is retired.");
    expect(markup).toContain('href="/membership"');
    expect(markup).toContain("Authenticated reads may update rate-limit and key-usage records.");
    expect(markup).toContain(
      "speaks the JSON-response form of MCP Streamable HTTP, with no event stream, no sessions and no OAuth",
    );
    expect(markup).toContain("stdio bridge, for clients that only speak stdio, is not published to npm");
    expect(markup).toContain("Cardmarket prices are shown on /prices pages only and paused in API and downloads");
    expect(markup).not.toContain('href="/market/list"');
  });

  it("links contribution and validation work without promising releases or automatic writes", () => {
    const markup = renderToStaticMarkup(<AgentsWelcomePage />);
    const build = markup.slice(markup.indexOf('aria-labelledby="agent-build"'));
    for (const href of [
      "/roadmap",
      "/standards/validator",
      "/agents/guides",
      "/standards",
      "/agents/guides/transparent-data-playbook",
      "/scrapers",
    ]) {
      expect(build).toContain(`href="${href}"`);
    }
    expect(build).toContain("Contributions are proposals for review");
    expect(build).toContain("do not automatically change catalogue records or publish prices");
    expect(build).toContain("The source repository is public on GitHub");
    expect(build).toContain("Public package releases and a standalone conformance suite remain roadmap work");
    expect(markup).not.toContain("npx ");
  });

  it("publishes the six derived market operations and standard MCP 2025-11-25 support when DATA_API_READS=on", () => {
    vi.stubEnv("DATA_API_READS", "");
    const offHtml = renderToStaticMarkup(<AgentsWelcomePage />);
    expect(offHtml).toContain("2025-11-25");
    expect(offHtml).not.toContain("market.indices");

    vi.stubEnv("DATA_API_READS", "on");
    const onHtml = renderToStaticMarkup(<AgentsWelcomePage />);
    for (const name of [
      "market.indices",
      "market.premiums",
      "market.radar",
      "market.reference",
      "market.reference.history",
      "account.usage",
    ]) {
      expect(onHtml).toContain(name);
    }
  });

  it("gives the plans' real history window and offers the radar as the last spreads", () => {
    const workbench = (name: string) => renderToStaticMarkup(
      <DataOperationsWorkbench operations={DERIVED_DATA_OPERATION_DEFINITIONS.filter((operation) => operation.name === name)} />,
    );
    const radar = workbench("market.radar");
    expect(radar).toContain(`(Free ${DATA_API_PLANS.free.historyDays} days / Collector, Pro &amp; Business full)`);
    expect(radar).toContain("Rank the last cross-market spreads");
    expect(radar).toContain("One Piece · widest spreads");
    // No spread moves any more, so nothing invites a call for what is widening now.
    expect(radar).not.toMatch(/fastest|\(Pro\)/);
  });
});
