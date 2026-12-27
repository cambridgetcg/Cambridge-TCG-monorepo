import { parseSku } from "@cambridge-tcg/sku";
import { describe, expect, it } from "vitest";
import {
  codeFor, dateNote, EMPTY_DRAFT, findProducts, LINK_LIMIT, localDay, lookup, namedProducts, ownLines, packDraft, readTyped, unpackDraft, writeEmail,
  type Draft, type Line,
} from "./list";
import { CHECKED, SEALED_PRODUCTS } from "./sealed-products";

const TODAY = "2026-12-28";
const found = (text: string) => findProducts(text).flatMap(({ product, editions }) => editions.map((edition) => `${product.game} ${product.set} ${edition.language}`));
const product = (id: number, code: string, count = ""): Line => ({ id, kind: "product", code, count });
const text = (id: number, words: string): Line => ({ id, kind: "text", text: words });

describe("the sealed product list", () => {
  const codes = SEALED_PRODUCTS.flatMap((item) => item.editions.flatMap((edition) => Object.entries(edition.codes).map(([unit, code]) => ({ item, edition, unit, code }))));

  it("has 129 codes, each used once and each readable as a SKU for its own row", () => {
    expect(codes).toHaveLength(129);
    expect(new Set(codes.map(({ code }) => code)).size).toBe(129);
    for (const { item, edition, unit, code } of codes) {
      const parts = parseSku(code);
      expect(parts, code).not.toBeNull();
      expect([parts!.game, parts!.lang, parts!.number], code).toEqual([item.game, edition.language, unit]);
      expect(parts!.set, code).toBe(item.set.toLowerCase().replace(/[^a-z0-9]/g, ""));
    }
  });

  it("gives every edition a date and the maker's page it came from", () => {
    for (const { edition, code } of codes) {
      expect(edition.date, code).toMatch(/^20\d\d-\d\d-\d\d$/);
      expect(edition.source, code).toMatch(/^https:\/\//);
    }
  });

  it("leaves out the two products whose makers show no booster box", () => {
    expect(codes.some(({ code }) => /me06|set15/.test(code))).toBe(false);
  });
});

describe("what a typed line could mean", () => {
  it.each([
    ["6 op18", ["op OP-18 ja", "op OP-18 en"]],
    ["OP-18", ["op OP-18 ja", "op OP-18 en"]],
    ["op 18 japanese", ["op OP-18 ja"]],
    ["３ ＯＰ１８", ["op OP-18 ja", "op OP-18 en"]],
    ["3 M2 boxes", ["pkm M2 ja"]],
    ["m2a", ["pkm M2a ja"]],
    ["ST-11 x 10", ["gcg ST11 ja", "gcg ST11 en"]],
    ["eb6 english", ["op EB-06 en"]],
    ["3 cases inferno x", ["pkm M2 ja"]],
    ["pokémon mega brave", ["pkm M1L ja"]],
    ["pitch black etb x4", ["pkm ME05 en"]],
    ["6 OP-18 booster boxes Japanese", ["op OP-18 ja"]],
    ["10 OP-18 displays english", ["op OP-18 en"]],
    ["One Piece TCG OP-18 sealed box JP", ["op OP-18 ja"]],
    ["6 OP-18 Jap", ["op OP-18 ja"]],
    ["ワンピースカード OP-18 6箱", ["op OP-18 ja", "op OP-18 en"]],
    ["high class pack mega dream", ["pkm M2a ja"]],
    ["story booster 02", ["dbf ST02 ja", "dbf ST02 en"]],
    ["神の支配 3箱", ["op OP-18 ja", "op OP-18 en"]],
    ["yugi muto display", ["ygo SDMY en"]],
    ["set 13", ["lgr Set 13 en"]],
  ])("%s", (typed, expected) => expect(found(typed)).toEqual(expected));

  it.each([
    "1,200 commons from OP-18 Japanese", "any SR from OP-18", "OP-18 SEC x2 jp", "30 mega brave jp packs", "5 packs m2a dream ex", "Zoro x4", "OP15-118 x1",
    "Nami OP01-016 Japanese, 4, NM", "5 op18 cartons + 2 op17 boxes", "charizard 006/165", "card sleeves",
    "1000 EB04 C", "m2a pack x30", "100 OP-18 パック", "30 op18 boosters", "300 FB12 R", "OP15 118", "OP-18 case of 12", "OP-18 box @ 65", "ST-37, 38", "nauctis collector booster box",
    "6 OP-01 japanese boxes", "FB01", "Lorcana set 1", "ST-03 starter deck", "OP-18, JP, 6", "6", "japanese", "boxes", "", "   ",
  ])("offers nothing for %j", (typed) => {
    expect(found(typed)).toEqual([]);
    expect(namedProducts(typed)).toEqual([]);
  });

  it("reads the number and unit only from what was typed", () => {
    expect(readTyped("6 op18")).toMatchObject({ count: "6", unit: null });
    expect(readTyped("6x op18")).toMatchObject({ count: "6" });
    expect(readTyped("op18 x6")).toMatchObject({ count: "6" });
    expect(readTyped("3 cases inferno x")).toMatchObject({ count: "3", unit: "carton", words: ["inferno", "x"] });
    expect(readTyped("op18 japanese")).toMatchObject({ count: "", unit: null, language: "ja" });
    expect(readTyped("OP-18")).toMatchObject({ count: "", words: ["op18"] });
    expect(readTyped("1,200 op18 boxes")).toMatchObject({ count: "1200", unit: "box" });
    expect(readTyped("story booster 02").count).toBe("");
    expect(readTyped("Story Booster 01 box").count).toBe("");
  });

  it("asks about an added line only when it names the set code", () => {
    expect(namedProducts("6 op18")).toHaveLength(1);
    expect(namedProducts("dominance of god")).toEqual([]);
  });

  it("uses the unit typed, and otherwise the first listed", () => {
    const [{ editions: [edition] }] = findProducts("op18");
    expect(codeFor(edition, null)).toBe("op-op18-box-ja");
    expect(codeFor(edition, "carton")).toBe("op-op18-carton-ja");
    expect(codeFor(edition, "deck")).toBe("op-op18-box-ja");
  });

  it("keeps pasted lines as written", () => {
    expect(ownLines("OP-18\tJP\t6\t\t\n\t\t\t\t\n\tOP-17\tJP\t4")).toEqual(["OP-18, JP, 6", "OP-17, JP, 4"]);
    expect(ownLines("Zoro\tOP01-025\tja\t4\r\n\r\n  1,200 commons from OP-18  \n")).toEqual(["Zoro, OP01-025, ja, 4", "1,200 commons from OP-18"]);
  });
});

describe("dates on the visitor's own day", () => {
  const due = lookup("op-eb06-box-en")!.edition.date;
  it.each([["2027-01-28", "Not out yet: due 29 Jan 2027"], ["2027-01-29", "Was due 29 Jan 2027"], ["2027-03-01", "Was due 29 Jan 2027"]])("%s", (day, note) => expect(dateNote(due, day)).toBe(note));
  it("says nothing for what was out when the list was checked", () => {
    expect(dateNote(CHECKED, CHECKED)).toBeNull();
    expect(dateNote("2026-11-21", TODAY)).toBeNull();
  });
  it("uses the local calendar", () => expect(localDay(new Date(2027, 0, 5, 23, 59))).toBe("2027-01-05"));
});

const buyer: Draft = {
  side: "need", file: false, name: "Lantern Street Cards", town: "Leeds, UK", site: "lantern-street.example", note: "for singles, EX or better on Cardmarket's scale.",
  lines: [
    product(1, "op-op18-box-ja", "6"), product(2, "pkm-m2a-carton-ja", "2"), product(3, "op-st38-deck-en", "4"), product(4, "op-eb06-box-en"),
    text(5, "Any SR from OP-18, Japanese, up to 40 cards"), text(6, "Nami OP01-016, Japanese, 4"),
  ],
};
const seller: Draft = {
  side: "have", file: true, name: "Tanaka Cards", town: "Osaka, Japan", site: "tanaka-cards.example", note: "smallest order 5 boxes. We ship to the UK and EU. Singles are A or B on our own scale.",
  lines: [product(1, "op-op18-box-ja", "12"), product(2, "pkm-m2a-box-ja", "5"), text(3, "ヴァイスシュヴァルツ BOX 3個")],
};

describe("the email", () => {
  it("for a buyer", () => {
    const email = writeEmail(buyer, TODAY);
    expect(email.subject).toBe("Wholesale NEED: Lantern Street Cards, Leeds, UK, 6 lines");
    expect(email.body.split("\r\n")).toEqual([
      "Hello Cambridge TCG,", "", "We need:", "",
      "1. 6 boxes: One Piece OP-18 The Dominance of God, Japanese [op-op18-box-ja]",
      "2. 2 cartons: Pokémon M2a High Class Pack MEGA Dream ex, Japanese [pkm-m2a-carton-ja]",
      "3. 4 decks: One Piece ST-38 Starter Deck Baroque Works, English [op-st38-deck-en]",
      "4. Boxes, number not given: One Piece EB-06 Extra Booster East Blue, English, not out yet (due 29 Jan 2027) [op-eb06-box-en]",
      "5. Any SR from OP-18, Japanese, up to 40 cards", "6. Nami OP01-016, Japanese, 4", "",
      "Also: for singles, EX or better on Cardmarket's scale.", "",
      "Please ask us before you give our name to anyone.", "", "Lantern Street Cards", "Leeds, UK", "lantern-street.example",
    ]);
    expect(email.whole).toBe(true);
    expect(decodeURIComponent(email.link.split("&body=")[1])).toBe(email.body);
  });

  it("for a seller with a file", () => {
    const email = writeEmail(seller, TODAY);
    expect(email.subject).toBe("Wholesale HAVE: Tanaka Cards, Osaka, Japan, 3 lines and a file");
    expect(email.body).toContain("We have, to sell to other businesses:\r\n\r\n1. 12 boxes: One Piece OP-18");
    expect(email.body).toContain("3. ヴァイスシュヴァルツ BOX 3個\r\n\r\nA file with our list is attached.\r\n\r\nAlso: smallest order 5 boxes.");
    expect(email.whole).toBe(true);
  });

  it("for a file alone, and for a note alone", () => {
    const file = writeEmail({ ...seller, lines: [], note: "" }, TODAY);
    expect(file.subject).toBe("Wholesale HAVE: Tanaka Cards, Osaka, Japan, a file");
    expect(file.body).toContain("We have stock to sell to other businesses. Our list is attached.");
    expect(writeEmail({ ...buyer, lines: [], file: true, note: "" }, TODAY).body).toContain("We need what is in the attached file.");
    expect(writeEmail({ ...buyer, lines: [] }, TODAY).body).toContain("We need:\r\n\r\nfor singles, EX or better");
  });

  it("keeps a number as typed, whatever keyboard it came from", () => {
    const amount = (count: string) => writeEmail({ ...buyer, lines: [product(1, "op-op18-box-ja", count)] }, TODAY).body.split("\r\n")[4];
    expect(amount("１２")).toMatch(/^1\. 12 boxes: /);
    expect(amount("10-12")).toMatch(/^1\. 10-12 boxes: /);
  });

  it("does not fall over on half an emoji", () => {
    expect(writeEmail({ ...buyer, name: "Shop \ud83d", lines: [text(1, "\ude00 cards")] }, TODAY).link).toMatch(/^mailto:/);
  });

  it("shows gaps in brackets and chooses no side for anyone", () => {
    const email = writeEmail(EMPTY_DRAFT, TODAY);
    expect(email.subject).toBe("Wholesale (NEED or HAVE): (business name), (town and country)");
    expect(email.body).toContain("(your list)");
  });

  it("opens nearly empty past the limit, and says one box, not one boxes", () => {
    const padded = (extra: number): Draft => ({ ...buyer, site: "", note: "n".repeat(extra) });
    const base = writeEmail(padded(1), TODAY).link.length;
    const exact = writeEmail(padded(1 + LINK_LIMIT - base), TODAY);
    expect([exact.link.length, exact.whole]).toEqual([LINK_LIMIT, true]);
    const over = writeEmail(padded(2 + LINK_LIMIT - base), TODAY);
    expect(over.whole).toBe(false);
    expect(decodeURIComponent(over.link.split("&body=")[1])).toBe("Please paste the copied text here.");
    expect(over.body).toContain("1. 6 boxes: One Piece OP-18");
    expect(writeEmail({ ...buyer, lines: [product(1, "op-op18-box-ja", "1")] }, TODAY).body).toContain("1. 1 box: ");
  });

  it("cannot be given a second header or a longer list through a field", () => {
    const email = writeEmail({ ...buyer, name: "Shop\r\nBcc: someone@example.com&cc=x", lines: [] , file: true }, TODAY);
    expect(email.subject).not.toMatch(/[\r\n]/);
    expect(email.link.match(/[?&](subject|body|cc|bcc)=/g)).toEqual(["?subject=", "&body="]);
  });
});

describe("the draft kept in the tab", () => {
  it("comes back as it was", () => expect(unpackDraft(packDraft(buyer, TODAY))).toEqual(buyer));
  it("turns a code we no longer list back into words", () => {
    const raw = packDraft(buyer, TODAY).replace('"code":"op-op18-box-ja"', '"code":"op-op99-box-ja"');
    expect(unpackDraft(raw).lines[0]).toEqual(text(1, "6 boxes: One Piece OP-18 The Dominance of God, Japanese [op-op18-box-ja]"));
  });
  it.each([null, "", "{", "[]", "7", '{"lines":7,"side":"both","name":4}'])("ignores %j", (raw) => expect(unpackDraft(raw)).toEqual(EMPTY_DRAFT));
  it("keeps a long line whole", () => {
    const long = `${"a".repeat(299)}🃏 and more END`;
    expect(unpackDraft(packDraft({ ...buyer, lines: [text(1, long)] }, TODAY)).lines).toEqual([text(1, long)]);
  });
});

describe("every product can be found", () => {
  it.each(SEALED_PRODUCTS.map((item) => [`${item.set} ${item.name}`, item] as const))("%s", (_, item) => {
    const finds = (typed: string) => findProducts(typed).some((match) => match.product === item);
    expect(finds(item.name) && finds(`${item.set} ${item.name}`), "by its name").toBe(true);
    const deck = item.editions.every((edition) => "deck" in edition.codes);
    expect(finds(deck ? `${item.set} deck` : `${item.set} booster box`), "by its set code").toBe(true);
    for (const { japanese } of item.editions) if (japanese) expect(finds(japanese), japanese).toBe(true);
  });
});
