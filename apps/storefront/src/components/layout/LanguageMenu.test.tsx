import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { UI_LANGS, UI_LANG_SHORT_LABELS } from "@/lib/lang-mode";
import { LanguageMenu } from "./LanguageMenu";
import Nav from "./Nav";

vi.mock("next/navigation", () => ({ usePathname: () => "/tools" }));
vi.mock("@/lib/ui", async () => await import("@/lib/ui/Icon"));

describe("LanguageMenu", () => {
  it.each(UI_LANGS)("renders the compact trigger badge and accessible label for $lang", ({ lang, label }) => {
    const html = renderToStaticMarkup(
      <LanguageMenu uiLang={lang} langSource="accept-language" />,
    );
    expect(html).toContain('id="desktop-language-trigger"');
    expect(html).toContain('aria-controls="nav-language-menu"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain(`<span lang="${lang}">${UI_LANG_SHORT_LABELS[lang]}</span>`);
    expect(html).toContain(label);
  });

  it("is mounted in the global Nav with the active UI language badge", () => {
    const html = renderToStaticMarkup(
      <Nav theme="midnight" uiLang="zh-Hant" langSource="accept-language" />,
    );
    expect(html).toContain('id="desktop-language-trigger"');
    expect(html).toContain('<span lang="zh-Hant">繁中</span>');
    expect(html).toContain('aria-label="主導覽"');
  });
});
