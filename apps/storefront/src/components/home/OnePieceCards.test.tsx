import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ONE_PIECE_CARDS } from "@/content/art/one-piece";
import OnePieceCards from "./OnePieceCards";

describe("One Piece editorial cards", () => {
  it("keeps each local sample beside its identity, official source and attribution", () => {
    const html = renderToStaticMarkup(<OnePieceCards />);
    expect(html).toContain('lang="en"');
    expect(html).toContain("The crew, in cards.");
    expect(html).toContain("Official English samples");
    expect(html).toContain("Cambridge TCG is independent and is not affiliated");
    const figures = [...html.matchAll(/<figure\b[^>]*>[\s\S]*?<\/figure>/g)].map((match) => match[0]);
    expect(figures).toHaveLength(3);

    for (const card of ONE_PIECE_CARDS) {
      const figure = figures.find((markup) => markup.includes(`src="${card.src}"`)) ?? "";
      expect(figure).toContain(`href="/prices/search?game=op&amp;q=${card.cardNumber}"`);
      expect(figure).toContain(`href="${card.sourceUrl.replaceAll("&", "&amp;")}"`);
      expect(figure).toContain(card.name);
      expect(figure).toContain('width="600"');
      expect(figure).toContain('height="838"');
      expect(figure).toContain("object-contain");
      expect(html).toContain(card.attribution);
    }
    expect(html).not.toMatch(/href="\/(?:market|checkout|subscribe)|takedown_status/);
  });

  it("honours manual removal without leaving the image or its links in the section", () => {
    const cards = ONE_PIECE_CARDS.map((card, index) => ({ ...card, visible: index !== 0 }));
    const html = renderToStaticMarkup(<OnePieceCards cards={cards} />);
    expect(html.match(/<figure\b/g)).toHaveLength(2);
    expect(html).not.toContain("ST01-001");
    expect(html).not.toContain("Monkey.D.Luffy");
    expect(html).not.toContain("Three starting points.");
    expect(renderToStaticMarkup(<OnePieceCards cards={cards.map((card) => ({ ...card, visible: false }))} />)).toBe("");
  });

  it.each(ONE_PIECE_CARDS)("preserves the reviewed original bytes and full dimensions for $cardNumber", (card) => {
    const bytes = readFileSync(resolve(process.cwd(), "public", card.src.slice(1)));
    expect(createHash("sha256").update(bytes).digest("hex")).toBe(card.sha256);
    expect(bytes.subarray(1, 4).toString()).toBe("PNG");
    expect(bytes.readUInt32BE(16)).toBe(card.width);
    expect(bytes.readUInt32BE(20)).toBe(card.height);
  });
});
