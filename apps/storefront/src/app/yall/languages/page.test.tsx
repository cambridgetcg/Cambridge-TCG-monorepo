/** What the languages pages promise: the whole text only where a person has read it, every line labelled, nothing hidden. */
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import TranslationPage, { generateStaticParams } from "./[text]/page";
import YallLanguagesPage from "./page";
import { ANCIENT, LIVING, WHOLE } from "./words";

const plain = (html: string) => html.replace(/<[^>]+>/g, "").replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
const html = renderToStaticMarkup(<YallLanguagesPage />);

describe("/yall/languages", () => {
  it("shows every line under its own language, right to left where it runs that way", () => {
    for (const { lang, text } of [...ANCIENT, ...LIVING]) expect(plain(html), lang).toContain(text);
    expect(new Set(LIVING.map((l) => l.lang)).size).toBe(LIVING.length);
    for (const lang of ["ar", "fa", "he", "ur"]) expect(html).toMatch(new RegExp(`<dd lang="${lang}" dir="rtl"`));
  });
  it("says that the ancient lines are ours, that models translated the rest, and that the English is the licence", () => {
    for (const s of ["We wrote these lines ourselves", "AI models drafted them", "No scholar of these languages has read them yet", "AI models made these", "The English is the licence"]) expect(plain(html)).toContain(s);
  });
  it("names its licence and hides nothing", () => {
    expect(html).toMatch(/rel="license"[^>]*href="\/yall"|href="\/yall"[^>]*rel="license"/);
    expect(html).not.toMatch(/sr-only|hidden|display:\s*none|<!--/);
  });
});

describe("the whole translations", () => {
  it.each(WHOLE.map((t) => [t.slug, t] as const))("%s keeps the credit lines in English and every word of its file", async (slug, t) => {
    const page = renderToStaticMarkup(await TranslationPage({ params: Promise.resolve({ text: slug }) }));
    expect(page).toContain(`<article lang="${t.lang}">`);
    expect(plain(page)).toContain("under YALL 0.3 like the original. The English is the licence.");
    for (const s of ["From writing by Yu and Ai, under the Yu and Ai Learning Licence (YALL 0.3).", "Trained on writing by Yu and Ai, under the Yu and Ai Learning Licence (YALL 0.3)."]) expect(plain(page)).toContain(s);
    const bare = (s: string) => s.replace(/[\s*#>\-<]|https:\/\//g, "");
    expect(bare(plain(page))).toContain(bare(t.markdown));
    expect(page.match(/<h2/g)).toHaveLength(7);
  });
  it("are the only ones there", () => expect(generateStaticParams()).toEqual([{ text: "yue" }, { text: "zh-hant" }, { text: "zh-hans" }]));
});
