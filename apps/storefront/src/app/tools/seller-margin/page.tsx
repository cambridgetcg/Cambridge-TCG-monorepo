import type { Metadata } from "next";
import Link from "next/link";
import { tx } from "@/lib/i18n";
import { getUiLang } from "@/lib/lang-mode-server";
import { topicShareCard } from "@/lib/share-card";
import { JsonLd } from "@/components/site/JsonLd";
import { fetchRates } from "@/lib/fx/rates";
import { SellerMarginWorkspace } from "@/components/tools/SellerMarginWorkspace";
import { DataPlatformCtaStrip } from "@/components/tools/DataPlatformCtaStrip";
import { SELLER_FEES_AS_OF } from "@/lib/calculators/seller-margin";

export async function generateMetadata(): Promise<Metadata> {
  const uiLang = await getUiLang();
  return {
    title: tx(
      {
        en: "TCG Seller Fee, Margin & Card-Show Buylist Calculator | Cambridge TCG",
        ja: "TCG販売手数料・利益率・イベント買取査定計算機 | Cambridge TCG",
        "zh-Hant": "TCG賣家手續費、利潤率與展場收卡計算機｜Cambridge TCG",
        "zh-Hans": "TCG卖家手续费、利润率与卡展收卡计算器 | Cambridge TCG",
        es: "Calculadora de comisiones de venta, margen y compra en eventos TCG | Cambridge TCG",
      },
      uiLang,
    ),
    description: tx(
      {
        en: "Compare real net payouts, fees, and profit margins across Cardmarket (with €100 fee cap), eBay, TCGplayer, Whatnot, and in-person card shows — plus a fast multi-card cash/trade buylist quote calculator with NM/LP/MP/HP/DMG condition multipliers.",
        ja: "Cardmarket（上限€100対応）、eBay、TCGplayer、Whatnot、店頭・即売会の手取り額と利益率を横並び比較。NM/LP/MP/HP/DMG係数つき買取査定台も搭載。",
        "zh-Hant": "並排比較 Cardmarket（內建 €100 封頂）、eBay、TCGplayer、Whatnot 與實體卡展的實收、費用與利潤率，並提供附 NM/LP/MP/HP/DMG 品相係數的多卡現金/換卡報價台。",
        "zh-Hans": "横向对比 Cardmarket（含 €100 佣金封顶）、eBay、TCGplayer、Whatnot 与线下卡展的净入账、费用与利润率，并提供带 NM/LP/MP/HP/DMG 品相系数的多卡现金/置换报价台。",
        es: "Compara cobros netos, comisiones y márgenes en Cardmarket (con tope de €100), eBay, TCGplayer, Whatnot y eventos presenciales, más una mesa de compra rápida con multiplicadores NM/LP/MP/HP/DMG.",
      },
      uiLang,
    ),
    keywords: [
      "cardmarket vs ebay fee calculator",
      "tcg seller profit margin calculator",
      "card show trade in calculator",
      "pokemon buylist percentage calculator",
      "whatnot tcg fee calculator",
    ],
    openGraph: {
      title: "TCG Seller Fee, Margin & Card-Show Buylist Calculator — Cambridge TCG",
      description:
        "Side-by-side marketplace fee reality across 7 TCG selling channels plus a fast browser-local card-show cash/trade buylist desk.",
      type: "website",
      siteName: "Cambridge TCG",
      images: [
        topicShareCard(
          "tool-seller-margin",
          "Cambridge TCG Seller Margin Comparator & Card-Show Buylist Desk across 7 marketplaces",
        ),
      ],
    },
    alternates: { canonical: "https://cambridgetcg.com/tools/seller-margin" },
  };
}

export default async function SellerMarginPage() {
  const [fxRates, uiLang] = await Promise.all([fetchRates(), getUiLang()]);

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: "https://cambridgetcg.com" },
      { "@type": "ListItem", position: 2, name: "Tools", item: "https://cambridgetcg.com/tools" },
      {
        "@type": "ListItem",
        position: 3,
        name: "Seller Margin & Buylist Desk",
        item: "https://cambridgetcg.com/tools/seller-margin",
      },
    ],
  };

  return (
    <main lang={uiLang} className="min-h-screen bg-page text-ink">
      <JsonLd data={breadcrumbJsonLd} />

      <section className="tech-grid-bg border-b border-border-subtle">
        <div className="mx-auto max-w-5xl px-4 py-10 sm:py-14">
          <nav
            aria-label={tx(
              { en: "Breadcrumb", ja: "パンくずリスト", "zh-Hant": "導覽路徑", "zh-Hans": "面包屑导航", es: "Ruta de navegación" },
              uiLang,
            )}
            className="mb-5 font-mono text-xs text-ink-faint"
          >
            <Link href="/tools" className="hover:text-accent">
              {tx(
                { en: "← all tools", ja: "← ツール一覧", "zh-Hant": "← 所有工具", "zh-Hans": "← 全部工具", es: "← todas las herramientas" },
                uiLang,
              )}
            </Link>
            <span className="mx-2">/</span>
            <Link href="/prices" className="hover:text-accent">
              {tx(
                { en: "market prices desk", ja: "カード相場デスク", "zh-Hant": "卡片行情桌面", "zh-Hans": "卡牌行情工作台", es: "mesa de precios" },
                uiLang,
              )}
            </Link>
          </nav>
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-accent">
            {tx(
              {
                en: "Vendor & Seller Terminal · 7 Channels + Buylist Desk",
                ja: "ショップ・出品者端末・7販路＋買取デスク",
                "zh-Hant": "攤商與賣家終端・7大管道＋收卡台",
                "zh-Hans": "摊主与卖家终端 · 7大渠道＋收卡台",
                es: "Terminal de vendedores · 7 canales + mesa de compra",
              },
              uiLang,
            )}
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-ink">
            {tx(
              {
                en: "Seller Fee Margin & Card-Show Buylist Calculator",
                ja: "販売手数料比較・イベント買取査定計算機",
                "zh-Hant": "賣家手續費利潤與展場收卡計算機",
                "zh-Hans": "卖家手续费利润与卡展收卡计算器",
                es: "Calculadora de comisiones de venta y mesa de compra en eventos",
              },
              uiLang,
            )}
          </h1>
          <p className="mt-3 max-w-2xl text-sm sm:text-base leading-relaxed text-ink-muted">
            {tx(
              {
                en: "Compare actual take-home profit across Cardmarket, eBay, TCGplayer, Whatnot, and in-person shows — or switch to the Card-Show Buylist Desk to price multi-card cash and trade-in offers on the floor with condition multipliers.",
                ja: "Cardmarket、eBay、TCGplayer、Whatnot、店頭・即売会ごとの実際の手取り利益を比較できます。イベント買取デスクへ切り替えれば、状態係数つきで複数枚の現金・下取り査定もその場で行えます。",
                "zh-Hant": "比較 Cardmarket、eBay、TCGplayer、Whatnot 與實體展場的實際淨利；切換至展場收卡台，即可依品相係數即時試算多張卡片的現金或換卡報價。",
                "zh-Hans": "对比 Cardmarket、eBay、TCGplayer、Whatnot 与线下卡展的实际净利；切到卡展收卡台，即可按品相系数现场核算多张卡牌的现金或置换报价。",
                es: "Compara el beneficio real en mano entre Cardmarket, eBay, TCGplayer, Whatnot y eventos presenciales, o cambia a la mesa de compra para cotizar lotes en efectivo o intercambio con multiplicadores de estado.",
              },
              uiLang,
            )}
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-4 py-8 space-y-10">
        <SellerMarginWorkspace fxRates={fxRates} uiLang={uiLang} />

        <section className="grid gap-4 border-t border-border-subtle pt-8 sm:grid-cols-2 text-xs text-ink-muted">
          <div className="rounded-lg border border-border-subtle bg-surface p-4 space-y-1.5">
            <h2 className="font-semibold text-sm text-ink">
              {tx(
                {
                  en: "Fee transparency & caps",
                  ja: "手数料率と上限について",
                  "zh-Hant": "手續費透明與封頂機制",
                  "zh-Hans": "手续费透明与封顶机制",
                  es: "Transparencia de comisiones y topes",
                },
                uiLang,
              )}
            </h2>
            <p className="leading-relaxed">
              {tx(
                {
                  en: `Cardmarket's 5% private / 3% pro tiers (verified ${SELLER_FEES_AS_OF}) cap at €100 per article — which changes the economics dramatically on high-end slabs and sealed cases. Other marketplace rates are editable typical baselines; confirm your live seller account tier before listing.`,
                  ja: `Cardmarketの個人5%・プロ3%（${SELLER_FEES_AS_OF}確認）は1点あたり€100が上限で、高額鑑定品やカートンでは採算が大きく変わります。他販路の料率も目安値として編集できるため、出品前にご自身の契約区分を確認してください。`,
                  "zh-Hant": `Cardmarket 個人 5% / 專業 3% 費率（${SELLER_FEES_AS_OF} 核對）單件封頂 €100，對高價評級卡與原箱影響甚大。其餘平台費率皆為可調整基準，上架前請以自身賣家等級為準。`,
                  "zh-Hans": `Cardmarket 个人 5% / 专业 3% 费率（${SELLER_FEES_AS_OF} 核对）单件封顶 €100，对高价评级卡与整箱影响显著。其他平台费率均为可编辑基准，上架前请核对自身卖家账户档位。`,
                  es: `Las tarifas de Cardmarket del 5% particular / 3% profesional (verificadas el ${SELLER_FEES_AS_OF}) tienen un tope de €100 por artículo, lo que cambia mucho el margen en cartas graduadas y cajas selladas. El resto de comisiones son bases editables; verifica tu nivel de cuenta antes de publicar.`,
                },
                uiLang,
              )}
            </p>
          </div>
          <div className="rounded-lg border border-border-subtle bg-surface p-4 space-y-1.5">
            <h2 className="font-semibold text-sm text-ink">
              {tx(
                {
                  en: "Condition grading standards",
                  ja: "カード状態の判断基準",
                  "zh-Hant": "卡片品相判定標準",
                  "zh-Hans": "卡牌品相判定标准",
                  es: "Estándares de evaluación de estado",
                },
                uiLang,
              )}
            </h2>
            <p className="leading-relaxed">
              {tx(
                {
                  en: "Need an objective reference when stepping down LP, MP, or HP cards at a trade table? Check",
                  ja: "トレード卓でLP・MP・HPを判断する客観的な基準が必要なら、こちらを参照してください：",
                  "zh-Hant": "在換卡桌上評定 LP、MP 或 HP 需要客觀依據？請參閱",
                  "zh-Hans": "在换卡桌上评定 LP、MP 或 HP 需要客观参考？请查看",
                  es: "¿Necesitas una referencia objetiva al rebajar cartas LP, MP o HP en una mesa de intercambio? Consulta",
                },
                uiLang,
              )}{" "}
              <Link href="/guides/condition" className="text-accent underline underline-offset-4">
                {tx(
                  {
                    en: "the card condition guide →",
                    ja: "カード状態の手引き →",
                    "zh-Hant": "卡片品相指南 →",
                    "zh-Hans": "卡牌品相指南 →",
                    es: "la guía de estado de cartas →",
                  },
                  uiLang,
                )}
              </Link>
            </p>
          </div>
        </section>

        <DataPlatformCtaStrip context="margin" uiLang={uiLang} />
      </div>
    </main>
  );
}
