import Link from "next/link";
import Image from "next/image";
import type { ReactNode } from "react";
import { CONFIRMED_GAME_CODES, GAMES } from "@cambridge-tcg/sku";
import { tx, type Poly } from "@/lib/i18n";
import type { UiLang } from "@/lib/lang-mode";
import { Audience } from "@/lib/ui/Audience";
import { PageLayout } from "@/lib/ui/PageLayout";
import { DataFoundations } from "@/components/site/DataFoundations";
import { PLATFORM } from "@/content/platform";
import { EDITORIAL_ARTWORKS, editorialArtworkCopy } from "@/content/art/media";
import { BLOG_POSTS } from "@/content/blog/posts";
import { TopicIconBadge, type TopicIconKind } from "@/components/editorial/TopicIcons";
import {
  INFOGRAPHIC_CATALOG,
  fallbackInfographicContext,
  infographicCopy,
} from "@/lib/infographics/catalog";
import { renderInfographicSvg } from "@/lib/infographics/svg-renderer";
import type { InfographicLiveContext } from "@/lib/infographics/types";
import type { PublicTelemetrySnapshot } from "@/lib/prices/public-telemetry";
import { MarketTelemetryDesk } from "@/components/prices/MarketTelemetryDesk";
import CardFinderHero from "./CardFinderHero";
import OnePieceCards from "./OnePieceCards";
import HomeArtwork from "./HomeArtwork";

const SEARCH_GAMES = CONFIRMED_GAME_CODES.filter((code) => code !== "tst").map(
  (code) => ({ code, name: GAMES[code].name }),
);
const link = "text-accent underline underline-offset-4 hover:text-accent-strong";

const HOME_WORKBENCH_TOOLS: readonly {
  href: string;
  title: Poly;
  tag: Poly;
  detail: Poly;
  icon: TopicIconKind;
  tone: "accent" | "ok" | "warning" | "secondary";
}[] = [
  {
    href: "/tools/pull-odds",
    title: {
      en: "Pull-Rate & Box Odds",
      ja: "封入率・ボックス確率",
      "zh-Hant": "封入率與整盒機率",
      "zh-Hans": "封入率与整盒概率",
      es: "Probabilidades de sobres y cajas",
    },
    tag: {
      en: "13 Games",
      ja: "13タイトル",
      "zh-Hant": "13款遊戲",
      "zh-Hans": "13款游戏",
      es: "13 juegos",
    },
    detail: {
      en: "Binomial 50%/90% milestones & honest odds ranges.",
      ja: "50%・90%目安箱数と正直な確率幅を算出。",
      "zh-Hant": "50%/90% 盒數門檻與真實封入率區間。",
      "zh-Hans": "50%/90% 盒数节点与真实封入率区间。",
      es: "Hitos del 50%/90% y rangos honestos de probabilidad.",
    },
    icon: "odds",
    tone: "secondary",
  },
  {
    href: "/tools/import-calculator",
    title: {
      en: "Japan & US Import VAT",
      ja: "日米輸入コスト・VAT",
      "zh-Hant": "日美進口成本與 VAT",
      "zh-Hans": "日美进口成本与 VAT",
      es: "Importación e IVA Japón/EE. UU.",
    },
    tag: {
      en: "Live ECB FX",
      ja: "ECB為替連動",
      "zh-Hant": "即時 ECB 匯率",
      "zh-Hans": "实时 ECB 汇率",
      es: "BCE en vivo",
    },
    detail: {
      en: "Remambo proxy, EMS, £135 / €150 duty & 20% VAT.",
      ja: "Remambo代行、EMS、£135/€150関税基準と20% VAT。",
      "zh-Hant": "Remambo 代購、EMS、£135 / €150 關稅門檻與 20% VAT。",
      "zh-Hans": "Remambo 代购、EMS、£135 / €150 关税阈值与 20% VAT。",
      es: "Proxy Remambo, EMS, umbrales £135/€150 y 20% de IVA.",
    },
    icon: "import",
    tone: "accent",
  },
  {
    href: "/tools/seller-margin",
    title: {
      en: "Seller Fees & Buylist",
      ja: "販売手数料・買取査定",
      "zh-Hant": "賣家手續費與收卡台",
      "zh-Hans": "卖家手续费与收卡台",
      es: "Comisiones de venta y compra",
    },
    tag: {
      en: "7 Channels",
      ja: "7販路対応",
      "zh-Hant": "7大管道",
      "zh-Hans": "7大渠道",
      es: "7 canales",
    },
    detail: {
      en: "Cardmarket €100 cap, eBay, Whatnot & show desk.",
      ja: "Cardmarket上限€100、eBay、Whatnot、即売会査定。",
      "zh-Hant": "Cardmarket €100 封頂、eBay、Whatnot 與展場收卡。",
      "zh-Hans": "Cardmarket €100 封顶、eBay、Whatnot 与卡展收卡。",
      es: "Tope €100 en Cardmarket, eBay, Whatnot y mesa de eventos.",
    },
    icon: "margin",
    tone: "ok",
  },
  {
    href: "/tools/grading-roi",
    title: {
      en: "Grading Breakeven EV",
      ja: "鑑定損益分岐・期待値",
      "zh-Hant": "評級損益平衡期望值",
      "zh-Hans": "评级盈亏平衡期望值",
      es: "Equilibrio y EV de calificación",
    },
    tag: {
      en: "CGC UK · PSA",
      ja: "CGC UK・PSA",
      "zh-Hant": "CGC UK・PSA",
      "zh-Hans": "CGC UK · PSA",
      es: "CGC UK · PSA",
    },
    detail: {
      en: "Exact Gem-10 hit rate needed to beat raw today.",
      ja: "素体売却を上回るための10評価率を逆算。",
      "zh-Hant": "反推評級超越今日裸賣所需的精確 10 分率。",
      "zh-Hans": "反推评级跑赢今日裸卖所需的精确 10 分率。",
      es: "Tasa exacta de nota 10 necesaria para superar la venta en crudo.",
    },
    icon: "grading",
    tone: "warning",
  },
  {
    href: "/play/odds",
    title: {
      en: "Deck & Mulligan Odds",
      ja: "初手・マリガン確率",
      "zh-Hant": "牌組與調度機率",
      "zh-Hans": "卡组与调度概率",
      es: "Probabilidades de mazo y mulligan",
    },
    tag: {
      en: "Hypergeometric",
      ja: "超幾何分布",
      "zh-Hant": "超幾何分布",
      "zh-Hans": "超几何分布",
      es: "Hipergeométrica",
    },
    detail: {
      en: "One Piece redraw, Pokémon 6-prize & 2-card combos.",
      ja: "One Piece引き直し、Pokémonサイド落ち、2枚コンボ。",
      "zh-Hant": "One Piece 重抽、Pokémon 6 張獎賞卡與雙卡連段。",
      "zh-Hans": "One Piece 重抽、Pokémon 6 张奖赏卡与双卡组合。",
      es: "Redraw de One Piece, 6 premios Pokémon y combos de 2 cartas.",
    },
    icon: "deck",
    tone: "accent",
  },
];

function svgDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/**
 * Dark-first Tech Terminal + Visual Media Vault homepage.
 * Native GET card search stays first in document order; telemetry,
 * exportable infographics, credited card art, and open-source foundations follow.
 */
export default function HomeLanding({
  uiLang,
  provenance,
  textMode = false,
  telemetry,
  infographicContext,
}: {
  uiLang: UiLang;
  provenance?: ReactNode;
  textMode?: boolean;
  telemetry?: PublicTelemetrySnapshot;
  infographicContext?: InfographicLiveContext;
}) {
  const ctx = infographicContext ?? fallbackInfographicContext();
  const heroArt = EDITORIAL_ARTWORKS[0];
  const heroArtCopy = editorialArtworkCopy(heroArt, uiLang);
  const spotlightArts = EDITORIAL_ARTWORKS.slice(1, 3);
  const featuredInfographics = INFOGRAPHIC_CATALOG.filter((item) => item.featured);

  const fx = telemetry?.fxRates?.rates ? telemetry.fxRates : ctx.fxRates;
  const totalCards = telemetry?.totalObservedCards ?? 0;

  return (
    <PageLayout width="wide" className="space-y-12 sm:space-y-16">
      <Audience kind="consumer" contexts={["home", "collector", "player"]} />

      {/* Top Live Telemetry Strip */}
      <div
        aria-label={tx(
          {
            en: "Live platform telemetry",
            ja: "リアルタイム指標",
            "zh-Hant": "即時行情指標",
            "zh-Hans": "实时行情数据",
            es: "Telemetría en vivo",
          },
          uiLang,
        )}
        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-subtle bg-surface px-4 py-2.5 font-mono text-xs"
      >
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-ink-muted">
          <span className="inline-flex items-center gap-2 font-semibold text-accent">
            <span aria-hidden="true" className="h-2 w-2 rounded-full bg-ok" />
            {tx(
              {
                en: "CAMBRIDGE TCG · LIVE TERMINAL",
                ja: "CAMBRIDGE TCG・ライブ端末",
                "zh-Hant": "CAMBRIDGE TCG・即時終端",
                "zh-Hans": "CAMBRIDGE TCG · 实时终端",
                es: "CAMBRIDGE TCG · TERMINAL EN VIVO",
              },
              uiLang,
            )}
          </span>
          <span className="tech-tabular">
            £1 → ¥{Math.round(fx.rates.JPY)} · ${fx.rates.USD.toFixed(2)} · €{fx.rates.EUR.toFixed(2)}
          </span>
          {totalCards > 0 && (
            <span className="tech-tabular text-ink">
              {totalCards.toLocaleString("en-GB")}{" "}
              {tx(
                {
                  en: "observed catalog rows",
                  ja: "件の収録レコード",
                  "zh-Hant": "筆已收錄目錄紀錄",
                  "zh-Hans": "条已收录目录记录",
                  es: "registros de catálogo observados",
                },
                uiLang,
              )}
            </span>
          )}
          <span>
            {tx(
              {
                en: "13-game odds dossier",
                ja: "13タイトルの封入率まとめ",
                "zh-Hant": "13款遊戲抽卡機率檔案",
                "zh-Hans": "13款游戏抽卡概率档案",
                es: "informe de probabilidades en 13 juegos",
              },
              uiLang,
            )}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <Link href="/tools" prefetch={false} className={link}>
            {tx(
              {
                en: "Market Tools →",
                ja: "市場ツール →",
                "zh-Hant": "市場工具 →",
                "zh-Hans": "市场工具 →",
                es: "Herramientas →",
              },
              uiLang,
            )}
          </Link>
          <Link href="/blog" prefetch={false} className={link}>
            {tx(
              {
                en: "Playbooks →",
                ja: "ガイド記事 →",
                "zh-Hant": "實戰指南 →",
                "zh-Hans": "实战指南 →",
                es: "Guías →",
              },
              uiLang,
            )}
          </Link>
          <Link href="/infographics" prefetch={false} className={link}>
            {tx(
              {
                en: "Infographics Studio →",
                ja: "インフォグラフィック →",
                "zh-Hant": "資訊圖表工坊 →",
                "zh-Hans": "信息图工坊 →",
                es: "Estudio de infografías →",
              },
              uiLang,
            )}
          </Link>
          <Link href="/media" prefetch={false} className={link}>
            {tx(
              {
                en: "Media Vault →",
                ja: "メディア書庫 →",
                "zh-Hant": "媒體館藏 →",
                "zh-Hans": "媒体馆藏 →",
                es: "Archivo visual →",
              },
              uiLang,
            )}
          </Link>
        </div>
      </div>

      {/* Hero: Search First + Bespoke Obsidian TCG Desk Artwork */}
      <section
        aria-label={tx(
          {
            en: "Trading card intelligence terminal",
            ja: "トレーディングカード情報デスク",
            "zh-Hant": "集換式卡牌行情桌面",
            "zh-Hans": "集换式卡牌行情工作台",
            es: "Terminal de inteligencia de cartas",
          },
          uiLang,
        )}
        className="tech-hero-glow tech-grid-bg relative overflow-hidden rounded-2xl border border-border-subtle"
      >
        <div className="grid gap-8 p-5 sm:p-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.95fr)] lg:items-center lg:p-10">
          <div className="min-w-0 space-y-6">
            <header>
              <p className="inline-flex items-center gap-2 rounded-full border border-accent/40 bg-accent-wash px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-accent">
                {tx(
                  {
                    en: "Prices · Infographics · Card Art · Open Specs",
                    ja: "相場・インフォグラフィック・カードアート・共通仕様",
                    "zh-Hant": "行情・資訊圖表・卡片藝術・開放標準",
                    "zh-Hans": "行情 · 信息图 · 卡牌艺术 · 开放标准",
                    es: "Precios · Infografías · Arte · Estándares abiertos",
                  },
                  uiLang,
                )}
              </p>
              <h1 className="brand-editorial mt-5 text-[clamp(2.15rem,4.4vw,3.85rem)] leading-[1.03] tracking-[-0.04em] text-ink">
                {tx(
                  {
                    en: "Trading card intelligence.",
                    ja: "カード相場と記録を、",
                    "zh-Hant": "集換式卡牌行情與紀錄，",
                    "zh-Hans": "集换式卡牌行情与记录，",
                    es: "Inteligencia de cartas.",
                  },
                  uiLang,
                )}
                <br />
                <span className="text-accent">
                  {tx(
                    {
                      en: "Built in the open.",
                      ja: "開かれたかたちで。",
                      "zh-Hant": "公開透明地建構。",
                      "zh-Hans": "在明处构建。",
                      es: "Construida en abierto.",
                    },
                    uiLang,
                  )}
                </span>
              </h1>
              <p className="mt-4 max-w-xl text-base leading-7 text-ink-muted">
                {tx(
                  {
                    en: "Cross-market trading card price telemetry, exportable data infographics, verified booster pull odds, and credited card artwork — built on open SKU standards in Cambridge, UK.",
                    ja: "地域をまたぐ相場指標、書き出せるインフォグラフィック、裏付けのある封入率まとめ、出典明記のカードアート。英国ケンブリッジから、共通SKU仕様のうえに組み立てています。",
                    "zh-Hant": "跨區卡牌行情指標、可匯出資料圖表、經核對的補充包封入率，以及署名卡片藝術。建基於開放SKU標準，來自英國劍橋。",
                    "zh-Hans": "跨市场卡牌行情数据、可导出信息图、经核对的补充包概率，以及署名卡牌画作。基于开放SKU标准，来自英国剑桥。",
                    es: "Telemetría de precios entre mercados, infografías exportables, probabilidades verificadas de sobres y arte acreditado sobre estándares abiertos de SKU desde Cambridge, Reino Unido.",
                  },
                  uiLang,
                )}
              </p>
            </header>

            <div id="find-a-card" className="scroll-mt-24">
              <CardFinderHero games={SEARCH_GAMES} uiLang={uiLang} />
              <div className="mt-3.5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs leading-6 text-ink-muted">
                <Link href="/guides/read-a-card" prefetch={false} className={link}>
                  {tx(
                    {
                      en: "Where is the card number?",
                      ja: "カード番号はどこに書いてありますか",
                      "zh-Hant": "卡號印在哪裡",
                      "zh-Hans": "卡牌编号印在哪里",
                      es: "¿Dónde está el número de carta?",
                    },
                    uiLang,
                  )}
                </Link>
                <Link href="/methodology/pricing" prefetch={false} className={link}>
                  {tx(
                    {
                      en: "About the prices",
                      ja: "相場の見方",
                      "zh-Hant": "關於這些價格",
                      "zh-Hans": "关于这些价格",
                      es: "Sobre los precios",
                    },
                    uiLang,
                  )}
                </Link>
                {provenance && (
                  <details>
                    <summary className="cursor-pointer">
                      {tx(
                        {
                          en: "Search coverage",
                          ja: "検索できる範囲",
                          "zh-Hant": "搜尋範圍",
                          "zh-Hans": "搜索范围",
                          es: "Cobertura de búsqueda",
                        },
                        uiLang,
                      )}
                    </summary>
                    <p className="mt-2 max-w-sm leading-6">
                      {tx(
                        {
                          en: "Games come from the catalog registry; results show available records.",
                          ja: "対象ゲームは目録レジストリから読み込んでおり、収録済みのレコードを表示します。",
                          "zh-Hant": "遊戲清單來自目錄註冊表，結果只顯示現有紀錄。",
                          "zh-Hans": "游戏列表来自目录注册表，结果仅显示现有记录。",
                          es: "Los juegos provienen del registro del catálogo; los resultados muestran los registros disponibles.",
                        },
                        uiLang,
                      )}{" "}
                      {provenance}
                    </p>
                  </details>
                )}
              </div>
            </div>

            <nav
              aria-label={tx(
                {
                  en: "Primary destinations",
                  ja: "主な入口",
                  "zh-Hant": "主要入口",
                  "zh-Hans": "主要入口",
                  es: "Destinos principales",
                },
                uiLang,
              )}
              className="flex flex-wrap gap-2.5 border-t border-border-subtle pt-5 text-xs font-semibold"
            >
              <Link
                href="/prices"
                prefetch={false}
                className="inline-flex min-h-11 items-center rounded-lg bg-highlight px-4 py-2 text-ink-on-highlight transition hover:opacity-90"
              >
                {tx(
                  {
                    en: "Open price desk →",
                    ja: "相場デスクへ →",
                    "zh-Hant": "打開行情桌面 →",
                    "zh-Hans": "打开行情工作台 →",
                    es: "Abrir mesa de precios →",
                  },
                  uiLang,
                )}
              </Link>
              <Link
                href="/tools"
                prefetch={false}
                className="inline-flex min-h-11 items-center rounded-lg border border-border-strong bg-surface-elevated px-4 py-2 text-ink transition hover:border-accent hover:text-accent"
              >
                {tx(
                  {
                    en: "Market tools (5) →",
                    ja: "市場ツール（5種） →",
                    "zh-Hant": "市場工具（5款） →",
                    "zh-Hans": "市场工具（5款） →",
                    es: "Herramientas (5) →",
                  },
                  uiLang,
                )}
              </Link>
              <Link
                href="/infographics"
                prefetch={false}
                className="inline-flex min-h-11 items-center rounded-lg border border-border-subtle bg-page px-4 py-2 text-ink-muted transition hover:border-accent hover:text-ink"
              >
                {tx(
                  {
                    en: "Infographics Studio →",
                    ja: "インフォグラフィック →",
                    "zh-Hant": "資訊圖表工坊 →",
                    "zh-Hans": "信息图工坊 →",
                    es: "Estudio de infografías →",
                  },
                  uiLang,
                )}
              </Link>
              <Link
                href="/blog"
                prefetch={false}
                className="inline-flex min-h-11 items-center rounded-lg border border-border-subtle bg-page px-4 py-2 text-ink-muted transition hover:border-accent hover:text-ink"
              >
                {tx(
                  {
                    en: "Playbooks →",
                    ja: "プレイブック →",
                    "zh-Hant": "實戰指南 →",
                    "zh-Hans": "实战指南 →",
                    es: "Guías prácticas →",
                  },
                  uiLang,
                )}
              </Link>
              <Link
                href="/play"
                prefetch={false}
                className="inline-flex min-h-11 items-center rounded-lg border border-border-subtle bg-page px-4 py-2 text-ink-muted transition hover:border-accent hover:text-ink"
              >
                {tx(
                  {
                    en: "Learn & play →",
                    ja: "ルールと遊ぶ →",
                    "zh-Hant": "學習與對戰 →",
                    "zh-Hans": "学习与游玩 →",
                    es: "Aprender y jugar →",
                  },
                  uiLang,
                )}
              </Link>
              <Link
                href="/play"
                prefetch={false}
                className="inline-flex min-h-11 items-center rounded-lg border border-border-subtle bg-page px-4 py-2 text-ink-muted transition hover:border-accent hover:text-ink"
              >
                Play &amp; odds →
              </Link>
            </nav>
          </div>

          {!textMode && (
            <div className="brand-decoration flex flex-col gap-3">
              <div className="relative overflow-hidden rounded-xl border border-border-strong bg-page">
                <Image
                  src={heroArt.src}
                  width={heroArt.width}
                  height={heroArt.height}
                  alt={heroArt.alt}
                  priority
                  sizes="(max-width: 1023px) 100vw, 45vw"
                  className="h-auto w-full object-cover"
                />
                <div className="grid grid-cols-3 gap-px border-t border-border-subtle bg-border-subtle font-mono text-xs">
                  <div className="bg-surface px-3 py-2.5">
                    <p className="text-[10px] uppercase text-ink-faint">FX · JP</p>
                    <p className="tech-tabular mt-0.5 font-semibold text-warning">
                      ¥{Math.round(fx.rates.JPY)}/£
                    </p>
                  </div>
                  <div className="bg-surface px-3 py-2.5">
                    <p className="text-[10px] uppercase text-ink-faint">FX · US</p>
                    <p className="tech-tabular mt-0.5 font-semibold text-ok">
                      ${fx.rates.USD.toFixed(2)}/£
                    </p>
                  </div>
                  <div className="bg-surface px-3 py-2.5">
                    <p className="text-[10px] uppercase text-ink-faint">
                      {tx(
                        {
                          en: "EXPORTS",
                          ja: "書き出し",
                          "zh-Hant": "匯出圖表",
                          "zh-Hans": "导出图表",
                          es: "EXPORTABLES",
                        },
                        uiLang,
                      )}
                    </p>
                    <p className="tech-tabular mt-0.5 font-semibold text-accent">
                      {INFOGRAPHIC_CATALOG.length} PNG/SVG
                    </p>
                  </div>
                </div>
              </div>
              <p className="font-mono text-[11px] leading-5 text-ink-faint">
                {heroArtCopy.credit}.{" "}
                <Link href="/legal/card-images" prefetch={false} className={link}>
                  {tx(
                    {
                      en: "Media & image rights",
                      ja: "画像と権利について",
                      "zh-Hant": "媒體與圖像版權",
                      "zh-Hans": "媒体与图像版权",
                      es: "Derechos de medios e imágenes",
                    },
                    uiLang,
                  )}
                </Link>
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Panoramic ArtCraft Pipeline + Public Market Telemetry */}
      {!textMode && (
        <figure className="brand-decoration overflow-hidden rounded-2xl border border-border-subtle bg-[#080C12]">
          <Image
            src="/images/stock/home-market-corridor.webp"
            width={1600}
            height={380}
            alt="Cambridge TCG 4-stage cross-market pipeline: regional JP, EU, and US sources mapped through CTCG-SKU-v1 and live ECB FX into open derived GBP telemetry."
            sizes="(max-width: 1280px) 100vw, 1280px"
            className="h-auto w-full object-contain"
          />
        </figure>
      )}
      {telemetry && <MarketTelemetryDesk telemetry={telemetry} compact uiLang={uiLang} />}

      {/* Interactive Market Workbench Strip (/tools bridge) */}
      <section aria-labelledby="home-tools-heading" className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-t border-border-strong pt-7">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-accent">
              {tx(
                {
                  en: "BROWSER-LOCAL TCG WORKBENCH · ZERO LOGIN · 16:9 EXPORTS",
                  ja: "ブラウザ完結TCGワークベンチ・ログイン不要・16:9書き出し",
                  "zh-Hant": "瀏覽器本機 TCG 工具台・免登入・16:9 匯出",
                  "zh-Hans": "浏览器本地 TCG 工具台 · 免登录 · 16:9 导出",
                  es: "BANCO DE HERRAMIENTAS LOCAL · SIN CUENTA · EXPORTACIÓN 16:9",
                },
                uiLang,
              )}
            </p>
            <h2
              id="home-tools-heading"
              className="brand-editorial mt-2 text-2xl tracking-[-0.03em] text-ink sm:text-3xl"
            >
              {tx(
                {
                  en: "Five math-first calculators for collectors, sellers & players",
                  ja: "コレクター・出品者・プレイヤーのための5つの計算ツール",
                  "zh-Hant": "面向藏家、賣家與玩家的五款數學優先計算機",
                  "zh-Hans": "面向藏家、卖家与玩家的五款数学优先计算器",
                  es: "Cinco calculadoras matemáticas para coleccionistas, vendedores y jugadores",
                },
                uiLang,
              )}
            </h2>
            <p className="mt-2 text-sm leading-6 text-ink-muted">
              {tx(
                {
                  en: "Check real binomial pull odds, UK/EU £135 import VAT, 7-channel seller margins, PSA vs CGC UK grading breakeven, and game-exact mulligan math directly in your browser.",
                  ja: "二項分布の封入率、英国・EUの£135輸入VAT、7販路の販売収支、PSA対CGC UKの鑑定損益分岐、各タイトルの厳密なマリガン確率をブラウザ内で計算できます。",
                  "zh-Hant": "直接在瀏覽器核算真實二項封入率、英歐 £135 進口 VAT、7 大管道賣家利潤、PSA 對比 CGC UK 評級損益點與各遊戲精確調度機率。",
                  "zh-Hans": "直接在浏览器核算真实二项封入率、英欧 £135 进口 VAT、7 大渠道卖家利润、PSA 对比 CGC UK 评级保本点与各游戏精确调度概率。",
                  es: "Calcula en tu navegador probabilidades binomiales de sobres, IVA de importación UK/UE (£135), márgenes en 7 canales, equilibrio PSA vs CGC UK y matemáticas exactas de mulligan.",
                },
                uiLang,
              )}
            </p>
          </div>
          <Link
            href="/tools"
            prefetch={false}
            className="inline-flex min-h-11 items-center rounded-lg bg-highlight px-4 py-2 text-sm font-semibold text-ink-on-highlight transition hover:opacity-90"
          >
            {tx(
              {
                en: "Open all tools →",
                ja: "すべてのツールを開く →",
                "zh-Hant": "打開全部工具 →",
                "zh-Hans": "打开全部工具 →",
                es: "Abrir todas las herramientas →",
              },
              uiLang,
            )}
          </Link>
        </div>

        {!textMode && (
          <figure className="brand-decoration overflow-hidden rounded-2xl border border-border-subtle bg-[#080C12]">
            <Image
              src="/images/stock/home-workbench-tools.webp"
              width={1400}
              height={400}
              alt="Overview of Cambridge TCG's 5 browser-local trading card calculators: Pull Odds, Japan Import VAT, Seller Margin, Grading ROI, and Deck Mulligan Math."
              sizes="(max-width: 1280px) 100vw, 1280px"
              className="h-auto w-full object-contain"
            />
          </figure>
        )}

        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,14.25rem),1fr))] gap-4">
          {HOME_WORKBENCH_TOOLS.map((tool) => (
            <Link
              key={tool.href}
              href={tool.href}
              prefetch={false}
              className="tech-card-frame group flex flex-col rounded-xl p-4 transition-colors hover:border-accent"
            >
              <div className="flex items-center justify-between gap-2">
                <TopicIconBadge kind={tool.icon} tone={tool.tone} />
                <span className="rounded-full border border-border-subtle bg-page px-2 py-0.5 font-mono text-[10px] text-ink-muted">
                  {tx(tool.tag, uiLang)}
                </span>
              </div>
              <h3 className="mt-3 text-sm font-semibold text-ink transition-colors group-hover:text-accent">
                {tx(tool.title, uiLang)}
              </h3>
              <p className="mt-1.5 text-xs leading-5 text-ink-muted">{tx(tool.detail, uiLang)}</p>
              <span className="mt-auto pt-3 font-mono text-[11px] font-semibold text-accent">
                {tx(
                  {
                    en: "Launch ↗",
                    ja: "開く ↗",
                    "zh-Hant": "開啟 ↗",
                    "zh-Hans": "打开 ↗",
                    es: "Abrir ↗",
                  },
                  uiLang,
                )}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Interactive Infographics Spotlight */}
      <section aria-labelledby="home-infographics-heading" className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-t border-border-strong pt-7">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-accent">
              {tx(
                {
                  en: "INFOGRAPHICS CONTENT STUDIO · 16:9 · 4:5 · 9:16",
                  ja: "インフォグラフィック工坊・16:9・4:5・9:16",
                  "zh-Hant": "資訊圖表工坊・16:9・4:5・9:16",
                  "zh-Hans": "信息图工坊 · 16:9 · 4:5 · 9:16",
                  es: "ESTUDIO DE INFOGRAFÍAS · 16:9 · 4:5 · 9:16",
                },
                uiLang,
              )}
            </p>
            <h2
              id="home-infographics-heading"
              className="brand-editorial mt-2 text-2xl tracking-[-0.03em] text-ink sm:text-3xl"
            >
              {tx(
                {
                  en: "Data-backed TCG infographics, ready to share",
                  ja: "根拠あるTCGインフォグラフィックを、そのまま共有",
                  "zh-Hant": "有據可查的TCG資訊圖表，隨時匯出分享",
                  "zh-Hans": "有据可查的TCG信息图，随时导出分享",
                  es: "Infografías TCG respaldadas por datos, listas para compartir",
                },
                uiLang,
              )}
            </h2>
            <p className="mt-2 text-sm leading-6 text-ink-muted">
              {tx(
                {
                  en: "Generated directly from Cambridge TCG's verified 13-game pull-rate dossier, live ECB FX rates, and universal SKU catalog. Customize aspect ratios and download crisp PNG or SVG.",
                  ja: "13タイトルの封入率まとめ、ECB為替レート、共通SKU目録から直接生成しています。縦横比を選んで、PNGやSVGで書き出せます。",
                  "zh-Hant": "直接由Cambridge TCG的13款遊戲封入率檔案、即時ECB匯率與共通SKU目錄生成。可自訂比例並下載清晰PNG或SVG。",
                  "zh-Hans": "直接由Cambridge TCG的13款游戏概率档案、实时ECB汇率与通用SKU目录生成。可切换比例并下载高清PNG或SVG。",
                  es: "Generadas a partir del informe de probabilidades en 13 juegos, tipos de cambio del BCE en vivo y catálogo universal de SKU. Ajusta el formato y descarga PNG o SVG.",
                },
                uiLang,
              )}
            </p>
          </div>
          <Link
            href="/infographics"
            prefetch={false}
            className="inline-flex min-h-11 items-center rounded-lg bg-highlight px-4 py-2 text-sm font-semibold text-ink-on-highlight transition hover:opacity-90"
          >
            {tx(
              {
                en: `Launch full studio (${INFOGRAPHIC_CATALOG.length}) →`,
                ja: `スタジオを開く（${INFOGRAPHIC_CATALOG.length}種） →`,
                "zh-Hant": `打開完整工坊（${INFOGRAPHIC_CATALOG.length}款） →`,
                "zh-Hans": `打开完整工坊（${INFOGRAPHIC_CATALOG.length}款） →`,
                es: `Abrir estudio completo (${INFOGRAPHIC_CATALOG.length}) →`,
              },
              uiLang,
            )}
          </Link>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {featuredInfographics.map((item) => {
            const copy = infographicCopy(item, uiLang);
            const previewUrl = svgDataUrl(
              renderInfographicSvg(item.slug, "16x9", "dark", ctx),
            );
            return (
              <article
                key={item.slug}
                className="tech-card-frame flex flex-col overflow-hidden rounded-xl"
              >
                {!textMode && (
                  <Link
                    href={`/infographics?slug=${item.slug}`}
                    prefetch={false}
                    className="block border-b border-border-subtle bg-page p-2.5"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- inline data:image/svg+xml infographic preview rendered from renderInfographicSvg */}
                    <img
                      src={previewUrl}
                      alt={`${copy.title} — data infographic preview`}
                      width={1600}
                      height={900}
                      loading="lazy"
                      className="h-auto w-full rounded border border-border-subtle"
                    />
                  </Link>
                )}
                <div className="flex flex-1 flex-col p-5">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-accent">
                    {copy.categoryLabel}
                  </span>
                  <h3 className="mt-1.5 text-lg font-semibold text-ink">{copy.title}</h3>
                  <p className="mt-1.5 text-sm leading-6 text-ink-muted">{copy.subtitle}</p>
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-4 text-xs font-semibold">
                    <Link
                      href={`/infographics?slug=${item.slug}`}
                      prefetch={false}
                      className={link}
                    >
                      {tx(
                        {
                          en: "Customize in Studio →",
                          ja: "スタジオで調整 →",
                          "zh-Hant": "在工坊自訂 →",
                          "zh-Hans": "在工坊调整 →",
                          es: "Personalizar en el estudio →",
                        },
                        uiLang,
                      )}
                    </Link>
                    <div className="flex items-center gap-3 font-mono">
                      <a
                        href={`/api/infographics/${item.slug}?format=png&aspect=16x9&theme=dark&download=1`}
                        className="text-ink hover:text-accent"
                      >
                        PNG ↓
                      </a>
                      <a
                        href={`/api/infographics/${item.slug}?format=svg&aspect=16x9&theme=dark&download=1`}
                        className="text-ink-muted hover:text-ink"
                      >
                        SVG ↓
                      </a>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Credited Card Specimens */}
      <OnePieceCards uiLang={uiLang} />

      {/* Media, Card Anatomy & Printmaking Art Vault */}
      <section aria-labelledby="home-art-vault-heading" className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-t border-border-strong pt-7">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-secondary">
              {tx(
                {
                  en: "MEDIA & ART VAULT · CARD CRAFT TO WOODBLOCK LINEAGE",
                  ja: "メディア・アート書庫・印刷技法から浮世絵の系譜へ",
                  "zh-Hant": "媒體與藝術館藏・卡片工藝至木版脈絡",
                  "zh-Hans": "媒体与艺术馆藏 · 卡牌工艺到木版脉络",
                  es: "ARCHIVO VISUAL Y DE ARTE · DEL OFICIO DE LA CARTA AL GRABADO",
                },
                uiLang,
              )}
            </p>
            <h2
              id="home-art-vault-heading"
              className="brand-editorial mt-2 text-2xl tracking-[-0.03em] text-ink sm:text-3xl"
            >
              {tx(
                {
                  en: "Artwork, foil layers & printmaking history",
                  ja: "アートワーク、箔の層、木版画の来た道",
                  "zh-Hant": "原創圖版、閃膜結構與版畫脈絡",
                  "zh-Hans": "原创图版、闪膜结构与版画脉络",
                  es: "Arte, capas foil e historia de la imprenta",
                },
                uiLang,
              )}
            </h2>
            <p className="mt-2 text-sm leading-6 text-ink-muted">
              {tx(
                {
                  en: "Original technical illustrations, credited card samples, named illustrators, and public-domain Japanese woodblocks side by side.",
                  ja: "オリジナルの構造図版、出典明記の公式カード見本、絵師の記録、パブリックドメインの浮世絵を同じ棚に並べています。",
                  "zh-Hant": "將原創技術插畫、署名官方卡樣、記名繪師與公有領域日本木版畫並列呈現。",
                  "zh-Hans": "将原创技术插画、署名官方卡样、记名画师与公有领域日本木版画并列呈现。",
                  es: "Ilustraciones técnicas originales, muestras oficiales acreditadas, ilustradores con nombre y grabados japoneses de dominio público lado a lado.",
                },
                uiLang,
              )}
            </p>
          </div>
          <div className="flex flex-wrap gap-4 text-sm">
            <Link href="/media" prefetch={false} className={link}>
              {tx(
                {
                  en: "Open Media Vault →",
                  ja: "メディア書庫を開く →",
                  "zh-Hant": "打開媒體館藏 →",
                  "zh-Hans": "打开媒体馆藏 →",
                  es: "Abrir archivo visual →",
                },
                uiLang,
              )}
            </Link>
            <Link href="/artists" prefetch={false} className={link}>
              {tx(
                {
                  en: "Named Illustrators →",
                  ja: "絵師たち →",
                  "zh-Hant": "繪師名錄 →",
                  "zh-Hans": "画师名录 →",
                  es: "Ilustradores con nombre →",
                },
                uiLang,
              )}
            </Link>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.85fr)] lg:items-start">
          <div className="grid gap-6 sm:grid-cols-2">
            {spotlightArts.map((art) => {
              const copy = editorialArtworkCopy(art, uiLang);
              return (
                <figure
                  key={art.id}
                  className="tech-card-frame flex flex-col overflow-hidden rounded-xl"
                >
                  {!textMode && (
                    <div className="relative aspect-[4/3] overflow-hidden border-b border-border-subtle bg-page">
                      <Image
                        src={art.src}
                        alt={art.alt}
                        fill
                        sizes="(max-width: 640px) 100vw, 30vw"
                        className="object-cover"
                      />
                    </div>
                  )}
                  <figcaption className="flex flex-1 flex-col p-5">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-accent">
                      {copy.category}
                    </span>
                    <h3 className="mt-1.5 text-base font-semibold text-ink">{copy.title}</h3>
                    <p className="mt-1.5 text-sm leading-6 text-ink-muted">{copy.subtitle}</p>
                    <div className="mt-auto pt-4 text-xs">
                      <Link href={art.relatedHref} prefetch={false} className={link}>
                        {copy.relatedLabel} →
                      </Link>
                    </div>
                  </figcaption>
                </figure>
              );
            })}
          </div>

          <HomeArtwork uiLang={uiLang} />
        </div>
      </section>

      {/* Featured Market Playbooks (/blog spotlight — 3 unique ArtCraft covers) */}
      <section aria-labelledby="home-blog-heading" className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-t border-border-strong pt-7">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-accent">
              {tx(
                {
                  en: "RESEARCH & MARKET PLAYBOOKS · /BLOG",
                  ja: "リサーチ＆市場プレイブック・/BLOG",
                  "zh-Hant": "研究與市場實戰指南・/BLOG",
                  "zh-Hans": "研究与市场实战指南 · /BLOG",
                  es: "INVESTIGACIÓN Y GUÍAS DE MERCADO · /BLOG",
                },
                uiLang,
              )}
            </p>
            <h2
              id="home-blog-heading"
              className="brand-editorial mt-2 text-2xl tracking-[-0.03em] text-ink sm:text-3xl"
            >
              {tx(
                {
                  en: "Worked guides on UK imports, grading EV & seller margins",
                  ja: "英国輸入・鑑定期待値・販売収支の実算ガイド",
                  "zh-Hant": "英國進口稅、評級期望值與賣家利潤實算指南",
                  "zh-Hans": "英国进口税、评级期望值与卖家利润实算指南",
                  es: "Guías prácticas sobre importación UK, EV de calificación y márgenes",
                },
                uiLang,
              )}
            </h2>
            <p className="mt-2 text-sm leading-6 text-ink-muted">
              {tx(
                {
                  en: "Number-checked 2026 field notes backed by dated source rules and paired directly with our interactive calculators.",
                  ja: "確認日付つきの公的基準をもとに数値を検証し、各計算機と直結させた2026年版の解説ノートです。",
                  "zh-Hant": "以附核對日期之實務規則為依據、並直接對應互動計算機的 2026 實算專文。",
                  "zh-Hans": "基于带核对日期的规则数据、并与互动计算器一一对应的 2026 实算专文。",
                  es: "Notas de campo 2026 verificadas con reglas fechadas y enlazadas directamente con nuestras calculadoras interactivas.",
                },
                uiLang,
              )}
            </p>
          </div>
          <Link
            href="/blog"
            prefetch={false}
            className={`${link} inline-flex min-h-11 items-center text-sm`}
          >
            {tx(
              {
                en: `Read all ${BLOG_POSTS.length} playbooks →`,
                ja: `全${BLOG_POSTS.length}本のガイドを読む →`,
                "zh-Hant": `閱讀全部 ${BLOG_POSTS.length} 篇指南 →`,
                "zh-Hans": `阅读全部 ${BLOG_POSTS.length} 篇指南 →`,
                es: `Leer las ${BLOG_POSTS.length} guías →`,
              },
              uiLang,
            )}
          </Link>
        </div>

        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,19.5rem),1fr))] gap-6">
          {BLOG_POSTS.slice(0, 3).map((post) => (
            <article
              key={post.slug}
              className="tech-card-frame group flex flex-col overflow-hidden rounded-2xl transition-colors hover:border-accent"
            >
              <Link href={`/blog/${post.slug}`} prefetch={false} className="flex h-full flex-col">
                {!textMode && (
                  <div className="relative h-[clamp(9rem,15vw,10.5rem)] w-full overflow-hidden border-b border-border-subtle bg-[#080C12]">
                    <Image
                      src={`/images/stock/stock-${post.stockSlug}.webp`}
                      alt={post.coverAlt}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-contain p-1 transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                  </div>
                )}
                <div className="flex flex-1 flex-col p-5">
                  <div lang="en" className="flex items-center gap-2">
                    <TopicIconBadge kind={post.icon} tone={post.tone} />
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-accent">
                      {post.category}
                    </span>
                  </div>
                  <h3 lang="en" className="brand-editorial mt-2.5 text-lg leading-snug text-ink group-hover:text-accent">
                    {post.shortTitle}
                  </h3>
                  <p lang="en" className="mt-2 text-sm leading-6 text-ink-muted">{post.summary}</p>
                  <span className="mt-auto pt-4 font-mono text-xs font-semibold text-accent">
                    {tx(
                      {
                        en: "Read playbook →",
                        ja: "ガイドを読む →",
                        "zh-Hant": "閱讀指南 →",
                        "zh-Hans": "阅读指南 →",
                        es: "Leer guía →",
                      },
                      uiLang,
                    )}
                  </span>
                </div>
              </Link>
            </article>
          ))}
        </div>
      </section>

      {/* Open-Source Infrastructure Foundations */}
      <section aria-labelledby="home-foundations">
        {!textMode && (
          <figure className="brand-decoration mb-8 overflow-hidden rounded-2xl border border-border-subtle bg-[#080C12]">
            <Image
              src="/images/stock/home-open-specs-finale.webp"
              width={1440}
              height={400}
              alt="Cambridge TCG closing showcase banner: Open trading card intelligence with CC0 card identity standards, Data MCP, and zero ad tracking."
              sizes="(max-width: 1280px) 100vw, 1280px"
              className="h-auto w-full object-contain"
            />
          </figure>
        )}
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-t border-border-strong pt-7">
          <div className="max-w-xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-accent">
              {tx(
                {
                  en: "Open-source TCG infrastructure",
                  ja: "オープンソースTCG基盤",
                  "zh-Hant": "開放原始碼TCG基礎設施",
                  "zh-Hans": "开源TCG基础设施",
                  es: "Infraestructura abierta TCG",
                },
                uiLang,
              )}
            </p>
            <h2
              id="home-foundations"
              className="brand-editorial mt-2 text-2xl tracking-[-0.03em] text-ink sm:text-3xl"
            >
              {tx(
                {
                  en: "Good records. Better discoveries.",
                  ja: "確かな記録が、よい発見につながる。",
                  "zh-Hant": "紮實的紀錄，帶來更準確的發現。",
                  "zh-Hans": "扎实的记录，带来更好的发现。",
                  es: "Buenos registros. Mejores hallazgos.",
                },
                uiLang,
              )}
            </h2>
            <p className="mt-2 text-sm leading-6 text-ink-muted">
              {tx(
                {
                  en: PLATFORM.description,
                  ja: "カード識別、画像権利、相場、市場データのためのオープンソース道具と共通仕様をつくっています。",
                  "zh-Hant": "打造卡片識別、圖像、價格與市場資料的開放原始碼工具與共通標準。",
                  "zh-Hans": "为卡牌识别、图像、价格和市场数据构建开源工具与通用标准。",
                  es: "Herramientas abiertas y estándares compartidos para identidad de cartas, imágenes, precios y datos de mercado.",
                },
                uiLang,
              )}
            </p>
          </div>
          <Link
            href="/roadmap"
            prefetch={false}
            className={`${link} inline-flex min-h-11 items-center text-sm`}
          >
            {tx(
              {
                en: "Integration roadmap →",
                ja: "ロードマップ →",
                "zh-Hant": "整合路線圖 →",
                "zh-Hans": "集成路线图 →",
                es: "Hoja de ruta →",
              },
              uiLang,
            )}
          </Link>
        </div>

        <DataFoundations uiLang={uiLang} />

        <nav
          aria-label={tx(
            {
              en: "Build with card data",
              ja: "カードデータでつくる",
              "zh-Hant": "以卡片資料開發",
              "zh-Hans": "用卡牌数据开发",
              es: "Desarrollar con datos de cartas",
            },
            uiLang,
          )}
          className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm"
        >
          <Link href="/standards" prefetch={false} className={link}>
            {tx(
              {
                en: "Explore the standards →",
                ja: "標準仕様を見る →",
                "zh-Hant": "查看標準規範 →",
                "zh-Hans": "浏览标准规范 →",
                es: "Explorar los estándares →",
              },
              uiLang,
            )}
          </Link>
          <Link href="/agents" prefetch={false} className={link}>
            {tx(
              {
                en: "Build with the API →",
                ja: "APIを使う →",
                "zh-Hant": "使用API開發 →",
                "zh-Hans": "使用API开发 →",
                es: "Construir con la API →",
              },
              uiLang,
            )}
          </Link>
          <Link href="/services" prefetch={false} className={link}>
            {tx(
              {
                en: "Collector & data tools →",
                ja: "コレクターとデータの道具 →",
                "zh-Hant": "藏家與資料工具 →",
                "zh-Hans": "卡友与数据工具 →",
                es: "Herramientas para coleccionistas y datos →",
              },
              uiLang,
            )}
          </Link>
          <Link href="/account/portfolio" prefetch={false} className={link}>
            {tx(
              {
                en: "Existing account portfolio →",
                ja: "既存アカウントのポートフォリオ →",
                "zh-Hant": "現有帳戶收藏組合 →",
                "zh-Hans": "已有账户的收藏组合 →",
                es: "Portafolio de cuentas existentes →",
              },
              uiLang,
            )}
          </Link>
        </nav>

        <aside
          aria-label={tx(
            {
              en: "Open-source development",
              ja: "オープンソース開発",
              "zh-Hant": "開放原始碼開發",
              "zh-Hans": "开源开发",
              es: "Desarrollo abierto",
            },
            uiLang,
          )}
          className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border-subtle bg-surface px-5 py-4 text-sm text-ink-muted"
        >
          <p className="max-w-2xl">
            {tx(
              {
                en: "Cambridge TCG is built in the open from Cambridge, UK — published standards are CC0, source prices carry explicit rights boundaries, and third-party art stays credited.",
                ja: "Cambridge TCGは英国ケンブリッジから開かれた形で開発しています。公開仕様はCC0、出典価格は権利境界を明示し、第三者の図版には必ず出典を残します。",
                "zh-Hant": "Cambridge TCG於英國劍橋公開開發——發佈的標準採用CC0，來源價格標明權利邊界，第三方圖版均保留原署名。",
                "zh-Hans": "Cambridge TCG在英国剑桥公开构建——发布的标准采用CC0，来源价格标明权利边界，第三方图版一律保留出处。",
                es: "Cambridge TCG se construye en abierto desde Cambridge, Reino Unido: los estándares publicados son CC0, los precios de origen indican sus límites de uso y el arte de terceros conserva su crédito.",
              },
              uiLang,
            )}
          </p>
          <div className="flex flex-wrap gap-5 text-sm font-medium">
            <Link href="/about" prefetch={false} className={link}>
              {tx(
                {
                  en: "About Cambridge TCG",
                  ja: "Cambridge TCGについて",
                  "zh-Hant": "關於Cambridge TCG",
                  "zh-Hans": "关于Cambridge TCG",
                  es: "Sobre Cambridge TCG",
                },
                uiLang,
              )}
            </Link>
            <Link href="/contact" prefetch={false} className={link}>
              {tx(
                {
                  en: "Contact",
                  ja: "連絡先",
                  "zh-Hant": "聯絡",
                  "zh-Hans": "联系方式",
                  es: "Contacto",
                },
                uiLang,
              )}
            </Link>
          </div>
        </aside>
      </section>
    </PageLayout>
  );
}
