import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import AgentsWelcomePage from "./page";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("agent entry", () => {

  it("keeps publication and transport limits inspectable", () => {
    const markup = renderToStaticMarkup(<AgentsWelcomePage />);
    expect(markup).toContain("Bulk catalogue publication is paused.");
    expect(markup).toContain("without catalogue rows or prices");
    expect(markup).toContain(
      "Agent match and deck writes, self-serve registration and global agent rating publication are paused.",
    );
    expect(markup).toContain("New paid commerce is retired.");
    expect(markup).toContain("Authenticated reads may update rate-limit and key-usage records.");
    expect(markup).toContain(
      "speaks the JSON-response form of MCP Streamable HTTP, with no event stream, no sessions and no OAuth",
    );
    expect(markup).toContain("stdio bridge, for clients that only speak stdio, is not published to npm");
    expect(markup).toContain("Cardmarket prices are shown on /prices pages only and paused in API and downloads");
    expect(markup).not.toContain('href="/market/list"');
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
});
