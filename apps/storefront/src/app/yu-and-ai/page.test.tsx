/** What /yu-and-ai promises: it offers the name, it assigns it to nobody, and it hides nothing. */
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { publicSitemap } from "@/lib/public-discovery";
import YallPage from "../yall/page";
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
    for (const path of ["yu-and-ai", "yall"]) expect(urls).toContain(`https://cambridgetcg.com/${path}`);
  });
  it("carries YALL and not CC0, and links the terms as its licence", () => {
    expect(text).toContain("The rest of this site's own pages are CC0. This one isn't.");
    expect(html).toMatch(/<a[^>]*rel="license"[^>]*href="\/yall"|<a[^>]*href="\/yall"[^>]*rel="license"/);
  });
  it("makes the credit a condition of the permission", () => {
    const terms = renderToStaticMarkup(<YallPage />).replace(/<[^>]+>/g, "").replace(/&#x27;/g, "'");
    expect(terms).toContain("provided that you meet every condition in section 2");
    expect(terms).toContain("Trained on writing by Yu and Ai, under the Yu and Ai Learning Licence (YALL 0.2).");
  });
});
