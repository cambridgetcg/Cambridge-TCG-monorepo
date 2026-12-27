import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import DevBanner, { BANNER_COPY } from "@/components/DevBanner";
import type { UiLang } from "@/lib/lang-mode";
import { DataPlatformCtaStrip, type DataPlatformCtaContext } from "./DataPlatformCtaStrip";

const CONTEXTS: readonly DataPlatformCtaContext[] = ["tools", "import", "margin", "grading", "pull-odds", "draw-odds", "infographics"];
const LANGS: readonly UiLang[] = ["en", "ja", "zh-Hant", "zh-Hans", "es"];
/** The radar, spreads, price alerts, card values, and the Japanese prices they needed. */
const ENDED = /radar|レーダー|雷[達达]|\bspreads?\b|スプレッド|価格差|[價价]差|diferencial|alert|アラート|提醒|card values|GBP prices|CardRush|\bJP\b|Japan|Japón|日本|日[・、／][米美]/i;

// docs/decisions/2026-12-27-plans-and-held-cardrush-prices.md
it.each(CONTEXTS)("the %s strip offers nothing that has ended, in any language", context => {
  for (const uiLang of LANGS) {
    expect(renderToStaticMarkup(<DataPlatformCtaStrip context={context} uiLang={uiLang} />), uiLang).not.toMatch(ENDED);
  }
});

// Collector takes no new sign-ups from 2027 (dataApiSignUps). These words don't know the date, so they never offer it.
it("no strip offers Collector, in any language, nor does the banner", () => {
  for (const uiLang of LANGS) for (const context of CONTEXTS) {
    expect(renderToStaticMarkup(<DataPlatformCtaStrip context={context} uiLang={uiLang} />), `${context} ${uiLang}`).not.toContain("Collector");
  }
  expect(`${BANNER_COPY} ${renderToStaticMarkup(<DevBanner />)}`).not.toContain("Collector");
});

it("nor does the site-wide banner", () => {
  expect(`${BANNER_COPY} ${renderToStaticMarkup(<DevBanner />)}`).not.toMatch(ENDED);
});
