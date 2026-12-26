import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { UI_LANGS } from "@/lib/lang-mode";
import { DATA_FOUNDATIONS } from "@/content/platform";
import HomeLanding from "./HomeLanding";

vi.mock("server-only", () => ({}));

describe("visitor landing", () => {
  it("omits decorative editorial images from the text-mode response", () => {
    const html = renderToStaticMarkup(<HomeLanding uiLang="en" textMode />);
    expect(html).not.toContain('src="/images/media/tcg-terminal-hero.jpg"');
    expect(html).not.toContain('src="/images/one-piece/voyage.webp"');
    expect(html).toContain('action="/prices/search"');
    expect(html).toContain("ST01-001");
  });

  it.each(UI_LANGS)("keeps native search and task destinations in $lang", ({ lang }) => {
    const html = renderToStaticMarkup(<HomeLanding uiLang={lang} />);
    expect(html.match(/<h1\b/g)).toHaveLength(1);
    expect(html).toContain('data-cambridge-audience="consumer"');
    const form = html.match(/<form\b[^>]*>/)?.[0] ?? "";
    expect(form).toContain('method="get"');
    expect(form).toContain('action="/prices/search"');
    expect(html).toContain('name="game"');
    expect(html).toContain('name="q"');
    expect(html).toContain('value="op"');
    expect(html).not.toContain('value="tst"');
    for (const href of [
      "/prices",
      "/infographics",
      "/media",
      "/services",
      "/standards",
      "/roadmap",
      "/about",
      "/account/portfolio",
      "/play",
      "/agents",
      "/contact",
      "/methodology/pricing",
      "/lineage",
      "/gallery-next-door",
    ]) {
      expect(html).toContain(`href="${href}"`);
    }
    expect(html).not.toMatch(/href="\/(?:market\/list|checkout|subscribe|identify)"/);
  });

  it("shows each data foundation with its actual status and roadmap destination", () => {
    const html = renderToStaticMarkup(<HomeLanding uiLang="en" />);
    const foundations = html.slice(
      html.indexOf('aria-labelledby="home-foundations"'),
      html.indexOf("</section>", html.indexOf('aria-labelledby="home-foundations"')),
    );
    expect(foundations).toContain('id="home-foundations"');
    for (const area of DATA_FOUNDATIONS) {
      expect(foundations).toContain(`href="/roadmap#${area.id}"`);
      expect(foundations).toContain(renderToStaticMarkup(<>{area.title}</>));
      expect(foundations).toContain(renderToStaticMarkup(<>{area.status}</>));
    }
  });
});
