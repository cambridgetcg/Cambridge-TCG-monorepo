import type { Metadata } from "next";
import Link from "next/link";
import { tx } from "@/lib/i18n";
import type { UiLang } from "@/lib/lang-mode";
import { getUiLang } from "@/lib/lang-mode-server";
import { fetchGames, type GameItem } from "@/lib/wholesale/client";
import { Card, PageHeader, Provenance, WhyLink } from "@/lib/ui";
import { PageLayout } from "@/lib/ui/PageLayout";
import { Section } from "@/lib/ui/Section";
import {
  PRICE_GUIDE_GAMES,
  type PriceGuideGameConfig,
} from "@/lib/prices/games-config";
import { fetchRates } from "@/lib/fx/rates";
import { getDisplayCurrency } from "@/lib/fx/currency-server";
import {
  CurrencySelector,
  RateTablePanel,
  CurrencyWhyLink,
} from "@/components/CurrencySelector";
import { CardPriceSearchForm } from "@/app/prices/_components/CardPriceSearchForm";
import { MemberPriceBrowser } from "@/components/prices/member-browser";
import type { MemberPriceSearchParams } from "@/components/prices/member-query";
import { MarketTelemetryDesk } from "@/components/prices/MarketTelemetryDesk";
import { readPublicMarketTelemetry } from "@/lib/prices/public-telemetry";
import { SHARE_CARD } from "@/lib/share-card";
import { JsonLd } from "@/components/site/JsonLd";

export const metadata: Metadata = {
  title: "Card prices & market telemetry — Cambridge TCG",
  description:
    "Find cards by game and card number, inspect public ECB FX & derived market telemetry, and sign in for attributed source prices and history.",
  openGraph: {
    title: "Card prices & market telemetry — Cambridge TCG",
    description:
      "Find a card, inspect cross-market FX and derived telemetry, and check available source prices.",
    images: [SHARE_CARD],
  },
};

// Curated game pages remain distinct from catalog records currently returned.
interface ResolvedTile {
  config: PriceGuideGameConfig;
  live: GameItem | null;
}

function composeTiles(games: GameItem[]): ResolvedTile[] {
  const liveBySlug = new Map(games.map((g) => [g.slug, g]));
  return [...PRICE_GUIDE_GAMES]
    .sort((a, b) => a.display_priority - b.display_priority)
    .map((cfg) => ({ config: cfg, live: liveBySlug.get(cfg.slug) ?? null }));
}

function catalogCountLabel(cardCount: number, hasLive: boolean, uiLang: UiLang): string {
  if (cardCount > 0) {
    const formatted = cardCount.toLocaleString();
    return tx(
      {
        en: `${formatted} catalog records`,
        ja: `目録${formatted}件`,
        "zh-Hant": `${formatted} 筆目錄紀錄`,
        "zh-Hans": `${formatted} 条目录记录`,
        es: `${formatted} registros del catálogo`,
      },
      uiLang,
    );
  }
  if (hasLive) {
    return tx(
      {
        en: "No records returned",
        ja: "該当レコードなし",
        "zh-Hant": "未回傳紀錄",
        "zh-Hans": "未返回记录",
        es: "Sin registros devueltos",
      },
      uiLang,
    );
  }
  return tx(
    {
      en: "Records unavailable",
      ja: "レコード取得不可",
      "zh-Hant": "暫無紀錄",
      "zh-Hans": "记录暂不可用",
      es: "Registros no disponibles",
    },
    uiLang,
  );
}

/** Compact browse links keep catalog availability visible without repeating
 * source-host registration details on every game. */
function GameLinks({ tiles, uiLang }: { tiles: ResolvedTile[]; uiLang: UiLang }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {tiles.map(({ config, live }) => {
        const cardCount = live?.card_count ?? 0;
        return (
          <li key={config.slug} className="tech-card-frame overflow-hidden rounded-lg">
            <Link
              href={`/prices/${config.slug}`}
              className="flex min-h-14 items-center justify-between gap-4 px-4 py-3 transition hover:bg-surface-elevated focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent"
            >
              <span className="flex items-center gap-2.5 font-medium text-ink">
                <span className="rounded border border-border-subtle bg-page px-1.5 py-0.5 font-mono text-[10px] uppercase text-accent">
                  {config.game_code}
                </span>
                <span>{config.display_name}</span>
              </span>
              <span className="tech-tabular text-right text-sm text-ink-muted">
                {catalogCountLabel(cardCount, Boolean(live), uiLang)}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

// ── Page ───────────────────────────────────────────────────────────────

export default async function PricesLandingPage({
  searchParams,
}: {
  searchParams: Promise<MemberPriceSearchParams>;
}) {
  const search = await searchParams;
  const [gamesLookup, rates, currency, uiLang] = await Promise.all([
    fetchGames()
      .then((games) => ({ ok: true as const, games }))
      .catch(() => ({ ok: false as const, games: [] as GameItem[] })),
    fetchRates(),
    getDisplayCurrency(),
    getUiLang(),
  ]);
  const liveGames = gamesLookup.games;

  const telemetry = await readPublicMarketTelemetry({
    loadGames: async () => {
      if (!gamesLookup.ok) throw new Error("catalog unavailable");
      return liveGames;
    },
    loadRates: async () => rates,
  });

  const tiles = composeTiles(liveGames);
  const observedTiles = tiles.filter((t) => (t.live?.card_count ?? 0) > 0);
  const otherTiles = tiles.filter((t) => (t.live?.card_count ?? 0) <= 0);

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: "https://cambridgetcg.com",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Card prices",
        item: "https://cambridgetcg.com/prices",
      },
    ],
  };

  return (
    <>
      <JsonLd data={breadcrumbJsonLd} />

      <PageLayout width="wide">
        <div lang={uiLang}>
          <PageHeader
            title={tx(
              {
                en: "Card prices",
                ja: "カード相場",
                "zh-Hant": "卡片行情",
                "zh-Hans": "卡牌行情",
                es: "Precios de cartas",
              },
              uiLang,
            )}
            size="large"
            description={tx(
              {
                en: "Find a card, inspect public ECB FX & derived market telemetry, and check attributed source prices.",
                ja: "カードをさがし、公開中のECB為替と市場指標、出典明記の相場記録を確認できます。",
                "zh-Hant": "搜尋單卡、檢視公開ECB匯率與衍生市場指標，並查閱附出處的來源價格。",
                "zh-Hans": "查找单卡、查看公开ECB汇率与衍生市场数据，并核对注明出处的来源价格。",
                es: "Busca una carta, consulta los tipos de cambio públicos del BCE con telemetría derivada y revisa los precios de fuentes acreditadas.",
              },
              uiLang,
            )}
            action={
              <div className="flex flex-wrap gap-2">
                <Link
                  href="/infographics?slug=cross-market-fx-corridor"
                  prefetch={false}
                  className="inline-flex min-h-11 items-center rounded-lg border border-border-strong bg-surface px-3.5 py-2 font-mono text-xs font-semibold text-ink transition hover:border-accent hover:text-accent"
                >
                  {tx(
                    {
                      en: "FX Infographics →",
                      ja: "為替インフォグラフィック →",
                      "zh-Hant": "匯率資訊圖表 →",
                      "zh-Hans": "汇率信息图 →",
                      es: "Infografías FX →",
                    },
                    uiLang,
                  )}
                </Link>
                <Link
                  href="/market/pulse"
                  prefetch={false}
                  className="inline-flex min-h-11 items-center rounded-lg bg-highlight px-3.5 py-2 font-mono text-xs font-semibold text-ink-on-highlight transition hover:opacity-90"
                >
                  {tx(
                    {
                      en: "Market Pulse →",
                      ja: "マーケット指標 →",
                      "zh-Hant": "市場脈動 →",
                      "zh-Hans": "市场脉动 →",
                      es: "Pulso del mercado →",
                    },
                    uiLang,
                  )}
                </Link>
              </div>
            }
          />

          <Section
            id="card-price-search"
            title={tx(
              {
                en: "Find a card",
                ja: "カードをさがす",
                "zh-Hant": "搜尋卡片",
                "zh-Hans": "查找卡牌",
                es: "Buscar una carta",
              },
              uiLang,
            )}
          >
            <Card className="sm:p-6">
              <CardPriceSearchForm
                games={liveGames}
                browseHref="#browse-by-game"
                uiLang={uiLang}
              />
            </Card>
          </Section>

          <MemberPriceBrowser search={search} />

          <div className="my-8">
            <MarketTelemetryDesk telemetry={telemetry} uiLang={uiLang} />
          </div>

          <Section
            id="browse-by-game"
            title={tx(
              {
                en: "Browse by game",
                ja: "ゲーム別にみる",
                "zh-Hant": "按遊戲瀏覽",
                "zh-Hans": "按游戏浏览",
                es: "Explorar por juego",
              },
              uiLang,
            )}
            action={
              <Link href="/prices/coverage" className="text-sm text-accent hover:underline">
                {tx(
                  {
                    en: "Source coverage",
                    ja: "収録状況",
                    "zh-Hant": "來源收錄範圍",
                    "zh-Hans": "数据源覆盖情况",
                    es: "Cobertura de fuentes",
                  },
                  uiLang,
                )}
              </Link>
            }
            className="mt-8 scroll-mt-24"
          >
            <div className="mb-3 text-sm text-ink-muted">
              <Provenance
                kind={liveGames.length > 0 ? "synced" : "unavailable"}
                source="wholesale catalog"
              />
            </div>
            {observedTiles.length > 0 ? (
              <GameLinks tiles={observedTiles} uiLang={uiLang} />
            ) : (
              <p className="text-sm leading-6 text-ink-muted">
                {liveGames.length > 0
                  ? tx(
                      {
                        en: "No card records are listed for these game guides.",
                        ja: "これらのゲーム相場帖に収録されたカード記録はありません。",
                        "zh-Hant": "這些遊戲行情頁目前沒有列出的卡片紀錄。",
                        "zh-Hans": "这些游戏行情页目前没有列出的卡牌记录。",
                        es: "No hay registros de cartas listados para estas guías de juegos.",
                      },
                      uiLang,
                    )
                  : tx(
                      {
                        en: "Catalog records are unavailable right now. Check source coverage for recorded status.",
                        ja: "ただいま目録レコードを読み込めません。記録状況は収録状況ページで確認できます。",
                        "zh-Hant": "目錄紀錄暫時無法取得，請查看來源收錄範圍以了解最新狀態。",
                        "zh-Hans": "目录记录暂不可用，请查看数据源覆盖情况了解收录状态。",
                        es: "Los registros del catálogo no están disponibles ahora mismo. Consulta la cobertura de fuentes para ver el estado registrado.",
                      },
                      uiLang,
                    )}
              </p>
            )}
            {otherTiles.length > 0 && (
              <details className="mt-4">
                <summary className="cursor-pointer py-2 text-sm font-medium text-ink">
                  {tx(
                    {
                      en: "Other games and coverage",
                      ja: "その他のゲームと収録状況",
                      "zh-Hant": "其他遊戲與收錄範圍",
                      "zh-Hans": "其他游戏与覆盖范围",
                      es: "Otros juegos y cobertura",
                    },
                    uiLang,
                  )}
                </summary>
                <GameLinks tiles={otherTiles} uiLang={uiLang} />
              </details>
            )}
          </Section>

          <details className="mt-8 border-t border-border-subtle pt-5">
            <summary className="cursor-pointer py-1 text-base font-semibold text-ink">
              {tx(
                {
                  en: "About these prices",
                  ja: "相場の見方",
                  "zh-Hant": "關於這些價格",
                  "zh-Hans": "关于这些价格",
                  es: "Sobre estos precios",
                },
                uiLang,
              )}
            </summary>
            <div className="mt-3 max-w-3xl space-y-3 text-sm leading-6 text-ink-muted">
              <p>
                {tx(
                  {
                    en: "Reference data, not an offer. A missing price is not zero.",
                    ja: "参考価格であり、売買の提示ではありません。未掲載は0円の意味ではありません。",
                    "zh-Hant": "僅作參考資料，並非買賣報價；缺少價格不代表為零。",
                    "zh-Hans": "仅为参考数据，并非买卖报价；暂无价格不代表价格为零。",
                    es: "Datos de referencia, no una oferta. La ausencia de precio no equivale a cero.",
                  },
                  uiLang,
                )}
              </p>
              <p>
                {tx(
                  {
                    en: "Some prices and images remain withheld because their source permissions are unverified. Signing in or converting a price does not change those permissions.",
                    ja: "出典の許諾が未確認のため、一部の価格や画像は表示を控えています。ログインや通貨換算をしても、この範囲は変わりません。",
                    "zh-Hant": "部分價格與圖片因來源授權尚未確認而暫不顯示；登入帳戶或換算幣別均不會改變該授權界線。",
                    "zh-Hans": "部分价格与图片因来源许可尚未核实而暂不显示；登录或切换货币换算不会改变这些权限边界。",
                    es: "Algunos precios e imágenes permanecen ocultos porque sus permisos de origen no están verificados. Iniciar sesión o convertir divisas no cambia esos permisos.",
                  },
                  uiLang,
                )}
              </p>
              <p>
                {tx(
                  {
                    en: "The stored observation archive is legacy CardRush data whose acquisition is disabled by source policy, so it does not refresh; the",
                    ja: "保存済みの観測アーカイブは、取得元ポリシーにより収集を停止した旧CardRushデータであり更新されません。最新の保存時点は",
                    "zh-Hant": "既有觀測檔案為依來源政策停止抓取的舊版CardRush資料，因此不會再更新；最新留存快照見",
                    "zh-Hans": "已存观测档案为因来源政策停止采集的旧版CardRush数据，因此不再刷新；最新留存快照见",
                    es: "El archivo almacenado corresponde a datos históricos de CardRush cuya adquisición está desactivada por política de origen y no se actualiza; el",
                  },
                  uiLang,
                )}{" "}
                <Link href="/prices/coverage" className="text-accent hover:underline">
                  {tx(
                    {
                      en: "coverage map",
                      ja: "収録マップ",
                      "zh-Hant": "收錄分布圖",
                      "zh-Hans": "覆盖分布图",
                      es: "mapa de cobertura",
                    },
                    uiLang,
                  )}
                </Link>{" "}
                {tx(
                  {
                    en: "shows its latest stored snapshot. Each member price row shows its source and retrieval times.",
                    ja: "で確認できます。会員向けの各価格行には出典と取得時刻を併記しています。",
                    "zh-Hant": "。每筆會員價格皆標明來源與抓取時間。",
                    "zh-Hans": "。每条会员价格行均注明来源与抓取时间。",
                    es: "muestra su última captura guardada. Cada fila de precio para miembros indica su fuente y hora de obtención.",
                  },
                  uiLang,
                )}
              </p>
              <div className="flex flex-wrap gap-x-5 gap-y-2">
                <WhyLink
                  href="/methodology/pricing"
                  label={tx(
                    {
                      en: "How prices work",
                      ja: "価格のしくみ",
                      "zh-Hant": "價格如何運作",
                      "zh-Hans": "价格如何运作",
                      es: "Cómo funcionan los precios",
                    },
                    uiLang,
                  )}
                />
                <Link href="/methodology/cross-source-pricing" className="text-accent hover:underline">
                  {tx(
                    {
                      en: "Comparing sources",
                      ja: "出典どうしの見比べ方",
                      "zh-Hant": "跨來源對照說明",
                      "zh-Hans": "跨来源对比说明",
                      es: "Comparar fuentes",
                    },
                    uiLang,
                  )}
                </Link>
                <Link href="/methodology/upstream-sources" className="text-accent hover:underline">
                  {tx(
                    {
                      en: "Source permissions",
                      ja: "出典と許諾について",
                      "zh-Hant": "來源授權說明",
                      "zh-Hans": "数据源许可说明",
                      es: "Permisos de fuentes",
                    },
                    uiLang,
                  )}
                </Link>
              </div>
            </div>
          </details>

          <details className="mt-6 border-t border-border-subtle pt-5">
            <summary className="cursor-pointer py-1 text-base font-semibold text-ink">
              {tx(
                {
                  en: "Currency tools",
                  ja: "通貨と為替の道具",
                  "zh-Hant": "幣別與匯率工具",
                  "zh-Hans": "货币与汇率工具",
                  es: "Herramientas de divisas",
                },
                uiLang,
              )}
            </summary>
            <p className="mt-3 mb-4 max-w-2xl text-sm leading-6 text-ink-muted">
              {tx(
                {
                  en: "Member prices keep their original currency. These exchange-rate tools do not convert the observations above.",
                  ja: "会員向けの価格はもとの通貨のまま表示します。以下の為替道具は上の観測値を書き換えません。",
                  "zh-Hant": "會員價格保留原始計價幣別，以下匯率工具不會改寫上方的原始觀測數據。",
                  "zh-Hans": "会员价格保留原始币种，以下汇率工具不会改写上方的原始观测记录。",
                  es: "Los precios para miembros conservan su divisa original. Estas herramientas de cambio no convierten las observaciones anteriores.",
                },
                uiLang,
              )}
            </p>
            <div className="mb-4">
              <CurrencyWhyLink />
            </div>
            <div className="grid gap-4 lg:grid-cols-[1fr_1.2fr]">
              <CurrencySelector selected={currency} rates={rates} back="/prices" />
              <RateTablePanel rates={rates} selected={currency} />
            </div>
          </details>
        </div>
      </PageLayout>
    </>
  );
}
