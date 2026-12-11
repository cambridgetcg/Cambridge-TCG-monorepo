import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fallbackInfographicContext } from "@/lib/infographics/catalog";
import type { UiLang } from "@/lib/lang-mode";

const requestState = vi.hoisted(() => ({
  cookies: {} as Record<string, string>,
  headers: {} as Record<string, string>,
}));

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      requestState.cookies[name] === undefined
        ? undefined
        : { value: requestState.cookies[name] },
  }),
  headers: async () => ({
    get: (name: string) => requestState.headers[name.toLowerCase()] ?? null,
  }),
}));
vi.mock("next/navigation", () => ({ usePathname: () => "/prices" }));
vi.mock("@/lib/auth", () => ({ auth: async () => null }));
vi.mock("@/lib/data-api/entitlements", () => ({
  DATA_API_PAST_DUE_GRACE_DAYS: 3,
  readAccountEntitlement: async () => ({ entitlement: { planId: "free" } }),
}));
vi.mock("@/lib/data-api/billing", () => ({
  findDataApiCustomer: async () => null,
  listOpenDataApiSubscriptions: async () => [],
  inspectDataApiBillingConfig: () => ({
    ok: true,
    config: {
      annualPrices: { collector: "price_yr1", pro: "price_yr2", business: "price_yr3" },
    },
  }),
}));
vi.mock("@/lib/wholesale/client", () => ({
  fetchGames: async () => [
    { code: "op", slug: "one-piece", name: "One Piece TCG", card_count: 42, image_url: null },
  ],
}));
vi.mock("@/lib/fx/rates", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/fx/rates")>();
  return {
    ...actual,
    fetchRates: async () => fallbackInfographicContext().fxRates,
  };
});
vi.mock("@/lib/fx/currency-server", () => ({ getDisplayCurrency: async () => "GBP" }));
vi.mock("@/lib/cards/gallery", () => ({ getGalleryPieces: async () => [] }));
vi.mock("@/lib/cards/artists", () => ({ getNamedHands: async () => [] }));
vi.mock("@/components/prices/member-browser", () => ({
  MemberPriceBrowser: () => <section aria-label="Member prices" />,
}));
vi.mock("@/components/CurrencySelector", () => ({
  CurrencySelector: () => <div>Currency selector</div>,
  RateTablePanel: () => <div>Rate table</div>,
  CurrencyWhyLink: () => <a href="/methodology/currency">Currency methodology</a>,
}));
vi.mock("@/lib/ui/Provenance", () => ({
  Provenance: ({ kind }: { kind: string }) => <span>Source: {kind}</span>,
}));
vi.mock("@/lib/ui", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/ui")>();
  return {
    ...actual,
    Provenance: ({ kind }: { kind: string }) => <span>Source: {kind}</span>,
  };
});

import PricesLandingPage from "@/app/prices/page";
import ToolsHubPage from "@/app/tools/page";
import InfographicsPage from "@/app/infographics/page";
import MediaArchivePage from "@/app/media/page";
import ServicesPage from "@/app/services/page";
import MembershipPage from "@/app/membership/page";
import AppearancePage from "@/app/appearance/page";
import PlayDrawOddsPage from "@/app/play/odds/page";
import Footer from "@/components/layout/Footer";
import { InfographicsStudio } from "@/components/infographics/InfographicsStudio";
import { ResultCardExportBar } from "@/components/tools/ResultCardExportBar";

beforeEach(() => {
  requestState.cookies = {};
  requestState.headers = {};
});

describe("Multilingual auto-detection & localized page rendering", () => {
  it("auto-detects Japanese on /prices from Accept-Language and allows explicit en cookie override", async () => {
    requestState.headers["accept-language"] = "ja-JP,ja;q=0.9,en;q=0.5";
    const jaHtml = renderToStaticMarkup(
      await PricesLandingPage({ searchParams: Promise.resolve({}) }),
    );
    expect(jaHtml).toContain('lang="ja"');
    expect(jaHtml).toContain("カード相場");
    expect(jaHtml).toContain("カードをさがす");
    expect(jaHtml).toContain("目録42件");

    requestState.cookies["lang-mode"] = "en";
    const enOverrideHtml = renderToStaticMarkup(
      await PricesLandingPage({ searchParams: Promise.resolve({}) }),
    );
    expect(enOverrideHtml).toContain('lang="en"');
    expect(enOverrideHtml).toContain("Card prices");
    expect(enOverrideHtml).toContain("42 catalog records");
  });

  it.each<[UiLang, string, string]>([
    ["en", "Tools for every seat at the table.", "Interactive Market Calculators"],
    ["ja", "テーブルのどの席にも、確かな計算道具を。", "対話型マーケット計算機"],
    ["zh-Hant", "為牌桌上的每個角色準備實用工具。", "互動市場計算機"],
    ["zh-Hans", "为牌桌上的每个角色准备实用工具。", "互动市场计算器"],
    ["es", "Herramientas para cada lugar en la mesa.", "Calculadoras interactivas de mercado"],
  ])("renders /tools in %s", async (lang, heading, sectionTitle) => {
    requestState.cookies["lang-mode"] = lang;
    const html = renderToStaticMarkup(await ToolsHubPage());
    expect(html).toContain(`lang="${lang}"`);
    expect(html).toContain(heading);
    expect(html).toContain(sectionTitle);
    expect(html).toContain('href="/market/pulse"');
    expect(html).toContain('href="/membership"');
    expect(html).toContain("stock-tool-sku-validator.webp");
  });

  it.each<[UiLang, string, string]>([
    ["en", "TCG Opening-Hand, Mulligan &amp; Prize Odds Calculator", "Download PNG"],
    ["ja", "TCG初手・マリガン・サイド落ち確率計算機", "PNGを保存"],
    ["zh-Hant", "TCG 起手、調度與獎賞卡機率計算機", "下載 PNG"],
    ["zh-Hans", "TCG 起手、调度与奖赏卡概率计算器", "下载 PNG"],
    ["es", "Calculadora de mano inicial, mulligan y premios TCG", "Descargar PNG"],
  ])("renders /play/odds in %s with DataPlatformCtaStrip and localized export bar", async (lang, heading, pngLabel) => {
    requestState.cookies["lang-mode"] = lang;
    const html = renderToStaticMarkup(await PlayDrawOddsPage());
    expect(html).toContain(`lang="${lang}"`);
    expect(html).toContain(heading);
    expect(html).toContain(pngLabel);
    expect(html).toContain('href="/market/pulse"');
    expect(html).toContain('href="/membership"');
  });

  it("localizes ResultCardExportBar controls across locales", () => {
    const spec = {
      filenameStem: "test",
      kicker: "TEST",
      title: "Test card",
      subtitle: "Sub",
      accentHex: "#5cd1ff",
      kpis: [{ label: "ODDS", value: "50%" }],
      rows: [{ label: "Boxes", value: "1" }],
      basisLine: "Snapshot 2026-12-11",
      routePath: "/tools/pull-odds",
    };
    const jaHtml = renderToStaticMarkup(
      <ResultCardExportBar spec={spec} copySummaryText="summary" uiLang="ja" />,
    );
    expect(jaHtml).toContain("PNGを保存");
    expect(jaHtml).toContain("SVGを保存");
    expect(jaHtml).toContain("テキストをコピー");
  });

  it.each<[UiLang, string, string]>([
    ["en", "TCG Infographics Studio", "Who Tells You The Odds?"],
    ["ja", "TCGインフォグラフィック工坊", "封入率を明かしているのはどこか"],
    ["zh-Hant", "TCG資訊圖表工坊", "誰把抽卡機率說清楚"],
    ["zh-Hans", "TCG信息图工坊", "哪些厂商公开了抽卡概率"],
    ["es", "Estudio de infografías TCG", "¿Quién dice las probabilidades?"],
  ])("renders /infographics and InfographicsStudio in %s", async (lang, pageTitle, chartTitle) => {
    requestState.cookies["lang-mode"] = lang;
    const html = renderToStaticMarkup(
      await InfographicsPage({ searchParams: Promise.resolve({}) }),
    );
    expect(html).toContain(pageTitle);
    expect(html).toContain(chartTitle);

    const studioHtml = renderToStaticMarkup(
      <InfographicsStudio context={fallbackInfographicContext()} uiLang={lang} />,
    );
    expect(studioHtml).toContain(chartTitle);
  });

  it.each<[UiLang, string, string]>([
    ["en", "TCG Media &amp; Art Vault", "The Collector Intelligence Desk"],
    ["ja", "TCGメディア・アート書庫", "コレクター相場デスク"],
    ["zh-Hant", "TCG媒體與藝術館藏", "藏家行情桌面"],
    ["zh-Hans", "TCG媒体与艺术馆藏", "卡友行情工作台"],
    ["es", "Archivo visual y de arte TCG", "El escritorio de inteligencia para coleccionistas"],
  ])("renders /media in %s using localized editorial media copy", async (lang, heading, artTitle) => {
    requestState.cookies["lang-mode"] = lang;
    const html = renderToStaticMarkup(await MediaArchivePage());
    expect(html).toContain(heading);
    expect(html).toContain(artTitle);
  });

  it.each<[UiLang, string]>([
    ["en", "Tools for your collection"],
    ["ja", "コレクションのための道具"],
    ["zh-Hant", "藏家與資料工具"],
    ["zh-Hans", "卡友与数据工具"],
    ["es", "Herramientas para tu colección"],
  ])("renders /services in %s", async (lang, title) => {
    requestState.cookies["lang-mode"] = lang;
    const html = renderToStaticMarkup(await ServicesPage());
    expect(html).toContain(`lang="${lang}"`);
    expect(html).toContain(title);
    expect(html).toContain("£7");
    expect(html).toContain("£19");
    expect(html).toContain("£79");
  });

  it.each<[UiLang, string]>([
    ["en", "Membership &amp; data plans"],
    ["ja", "メンバーシップとデータプラン"],
    ["zh-Hant", "會員與資料方案"],
    ["zh-Hans", "会员与数据方案"],
    ["es", "Membresía y planes de datos"],
  ])("renders /membership in %s while preserving GBP prices, VAT ID, and company entity", async (lang, title) => {
    requestState.cookies["lang-mode"] = lang;
    const html = renderToStaticMarkup(await MembershipPage({}));
    expect(html).toContain(`lang="${lang}"`);
    expect(html).toContain(title);
    expect(html).toContain("Cambridge TCG Limited");
    expect(html).toContain("GB 509919752");
    expect(html).toContain("£0");
    expect(html).toContain("£7");
    expect(html).toContain("£19");
    expect(html).toContain("£79");
    expect(html).toContain("£70");
    expect(html).toContain("£190");
    expect(html).toContain("£790");
    expect(html).toContain("25,000");
    expect(html).toContain("150,000");
    expect(html).toContain("0%");
    expect(html).toContain("ctcg.market-derived/v1");
    expect(html).toContain("/market/pulse");
  });

  it("renders /appearance with Auto (browser) detection and all supported locale links", async () => {
    requestState.headers["accept-language"] = "zh-HK,zh;q=0.9,en;q=0.7";
    const autoHtml = renderToStaticMarkup(await AppearancePage());
    expect(autoHtml).toContain('lang="zh-Hant"');
    expect(autoHtml).toContain("外觀與語言設定");
    expect(autoHtml).toContain("依瀏覽器語言自動偵測：繁體中文。");
    expect(autoHtml).toContain('/api/lang-mode?mode=auto&amp;back=/appearance');
    for (const code of ["en", "ja", "zh-Hant", "zh-Hans", "es"]) {
      expect(autoHtml).toContain(`/api/lang-mode?mode=${code}&amp;back=/appearance`);
    }

    requestState.cookies["lang-mode"] = "es";
    const savedHtml = renderToStaticMarkup(await AppearancePage());
    expect(savedHtml).toContain('lang="es"');
    expect(savedHtml).toContain("Apariencia");
    expect(savedHtml).toContain("Preferencia guardada en este dispositivo: Español.");
  });

  it("auto-detects Accept-Language in Footer when no cookie is set, and falls back to English for de/fr", async () => {
    requestState.headers["accept-language"] = "zh-CN,zh;q=0.9";
    const zhHtml = renderToStaticMarkup(await Footer());
    expect(zhHtml).toContain("行情、概率、画廊与开放标准。");
    expect(zhHtml).toContain("ArtCraft");
    expect(zhHtml).toContain('href="/blog/studio"');
    expect(zhHtml).not.toContain("/api/lang-mode?mode=auto");

    requestState.headers["accept-language"] = "de-DE,fr-FR;q=0.9";
    const fallbackHtml = renderToStaticMarkup(await Footer());
    expect(fallbackHtml).toContain("Prices, odds, media &amp; open specs.");
  });
});
