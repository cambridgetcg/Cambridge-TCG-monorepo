import type { Metadata } from "next";
import Link from "next/link";
import { tx } from "@/lib/i18n";
import { getUiLang } from "@/lib/lang-mode-server";
import { topicShareCard } from "@/lib/share-card";
import { JsonLd } from "@/components/site/JsonLd";
import { fetchRates } from "@/lib/fx/rates";
import { ImportCostCalculator } from "@/components/tools/ImportCostCalculator";
import { DataPlatformCtaStrip } from "@/components/tools/DataPlatformCtaStrip";
import { IMPORT_RULES_AS_OF } from "@/lib/calculators/import-cost";

export async function generateMetadata(): Promise<Metadata> {
  const uiLang = await getUiLang();
  return {
    title: tx(
      {
        en: "Japan & US to UK / EU Trading Card Import Cost & VAT Calculator | Cambridge TCG",
        ja: "日本・米国からUK/EUへのカード輸入コスト・VAT計算機 | Cambridge TCG",
        "zh-Hant": "日本與美國寄英歐卡片進口成本與VAT計算機｜Cambridge TCG",
        "zh-Hans": "日本与美国寄英欧卡牌进口成本与VAT计算器 | Cambridge TCG",
        es: "Calculadora de costes de importación e IVA de cartas desde Japón y EE. UU. | Cambridge TCG",
      },
      uiLang,
    ),
    description: tx(
      {
        en: "Calculate true landed cost for buying Japanese or US trading cards into the UK or EU using live ECB exchange rates: Remambo proxy fee, EMS shipping, payment FX spread, UK £135 / EU €150 duty tests, 20% import VAT, and courier handling.",
        ja: "日本・米国からUKやEUへカードを取り寄せる最終着地コストをECB為替レートで試算。Remambo代行料、EMS送料、決済為替差、UK £135 / EU €150関税基準、20%輸入VAT、通関手数料まで網羅します。",
        "zh-Hant": "以即時ECB匯率試算從日本或美國購入卡片寄至英國或歐盟的實付總成本：Remambo代購費、EMS運費、換匯價差、英國£135/歐盟€150關稅門檻、20%進口VAT與快遞清關費。",
        "zh-Hans": "按实时ECB汇率核算从日本或美国购买卡牌寄往英国或欧盟的真实到手价：Remambo代购费、EMS运费、支付汇差、英国£135/欧盟€150关税阈值、20%进口VAT与快递清关费。",
        es: "Calcula el coste real puesto en casa al importar cartas de Japón o EE. UU. a Reino Unido o la UE con tipos del BCE en vivo: comisión Remambo, EMS, diferencial cambiario, umbrales £135/€150, 20% de IVA y gastos de mensajería.",
      },
      uiLang,
    ),
    keywords: [
      "buying pokemon cards from japan uk customs calculator",
      "cardrush uk import tax calculator",
      "remambo uk shipping vat calculator",
      "import trading cards uk 135 vat",
      "japanese tcg proxy cost calculator",
    ],
    openGraph: {
      title: "Cross-Border TCG Import Cost & VAT Calculator — Cambridge TCG",
      description:
        "Live ECB FX landed-cost ledger for ordering trading cards from Japan (CardRush via proxy) or the US into the UK and EU.",
      type: "website",
      siteName: "Cambridge TCG",
      images: [
        topicShareCard(
          "tool-import-calculator",
          "Cambridge TCG Japan & US to UK / EU Landed Card Import Cost & VAT Calculator",
        ),
      ],
    },
    alternates: { canonical: "https://cambridgetcg.com/tools/import-calculator" },
  };
}

export default async function ImportCalculatorPage() {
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
        name: "Landed Card Import Calculator",
        item: "https://cambridgetcg.com/tools/import-calculator",
      },
    ],
  };

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: "How is UK import VAT calculated on trading cards bought from Japan?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "UK import VAT is 20% charged on the goods value plus international shipping (and any customs duty). Carriers such as Royal Mail also charge a handling fee (typically £8, or £25 where a full customs declaration is needed) to collect the VAT.",
        },
      },
      {
        "@type": "Question",
        name: "Does the UK £135 customs duty threshold include shipping?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "No — the £135 customs duty test applies to the intrinsic value of the goods themselves, excluding separately shown shipping. Note that the UK £135 duty-free threshold is scheduled to be abolished from 1 October 2028.",
        },
      },
    ],
  };

  return (
    <main lang={uiLang} className="min-h-screen bg-page text-ink">
      <JsonLd data={breadcrumbJsonLd} />
      <JsonLd data={faqJsonLd} />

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
            <Link href="/guides/from-japan" className="hover:text-accent">
              {tx(
                { en: "ordering from Japan guide", ja: "日本からの取り寄せ手引き", "zh-Hant": "日本代購指南", "zh-Hans": "日本海淘指南", es: "guía para pedir desde Japón" },
                uiLang,
              )}
            </Link>
          </nav>
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-accent">
            {tx(
              {
                en: `Cross-Border Ledger · Live ECB FX · Rules Checked ${IMPORT_RULES_AS_OF}`,
                ja: `越境コスト帳・ECB為替連動・基準確認 ${IMPORT_RULES_AS_OF}`,
                "zh-Hant": `跨境成本帳本・即時ECB匯率・規則核對 ${IMPORT_RULES_AS_OF}`,
                "zh-Hans": `跨境成本账本 · 实时ECB汇率 · 规则核对 ${IMPORT_RULES_AS_OF}`,
                es: `Registro transfronterizo · BCE en vivo · Reglas verificadas ${IMPORT_RULES_AS_OF}`,
              },
              uiLang,
            )}
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-ink">
            {tx(
              {
                en: "Japan & US → UK / EU Landed Card Import Calculator",
                ja: "日本・米国 → UK / EU カード輸入・着地コスト計算機",
                "zh-Hant": "日本與美國 → 英歐卡片進口總成本計算機",
                "zh-Hans": "日本与美国 → 英欧卡牌进口到手成本计算器",
                es: "Calculadora de importación Japón y EE. UU. → UK / UE",
              },
              uiLang,
            )}
          </h1>
          <p className="mt-3 max-w-2xl text-sm sm:text-base leading-relaxed text-ink-muted">
            {tx(
              {
                en: "Japanese sticker prices look cheap until EMS postage, payment FX spreads, 20% import VAT, and courier handling arrive at your door. Model the full landed chain before you order — and test how consolidating multiple singles lowers your per-card cost.",
                ja: "日本の店頭価格は安く見えても、EMS送料、決済為替差、20%輸入VAT、配達時の通関手数料が重なります。注文前に最終総額を確かめ、複数枚の同梱で1枚あたり単価がどれだけ下がるかも試算できます。",
                "zh-Hant": "日本卡面標價看似便宜，但加上EMS郵費、換匯價差、20%進口VAT與快遞清關費後差距不小。下單前先試算完整鏈條，並比較多張合箱如何壓低單卡成本。",
                "zh-Hans": "日本卡店标价看似划算，但叠加EMS邮费、支付汇差、20%进口VAT与快递清关费后差别很大。下单前先算清完整链路，并测算多张合箱能省下多少单卡成本。",
                es: "Los precios en Japón parecen bajos hasta que llegan el envío EMS, el diferencial de cambio, el 20% de IVA de importación y las tasas de mensajería. Simula toda la cadena antes de pedir y comprueba cómo baja el coste al consolidar varias cartas.",
              },
              uiLang,
            )}
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-4 py-8 space-y-10">
        <ImportCostCalculator fxRates={fxRates} uiLang={uiLang} />

        <section className="grid gap-4 border-t border-border-subtle pt-8 sm:grid-cols-2 text-xs text-ink-muted">
          <div className="rounded-lg border border-border-subtle bg-surface p-4 space-y-1.5">
            <h2 className="font-semibold text-sm text-ink">
              {tx(
                {
                  en: "Step-by-step Japan proxy walkthrough",
                  ja: "日本代行での購入手順",
                  "zh-Hant": "日本代購實務步驟",
                  "zh-Hans": "日本代购分步说明",
                  es: "Guía paso a paso para comprar vía proxy en Japón",
                },
                uiLang,
              )}
            </h2>
            <p className="leading-relaxed">
              {tx(
                {
                  en: "Need direct links to all 10 CardRush game stores, Japanese condition ranks (状態A/B), and the full Remambo consolidation flow? Read",
                  ja: "CardRush各タイトル店舗へのリンク、日本の状態表記（状態A/B）、Remambo同梱の流れはこちら：",
                  "zh-Hant": "需要 CardRush 10 個遊戲館連結、日版品相分級（状態A/B）與完整 Remambo 合箱流程？請見",
                  "zh-Hans": "需要 CardRush 10 个游戏馆直达链接、日版品相分级（状態A/B）与完整 Remambo 合箱流程？请看",
                  es: "¿Necesitas enlaces a las 10 tiendas de CardRush, grados japoneses (状態A/B) y el proceso de consolidación en Remambo? Lee",
                },
                uiLang,
              )}{" "}
              <Link href="/guides/from-japan" className="text-accent underline underline-offset-4">
                {tx(
                  {
                    en: "Ordering from Japan →",
                    ja: "日本からの取り寄せ手引き →",
                    "zh-Hant": "從日本訂購指南 →",
                    "zh-Hans": "日本海淘指南 →",
                    es: "Pedir desde Japón →",
                  },
                  uiLang,
                )}
              </Link>
            </p>
          </div>
          <div className="rounded-lg border border-border-subtle bg-surface p-4 space-y-1.5">
            <h2 className="font-semibold text-sm text-ink">
              {tx(
                {
                  en: "Compare against Europe & UK",
                  ja: "欧州・英国出品との見比べ",
                  "zh-Hant": "與歐洲及英國市場對照",
                  "zh-Hans": "与欧洲和英国市场对比",
                  es: "Comparar con Europa y Reino Unido",
                },
                uiLang,
              )}
            </h2>
            <p className="leading-relaxed">
              {tx(
                {
                  en: "Sometimes a UK seller on Cardmarket beats a Tokyo sticker price once VAT and courier fees are counted. See",
                  ja: "VATと通関手数料まで足すと、Cardmarketの英国内出品のほうが安くなることもあります。くわしくは",
                  "zh-Hant": "計入VAT與快遞手續費後，Cardmarket上的英國賣家有時反而比東京標價更實惠。可參考",
                  "zh-Hans": "算上VAT和快递费后，Cardmarket上的英国卖家有时反而比东京标价更划算。可查看",
                  es: "A veces un vendedor británico en Cardmarket supera el precio de Tokio tras sumar IVA y mensajería. Consulta",
                },
                uiLang,
              )}{" "}
              <Link href="/guides/buying" className="text-accent underline underline-offset-4">
                {tx(
                  {
                    en: "Every way to buy a card →",
                    ja: "カードの買い方まとめ →",
                    "zh-Hant": "各式購卡管道指南 →",
                    "zh-Hans": "各类购卡渠道指南 →",
                    es: "Todas las formas de comprar una carta →",
                  },
                  uiLang,
                )}
              </Link>
            </p>
          </div>
        </section>

        <DataPlatformCtaStrip context="import" uiLang={uiLang} />
      </div>
    </main>
  );
}
