import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { GameItem } from "@/lib/wholesale/client";
import { CardPriceSearchForm } from "./CardPriceSearchForm";

const games: GameItem[] = [
  {
    code: "op",
    name: "One Piece TCG",
    slug: "one-piece",
    image_url: null,
    card_count: 120,
  },
  {
    code: "pkm",
    name: "Pokémon TCG",
    slug: "pokemon",
    image_url: null,
    card_count: 850,
  },
];

describe("CardPriceSearchForm", () => {
  it("submits the existing URL-driven price lookup contract", () => {
    const markup = renderToStaticMarkup(
      <CardPriceSearchForm
        games={games}
        game="op"
        query="OP01-001"
        language="en"
        browseHref="#browse-by-game"
      />,
    );

    expect(markup).toContain('action="/prices/search"');
    expect(markup).toContain('method="get"');
    expect(markup).toContain('name="game"');
    expect(markup).toContain('name="q"');
    expect(markup).toContain('name="lang"');
    expect(markup).toContain('value="OP01-001"');
    expect(markup).toContain('value="op" selected=""');
    expect(markup).toContain('value="en" selected=""');
    expect(markup).toContain('aria-label="Find a card"');
    expect(markup).toMatch(/<button\b[^>]*type="submit"[^>]*>Find card<\/button>/);
    expect(markup).not.toContain('type="hidden"');
    expect(markup).toContain('href="#browse-by-game"');
  });

  it("puts the games with the broadest live coverage first", () => {
    const markup = renderToStaticMarkup(
      <CardPriceSearchForm games={games} />,
    );

    expect(markup.indexOf("Pokémon TCG")).toBeLessThan(
      markup.indexOf("One Piece TCG"),
    );
    expect(markup).toContain('value="pkm" selected=""');
    expect(games.map((game) => game.code)).toEqual(["op", "pkm"]);
  });

  it("retains explicit labels and native query validation and autofocus", () => {
    const markup = renderToStaticMarkup(
      <CardPriceSearchForm games={games} game="op" autoFocus query="OP01-001" />,
    );
    const query = markup.match(/<input\b[^>]*>/)?.[0];

    for (const [id, label] of [
      ["price-search-game", "Game"],
      ["price-search-language", "Language"],
      ["price-search-query", "Card number"],
    ]) {
      expect(markup).toMatch(new RegExp(`<label[^>]*for="${id}"[^>]*>${label}</label>`));
      expect(markup).toMatch(new RegExp(`<(?:select|input)[^>]*id="${id}"`));
    }
    expect(query).toContain('type="text"');
    expect(query).toContain('required=""');
    expect(query).toContain('autofocus=""');
    expect(query).toContain('placeholder="e.g. OP01-001"');
    expect(markup).toContain("Use the small code printed on the card");
    expect(markup).toContain("usually near the bottom edge");
  });

  it.each(["", "en", "ja"])("preserves language value %j and the full option list", (language) => {
    const markup = renderToStaticMarkup(
      <CardPriceSearchForm games={games} language={language} />,
    );
    const select = markup.match(/<select[^>]*name="lang"[^>]*>(.*?)<\/select>/)?.[1];

    expect(select).toContain(`value="${language}" selected=""`);
    expect(select).toContain("Any language");
    expect(select).toContain("English");
    expect(select).toContain("Japanese");
    expect(markup).not.toContain("autofocus=");
    expect(markup).toContain('name="q"');
    expect(markup).toContain('value=""');
    expect(markup).not.toContain("Browse by game");
  });

  it("explains unavailable games and prevents a search with no game", () => {
    const markup = renderToStaticMarkup(<CardPriceSearchForm games={[]} />);

    expect(markup).toMatch(/<select[^>]*name="game"[^>]*disabled=""/);
    expect(markup).toContain('<option value="" selected="">Games unavailable</option>');
    expect(markup).not.toContain('value="op"');
    expect(markup).toContain('role="status"');
    expect(markup).toContain('aria-describedby="price-search-unavailable"');
    expect(markup).toMatch(/<button[^>]*type="submit"[^>]*disabled=""/);
    expect(markup).toContain('href="/prices/coverage"');
    expect(markup).toContain('action="/prices/search"');
    expect(markup).toContain('method="get"');
    expect(markup).toContain('required=""');
  });
});
