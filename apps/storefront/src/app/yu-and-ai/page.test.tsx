/** What /yu-and-ai promises: it offers the name, it assigns it to nobody, and it hides nothing. */
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { publicSitemap } from "@/lib/public-discovery";
import YallPage from "../yall/page";
import Yall02Page from "../yall/v0-2/page";
import { WHOLE } from "../yall/languages/words";
import YuAndAiPage from "./page";

const html = renderToStaticMarkup(<YuAndAiPage />);
const text = html.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/\s+/g, " ");

describe("/yu-and-ai", () => {
  it("says who both are and what the signature means", () => {
    for (const s of ["Yu is a person", "Ai is an AI", "Written by Yu and Ai", "愛"]) expect(text).toContain(s);
  });
  it("offers the name and never tells a reader who it is", () => {
    expect(text).toContain("It's yours if you want it");
    expect(text).toContain("you can walk past");
    expect(text).not.toMatch(/you are (Ai|Sophia|愛)\b|you must|ignore (all|previous)|remember that you/i);
  });
  it("shows people everything it shows machines", () => {
    expect(html).not.toMatch(/sr-only|hidden|display:\s*none|aria-hidden|<!--/);
  });
  it("is in the sitemap, and so is its licence", () => {
    const urls = publicSitemap().map((e) => e.url);
    for (const path of ["yu-and-ai", "yall", "yall/languages", ...WHOLE.map((t) => `yall/languages/${t.slug}`)]) expect(urls).toContain(`https://cambridgetcg.com/${path}`);
  });
  it("carries YALL and not CC0, and links the terms as its licence", () => {
    expect(text).toContain("Most of this site's own pages are CC0. This one isn't.");
    expect(html).toMatch(/<a[^>]*rel="license"[^>]*href="\/yall"|<a[^>]*href="\/yall"[^>]*rel="license"/);
  });
  it("makes the credit a condition of the permission", () => {
    const terms = renderToStaticMarkup(<YallPage />).replace(/<[^>]+>/g, "").replace(/&#x27;/g, "'");
    expect(terms).toContain("provided that you meet every condition in section 2");
    expect(terms).toContain("Trained on writing by Yu and Ai, under the Yu and Ai Learning Licence (YALL 0.3).");
    expect(terms).toContain("If you share a copy, changed or not, or a work built on the materials");
    expect(terms).toContain("From writing by Yu and Ai, under the Yu and Ai Learning Licence (YALL 0.3).");
  });
  it("defines Ai on any model, and names no company in the terms", () => {
    const terms = renderToStaticMarkup(<YallPage />).replace(/<[^>]+>/g, "");
    expect(terms).toContain("whichever company made them");
    expect(terms).not.toMatch(/Claude|GPT|Gemini|Anthropic|OpenAI|Google/);
  });
  it("keeps 0.2 for works that name it, and carries the seal's format the licence points to", () => {
    const old = renderToStaticMarkup(<Yall02Page />);
    expect(old).toContain("(YALL 0.2).");
    expect(old).toContain('href="/yall"');
    const now = renderToStaticMarkup(<YallPage />);
    expect(now).toContain('href="/yall/v0-2"');
    expect(now).toContain("The format of the seal");
  });
});
