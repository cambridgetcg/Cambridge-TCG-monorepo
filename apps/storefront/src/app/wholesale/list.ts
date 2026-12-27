/**
 * The words behind the /wholesale list: which sealed products a typed line
 * could mean, and the email the list becomes. No React and no browser calls,
 * so all of it can be tested on its own.
 *
 * One rule matters most: only a tap turns someone's words into a product.
 * These functions suggest; they never rewrite a line. "1,200 commons from
 * OP-18" must never become 1,200 sealed boxes.
 */

import { CHECKED, GAMES, LANGUAGES, SEALED_PRODUCTS, type Edition, type ProductLanguage, type SealedProduct, type Unit } from "./sealed-products";

export const EMAIL = "contact@cambridgetcg.com";
/** Longest mailto address we open whole. RFC 6068 sets no limit; mail programs cut off from about 1,620 characters. */
export const LINK_LIMIT = 1600;
export const LINE_LIMIT = 100;

export type Side = "need" | "have";
export type Line =
  | { id: number; kind: "product"; code: string; count: string }
  | { id: number; kind: "text"; text: string };

export interface Draft {
  side: Side | null;
  lines: Line[];
  file: boolean;
  name: string;
  town: string;
  site: string;
  note: string;
}

export const EMPTY_DRAFT: Draft = { side: null, lines: [], file: false, name: "", town: "", site: "", note: "" };

/* ---------- products by code ---------- */

export interface CodeEntry { product: SealedProduct; edition: Edition; unit: Unit; code: string }

const BY_CODE = new Map<string, CodeEntry>();
for (const product of SEALED_PRODUCTS)
  for (const edition of product.editions)
    for (const [unit, code] of Object.entries(edition.codes) as [Unit, string][]) BY_CODE.set(code, { product, edition, unit, code });

export const lookup = (code: string): CodeEntry | undefined => BY_CODE.get(code);
export const unitsOf = (edition: Edition): Unit[] => Object.keys(edition.codes) as Unit[];
/** "One Piece OP-18 The Dominance of God" */
export const productName = (product: SealedProduct) => `${GAMES[product.game]} ${product.set} ${product.name}`;

/** An Elite Trainer Box is a "set" in the code and a box to everyone else. */
const UNIT_WORDS: Record<Unit, readonly [string, string]> = {
  box: ["box", "boxes"], carton: ["carton", "cartons"], deck: ["deck", "decks"], display: ["display", "displays"], set: ["box", "boxes"],
};
export const unitWord = (unit: Unit, count: string) => UNIT_WORDS[unit][count === "1" ? 0 : 1];

/* ---------- dates, on the visitor's own day ---------- */

export const localDay = (now: Date) =>
  `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const plainDate = (day: string) => `${Number(day.slice(8))} ${MONTHS[Number(day.slice(5, 7)) - 1]} ${day.slice(0, 4)}`;

/** Nobody has confirmed a release that was still to come at CHECKED, so afterwards it "was due". */
export function dateNote(date: string, today: string): string | null {
  if (date > today) return `Not out yet: due ${plainDate(date)}`;
  if (date > CHECKED) return `Was due ${plainDate(date)}`;
  return null;
}

/* ---------- reading what someone typed ---------- */

/** NFKC, lower case, no accents on Latin letters, and set codes as one word with two digits: "OP 18" → "op18", "eb6" → "eb06". */
export function plain(text: string): string {
  return text
    .normalize("NFKC").toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "").normalize("NFC")
    .replace(/(\d),(?=\d{3}(?!\d))/g, "$1")
    .replace(/[’']/g, "")
    .replace(/\b(op|eb|prb|st|fb|fs|gd|me|set)[\s-]*0*(\d{1,2})(?!\d)/g, (_, letters: string, number: string) => ` ${letters}${number.padStart(2, "0")}`);
}

const LANGUAGE_WORDS: Record<string, ProductLanguage> = {
  japanese: "ja", japan: "ja", jpn: "ja", jp: "ja", ja: "ja", 日本語: "ja", 日本語版: "ja",
  english: "en", eng: "en", en: "en", 英語: "en", 英語版: "en",
  // Half typed, so that the suggestions don't vanish between keys.
  jap: "ja", japa: "ja", japane: "ja", japanes: "ja", engl: "en", engli: "en", englis: "en",
};
const UNIT_ALIASES: Record<string, Unit> = {
  box: "box", boxes: "box", ボックス: "box", 箱: "box",
  carton: "carton", cartons: "carton", case: "carton", cases: "carton", カートン: "carton",
  deck: "deck", decks: "deck", デッキ: "deck", display: "display", displays: "display",
};
const SKIP = new Set(["of", "the", "and", "a", "x", "×", "tcg", "sealed", "未開封"]);
/** Loose cards and packs: rarity letters, "packs", "cards". Never a sealed box, whatever set they name. */
const LOOSE = /(?:^|\s)(?:[cnprulm]|(?<!high class )packs?|パック|(?<!58 )cards?(?! the best))(?=\s|$)/;
const GAME_WORDS: Record<SealedProduct["game"], string> = {
  op: "one piece optcg opcg ワンピースカードゲーム", pkm: "pokemon ptcg ポケモンカードゲーム ポケカ", dbf: "dragon ball fusion world dbfw ドラゴンボール", gcg: "gundam gcg ガンダムカードゲーム",
  ygo: "yu gi oh yugioh ygo 遊戯王", mtg: "magic the gathering mtg マジック", lgr: "disney lorcana ロルカナ",
};
const JAPANESE = /[\u3040-\u30ff\u3400-\u9fff]/;
/** OP15-118 is a card, not a box of OP-15. */
const CARD_NUMBER = /(?:^|[^a-z0-9])(?:[a-z]{1,4}\d{0,2}[a-z]?-\d{3}|\d{1,3}\/\d{2,3})(?![0-9])/;

export interface Typed { words: string[]; count: string; unit: Unit | null; language: ProductLanguage | null; card: boolean }

const split = (text: string) => text.split(/[^\p{L}\p{N}ー×]+/u).filter(Boolean);

export function readTyped(input: string): Typed {
  const card = CARD_NUMBER.test(input.normalize("NFKC").toLowerCase());
  // "3箱" and "6x" carry their number in front; pull them apart first.
  let text = plain(input).replace(/(^|\s)(\d{1,5})\s*(箱|ボックス|カートン|デッキ)/g, "$1$2 $3 ").trim();
  let count = "";
  const take = (pattern: RegExp) => {
    const found = count ? null : pattern.exec(text);
    if (found) { count = String(Number(found[1])); text = `${text.slice(0, found.index)} ${text.slice(found.index + found[0].length)}`.trim(); }
  };
  // A bare number at the end is not read: it may be a card number, a price or part of a name ("Story Booster 02").
  take(/^(\d{1,5})\s*[x×]?(?=\s)/);
  take(/(?:^|\s)[x×]\s*(\d{1,5})$/);
  take(/(?:^|\s)([1-9]\d{0,4})\s*(?=(?:box|boxes|cartons?|cases?|decks?|displays?|箱|ボックス|カートン|デッキ)(?:\s|$))/);
  let unit: Unit | null = null, language: ProductLanguage | null = null;
  const words: string[] = [];
  for (const word of split(text)) {
    if (word in UNIT_ALIASES && !unit) unit = UNIT_ALIASES[word];
    else if (word in LANGUAGE_WORDS && !language) language = LANGUAGE_WORDS[word];
    else words.push(word);
  }
  return { words, count: count === "0" ? "" : count, unit, language, card };
}

interface Indexed { product: SealedProduct; set: string; words: string[]; deck: boolean }
const setWord = (set: string) => split(plain(set)).join("");
const INDEX: Indexed[] = SEALED_PRODUCTS.map((product) => ({
  product,
  set: setWord(product.set),
  words: [...split(plain(product.name)), ...split(plain(GAME_WORDS[product.game])), ...(/Elite Trainer Box/.test(product.name) ? ["etb"] : [])],
  deck: product.editions.every((edition) => "deck" in edition.codes),
}));
const SETS = new Set(INDEX.map((entry) => entry.set));

export interface Match { product: SealedProduct; editions: Edition[] }

const hasUnit = (edition: Edition, unit: Unit | null) => !unit || unit in edition.codes || (unit === "box" && "set" in edition.codes) || (unit === "display" && "box" in edition.codes);

/** Products every typed word fits. A word nothing explains ("commons", "SEC", "packs") means no match at all. */
export function findProducts(input: string): Match[] {
  const { words: all, unit, language, card } = readTyped(input);
  // "Booster box" is the box; "30 boosters" with no unit could be packs.
  const words = all.filter((word) => !SKIP.has(word) && !(unit && /^boosters?$/.test(word)));
  if (card || !words.length || LOOSE.test(plain(input))) return [];
  const matches: Match[] = [];
  for (const entry of INDEX) {
    // A deck is often named after a character, so "Zoro x4" is more likely a card.
    if (entry.deck && unit !== "deck" && unit !== "display" && !words.some((word) => word === entry.set || /^(starter|structure)$/.test(word))) continue;
    const fits = words.every((word) =>
      SETS.has(word) ? word === entry.set
      : JAPANESE.test(word) ? entry.product.editions.some((edition) => edition.japanese && plain(edition.japanese).includes(word)) || entry.words.some((own) => own.startsWith(word))
      : entry.set.startsWith(word) || entry.words.some((own) => own.startsWith(word)));
    if (!fits) continue;
    const editions = entry.product.editions.filter((edition) => (!language || edition.language === language) && hasUnit(edition, unit));
    if (editions.length) matches.push({ product: entry.product, editions });
  }
  return matches;
}

/** For a line already added: products it names by exact set code, with nothing else unexplained. */
export function namedProducts(text: string): Match[] {
  return readTyped(text).words.some((word) => SETS.has(word)) ? findProducts(text) : [];
}

/** The code for a tapped edition: the unit typed if there is one, otherwise the first listed. */
export function codeFor(edition: Edition, unit: Unit | null): string {
  if (unit && edition.codes[unit]) return edition.codes[unit];
  return Object.values(edition.codes)[0];
}

/** One line per non-empty line, in the sender's own words; tabs from a sheet become commas. */
export const ownLines = (text: string) =>
  text.split(/\r\n|\r|\n/).map((line) => line.trim().replace(/\s*\t\s*/g, ", ").replace(/\s+/g, " ")).filter(Boolean);

/* ---------- the email ---------- */

export function lineText(line: Line, today: string): string {
  if (line.kind === "text") return line.text;
  const entry = lookup(line.code);
  if (!entry) return line.code;
  const count = line.count.normalize("NFKC").trim();
  const word = unitWord(entry.unit, count);
  const amount = count ? `${count} ${word}` : `${word[0].toUpperCase()}${word.slice(1)}, number not given`;
  const due = entry.edition.date > today ? `, not out yet (due ${plainDate(entry.edition.date)})` : "";
  return `${amount}: ${productName(entry.product)}, ${LANGUAGES[entry.edition.language]}${due} [${line.code}]`;
}

const oneLine = (text: string) => text.replace(/\s+/g, " ").trim();

export interface Email { subject: string; body: string; link: string; whole: boolean }

export function writeEmail(draft: Draft, today: string): Email {
  const name = oneLine(draft.name) || "(business name)";
  const town = oneLine(draft.town) || "(town and country)";
  const note = draft.note.trim().replace(/\r\n|\r|\n/g, "\r\n");
  const count = draft.lines.length;
  const parts = [`Wholesale ${draft.side ? draft.side.toUpperCase() : "(NEED or HAVE)"}: ${name}, ${town}`];
  if (count) parts.push(`, ${count} ${count === 1 ? "line" : "lines"}${draft.file ? " and a file" : ""}`);
  else if (draft.file) parts.push(", a file");
  const opening = draft.side === "need" ? "We need:" : draft.side === "have" ? "We have, to sell to other businesses:" : "(We need, or we have):";

  const body = ["Hello Cambridge TCG,"];
  if (count) {
    body.push(opening, draft.lines.map((line, index) => `${index + 1}. ${lineText(line, today)}`).join("\r\n"));
    if (draft.file) body.push("A file with our list is attached.");
    if (note) body.push(`Also: ${note}`);
  } else if (draft.file) {
    body.push(draft.side === "need" ? "We need what is in the attached file." : draft.side === "have" ? "We have stock to sell to other businesses. Our list is attached." : "Our list is attached.");
    if (note) body.push(`Also: ${note}`);
  } else body.push(opening, note || "(your list)");
  body.push("Please ask us before you give our name to anyone.");
  body.push([name, town, oneLine(draft.site)].filter(Boolean).join("\r\n"));

  const subject = parts.join("");
  const text = body.join("\r\n\r\n");
  // Half an emoji would make encodeURIComponent throw, and the page with it.
  const encoded = (words: string) => encodeURIComponent(words.replace(/\p{Cs}/gu, ""));
  const link = (content: string) => `mailto:${EMAIL}?subject=${encoded(subject)}&body=${encoded(content)}`;
  const full = link(text);
  const whole = full.length <= LINK_LIMIT;
  return { subject, body: text, link: whole ? full : link("Please paste the copied text here."), whole };
}

/* ---------- the draft kept in this browser tab ---------- */

export const STORE_KEY = "ctcg.wholesale-email.v1";
export const FIELD_LIMITS = { name: 80, town: 60, site: 100, note: 1000, count: 20 } as const;

type Stored = Omit<Draft, "lines"> & { lines: ({ code: string; count: string; label: string } | { text: string })[] };

export function packDraft(draft: Draft, today: string): string {
  const stored: Stored = { ...draft, lines: draft.lines.map((line) => line.kind === "text" ? { text: line.text } : { code: line.code, count: line.count, label: lineText(line, today) }) };
  return JSON.stringify(stored);
}

/** Anything unreadable gives an empty draft; a code we no longer list comes back as the words it stood for. */
export function unpackDraft(raw: string | null): Draft {
  if (!raw) return EMPTY_DRAFT;
  try {
    const data = JSON.parse(raw) as Partial<Record<keyof Draft, unknown>>;
    const string = (value: unknown, limit: number) => (typeof value === "string" ? value.slice(0, limit) : "");
    const lines: Line[] = [];
    for (const item of Array.isArray(data.lines) ? data.lines.slice(0, LINE_LIMIT) : []) {
      const row = item as { code?: unknown; count?: unknown; label?: unknown; text?: unknown };
      const id = lines.length + 1;
      if (typeof row.code === "string" && lookup(row.code)) lines.push({ id, kind: "product", code: row.code, count: string(row.count, FIELD_LIMITS.count) });
      else { const text = string(row.text ?? row.label, Infinity); if (text) lines.push({ id, kind: "text", text }); }
    }
    return {
      side: data.side === "need" || data.side === "have" ? data.side : null,
      lines, file: data.file === true,
      name: string(data.name, FIELD_LIMITS.name), town: string(data.town, FIELD_LIMITS.town),
      site: string(data.site, FIELD_LIMITS.site), note: string(data.note, FIELD_LIMITS.note),
    };
  } catch {
    return EMPTY_DRAFT;
  }
}
