import type { Metadata } from "next";
import Link from "next/link";
import { tx } from "@/lib/i18n";
import { getUiLang } from "@/lib/lang-mode-server";
import { topicShareCard } from "@/lib/share-card";
import { JsonLd } from "@/components/site/JsonLd";
import { fetchRates } from "@/lib/fx/rates";
import { GradingRoiCalculator } from "@/components/tools/GradingRoiCalculator";
import { DataPlatformCtaStrip } from "@/components/tools/DataPlatformCtaStrip";
import { GRADING_PRESETS_AS_OF } from "@/lib/calculators/grading-roi";

export async function generateMetadata(): Promise<Metadata> {
  const uiLang = await getUiLang();
  return {
    title: tx(
      {
        en: "Card Grading Breakeven & Expected Value (ROI) Calculator — CGC UK, PSA, BGS | Cambridge TCG",
        ja: "カード鑑定の損益分岐・期待値（ROI）計算機・CGC UK・PSA・BGS | Cambridge TCG",
        "zh-Hant": "卡片評級損益平衡與期望值（ROI）計算機｜CGC UK・PSA・BGS｜Cambridge TCG",
        "zh-Hans": "卡牌评级盈亏平衡与期望值（ROI）计算器 · CGC UK、PSA、BGS | Cambridge TCG",
        es: "Calculadora de punto de equilibrio y valor esperado (ROI) al calificar — CGC UK, PSA, BGS | Cambridge TCG",
      },
      uiLang,
    ),
    description: tx(
      {
        en: "Should you grade a trading card or sell it raw? Calculate expected net profit, opportunity cost vs selling raw today, and the exact Gem-10 hit rate needed to break even across CGC UK (London), PSA, BGS, ACE, and custom grading tiers.",
        ja: "鑑定に出すか、素体のまま売るか。CGC UK（ロンドン）、PSA、BGS、ACE、任意設定で期待純利益、素体売却との差額、損益分岐となる10評価率を逆算します。",
        "zh-Hant": "卡片該送評還是裸賣？針對 CGC UK（倫敦）、PSA、BGS、ACE 與自訂方案，精算預期淨利、對比今日裸賣的機會成本，以及損益平衡所需的 10 分率。",
        "zh-Hans": "卡牌该送评还是裸卖？支持 CGC UK（伦敦）、PSA、BGS、ACE 与自定义档位，计算预期净利、相对今日裸卖的机会成本及保本所需的 10 分率。",
        es: "¿Conviene calificar una carta o venderla sin graduar? Calcula el beneficio neto esperado, el coste de oportunidad frente a venderla hoy en crudo y la tasa exacta de nota 10 necesaria con CGC UK, PSA, BGS, ACE o ajustes propios.",
      },
      uiLang,
    ),
    keywords: [
      "is it worth grading pokemon cards calculator",
      "psa grading roi calculator",
      "cgc uk grading cost calculator",
      "grading breakeven gem rate calculator",
      "should i grade my one piece card",
    ],
    openGraph: {
      title: "Card Grading Breakeven & Expected Value Calculator — Cambridge TCG",
      description:
        "Solve the exact Gem-10 probability needed for slab grading to beat selling your card raw today — with CGC UK, PSA, and custom presets.",
      type: "website",
      siteName: "Cambridge TCG",
      images: [
        topicShareCard(
          "tool-grading-roi",
          "Cambridge TCG Grading Breakeven & Expected Value Calculator with CGC UK London and PSA presets",
        ),
      ],
    },
    alternates: { canonical: "https://cambridgetcg.com/tools/grading-roi" },
  };
}

export default async function GradingRoiPage() {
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
        name: "Grading Breakeven & EV Calculator",
        item: "https://cambridgetcg.com/tools/grading-roi",
      },
    ],
  };

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: "When is it mathematically worth grading a trading card?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Grading only beats selling raw when your realistic probability of scoring a top grade (10), weighted against the lower payouts of a 9 or 8, covers the grading fee, round-trip postage/insurance, and marketplace selling fees. As a quick sanity check, a Grade 10 usually needs to sell for at least 3× the total grading overhead.",
        },
      },
      {
        "@type": "Question",
        name: "How do I estimate my card's chance of getting a 10?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Inspect front and back centering, corners, surface whitening, and print lines before submitting. PSA's published 10 standard requires roughly 55/45 or better front centering; you can measure opposing borders manually using Cambridge TCG's free condition checklist.",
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
            <Link href="/guides/condition/checklist" className="hover:text-accent">
              {tx(
                {
                  en: "condition & centering checklist",
                  ja: "状態・センタリング検品シート",
                  "zh-Hant": "品相與置中檢核表",
                  "zh-Hans": "品相与居中核查表",
                  es: "lista de estado y centrado",
                },
                uiLang,
              )}
            </Link>
          </nav>
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-accent">
            {tx(
              {
                en: `Grading Decision Math · Presets Checked ${GRADING_PRESETS_AS_OF}`,
                ja: `鑑定判断の計算・プリセット確認 ${GRADING_PRESETS_AS_OF}`,
                "zh-Hant": `評級決策模型・方案核對 ${GRADING_PRESETS_AS_OF}`,
                "zh-Hans": `评级决策模型 · 预设核对 ${GRADING_PRESETS_AS_OF}`,
                es: `Cálculo de decisión de calificación · Preajustes verificados ${GRADING_PRESETS_AS_OF}`,
              },
              uiLang,
            )}
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-ink">
            {tx(
              {
                en: "Card Grading Breakeven & Expected Value Calculator",
                ja: "カード鑑定の損益分岐・期待値計算機",
                "zh-Hant": "卡片評級損益平衡與期望值計算機",
                "zh-Hans": "卡牌评级盈亏平衡与期望值计算器",
                es: "Calculadora de equilibrio y valor esperado al calificar",
              },
              uiLang,
            )}
          </h1>
          <p className="mt-3 max-w-2xl text-sm sm:text-base leading-relaxed text-ink-muted">
            {tx(
              {
                en: "Never grade on hope alone. Enter your raw value, grading & postage overhead, expected 10 / 9 / ≤8 prices, and honest condition odds to see both your expected edge over selling raw today and the exact Gem-10 hit rate required to break even.",
                ja: "期待だけで鑑定に出さないために。素体価格、鑑定・送料諸費用、10 / 9 / 8以下の想定相場、現実的な取得確率を入れると、素体売却との期待差額と損益分岐となる10評価率がわかります。",
                "zh-Hant": "別只憑感覺送評。輸入裸卡價、送評與郵保成本、10 / 9 / ≤8 預估價及真實品相機率，立即看清相較今日裸賣的期望優勢與損益平衡所需的 10 分率。",
                "zh-Hans": "别只靠感觉送评。输入裸卡价、评级与邮保成本、10 / 9 / ≤8 预估价及真实品相概率，即刻看清相对今日裸卖的期望优势以及保本所需的 10 分率。",
                es: "No envíes cartas a calificar solo por intuición. Introduce el valor sin graduar, costes de calificación y envío, precios estimados de 10 / 9 / ≤8 y tus probabilidades reales para ver la ventaja esperada y la tasa exacta de 10 necesaria para empatar.",
              },
              uiLang,
            )}
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-4 py-8 space-y-10">
        <GradingRoiCalculator fxRates={fxRates} uiLang={uiLang} />

        <section className="grid gap-4 border-t border-border-subtle pt-8 sm:grid-cols-2 text-xs text-ink-muted">
          <div className="rounded-lg border border-border-subtle bg-surface p-4 space-y-1.5">
            <h2 className="font-semibold text-sm text-ink">
              {tx(
                {
                  en: "Measure centering before you submit",
                  ja: "提出前にセンタリングを測る",
                  "zh-Hant": "送評前先量測置中比例",
                  "zh-Hans": "送评前先测量居中比例",
                  es: "Mide el centrado antes de enviar",
                },
                uiLang,
              )}
            </h2>
            <p className="leading-relaxed">
              {tx(
                {
                  en: "Centering and face whitening are the two quietest 10-killers. Measure opposing borders with",
                  ja: "センタリングのズレと白欠けは、10評価を逃す二大要因です。左右・上下の枠幅はこちらから測れます：",
                  "zh-Hant": "置中偏移與卡面微白點最常讓10分擦身而過。送件前可用以下表單量測對邊寬度：",
                  "zh-Hans": "居中偏移与表面白点是最常见的10分杀手。送评前可用以下表单测量对边边框：",
                  es: "El centrado y el blanqueo de bordes son los dos factores que más notas 10 frustran. Mide los márgenes opuestos con",
                },
                uiLang,
              )}{" "}
              <Link
                href="/guides/condition/checklist"
                className="text-accent underline underline-offset-4"
              >
                {tx(
                  {
                    en: "the manual condition & centering worksheet →",
                    ja: "状態・センタリング検品シート →",
                    "zh-Hant": "手動品相與置中檢核表 →",
                    "zh-Hans": "手动品相与居中核查表 →",
                    es: "la hoja manual de estado y centrado →",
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
                  en: "Compare CGC UK, PSA, BGS & ARS",
                  ja: "CGC UK・PSA・BGS・ARSの比較",
                  "zh-Hant": "比較 CGC UK、PSA、BGS 與 ARS",
                  "zh-Hans": "对比 CGC UK、PSA、BGS 与 ARS",
                  es: "Comparar CGC UK, PSA, BGS y ARS",
                },
                uiLang,
              )}
            </h2>
            <p className="leading-relaxed">
              {tx(
                {
                  en: "Review turnaround trade-offs, UK London domestic grading, and customs handling in",
                  ja: "納期の違い、英国ロンドン国内鑑定、通関の扱いについては、こちらにまとめています：",
                  "zh-Hant": "檢視各機構週期取捨、英國倫敦本地送評與關稅處理，詳見",
                  "zh-Hans": "了解各机构周期权衡、英国伦敦本地送评及清关处理，详见",
                  es: "Revisa los plazos, la calificación local en Londres y el trato aduanero en",
                },
                uiLang,
              )}{" "}
              <Link
                href="/guides/buying#grading"
                className="text-accent underline underline-offset-4"
              >
                {tx(
                  {
                    en: "the buying guide's grading section →",
                    ja: "買い方手引きの鑑定セクション →",
                    "zh-Hant": "購卡指南的評級專節 →",
                    "zh-Hans": "购卡指南的评级章节 →",
                    es: "la sección de calificación de la guía de compra →",
                  },
                  uiLang,
                )}
              </Link>
            </p>
          </div>
        </section>

        <DataPlatformCtaStrip context="grading" uiLang={uiLang} />
      </div>
    </main>
  );
}
