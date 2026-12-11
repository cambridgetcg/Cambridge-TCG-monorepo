import type { Metadata } from "next";
import Link from "next/link";
import { tx } from "@/lib/i18n";
import { getUiLang } from "@/lib/lang-mode-server";
import { topicShareCard } from "@/lib/share-card";
import { JsonLd } from "@/components/site/JsonLd";
import { PullOddsCalculator } from "@/components/tools/PullOddsCalculator";
import { DataPlatformCtaStrip } from "@/components/tools/DataPlatformCtaStrip";
import { PULL_ODDS_AS_OF } from "@/lib/calculators/pull-odds";

export async function generateMetadata(): Promise<Metadata> {
  const uiLang = await getUiLang();
  return {
    title: tx(
      {
        en: "TCG Pull-Rate & Box-Odds Calculator (13 Games) | Cambridge TCG",
        ja: "TCG封入率・ボックス確率計算機（13タイトル） | Cambridge TCG",
        "zh-Hant": "TCG封入率與整盒機率計算機（13款遊戲）｜Cambridge TCG",
        "zh-Hans": "TCG封入率与整盒概率计算器（13款游戏） | Cambridge TCG",
        es: "Calculadora de probabilidades de sobres y cajas TCG (13 juegos) | Cambridge TCG",
      },
      uiLang,
    ),
    description: tx(
      {
        en: "Calculate your real binomial odds of pulling chase cards across packs, booster boxes, and cases in One Piece, Pokémon, Magic, Flesh and Blood, Lorcana, Yu-Gi-Oh!, and 7 more TCGs. Honest confidence ranges, 50%/90% box milestones, and shareable SVG/PNG result cards.",
        ja: "One Piece、Pokémon、Magic、Flesh and Blood、Lorcana、Yu-Gi-Oh!ほか13タイトルで、パック・箱・カートン単位の二項確率を計算できます。信頼幅、50%・90%目安箱数、共有用SVG/PNGカード付き。",
        "zh-Hant": "計算 One Piece、Pokémon、Magic、Flesh and Blood、Lorcana、Yu-Gi-Oh! 等 13 款 TCG 的單包、整盒與原箱二項機率，附實測區間、50%/90% 盒數門檻與可分享 SVG/PNG 結果卡。",
        "zh-Hans": "计算 One Piece、Pokémon、Magic、Flesh and Blood、Lorcana、Yu-Gi-Oh! 等 13 款 TCG 的单包、整盒与整箱二项概率，提供真实区间、50%/90% 盒数节点与可分享 SVG/PNG 结果卡。",
        es: "Calcula probabilidades binomiales reales en sobres, cajas y cartones para One Piece, Pokémon, Magic, Flesh and Blood, Lorcana, Yu-Gi-Oh! y 7 juegos más, con rangos honestos, hitos del 50%/90% y tarjetas SVG/PNG.",
      },
      uiLang,
    ),
    keywords: [
      "tcg pull rate calculator",
      "one piece manga rare odds calculator",
      "pokemon sir pull rate calculator",
      "lorcana enchanted odds calculator",
      "booster box hit probability calculator",
    ],
    openGraph: {
      title: "TCG Pull-Rate & Box-Odds Calculator — Cambridge TCG",
      description:
        "Binomial chase-card probability calculator across 13 audited card games — showing honest conservative-to-optimistic bands where publishers hide odds.",
      type: "website",
      siteName: "Cambridge TCG",
      images: [
        topicShareCard(
          "tool-pull-odds",
          "Cambridge TCG Pull-Rate & Box-Odds Calculator — Binomial probability curve across 13 audited card games",
        ),
      ],
    },
    alternates: { canonical: "https://cambridgetcg.com/tools/pull-odds" },
  };
}

export default async function PullOddsToolPage() {
  const uiLang = await getUiLang();

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: "https://cambridgetcg.com" },
      { "@type": "ListItem", position: 2, name: "Tools", item: "https://cambridgetcg.com/tools" },
      {
        "@type": "ListItem",
        position: 3,
        name: "Pull-Rate & Box-Odds Calculator",
        item: "https://cambridgetcg.com/tools/pull-odds",
      },
    ],
  };

  const appJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "Cambridge TCG Pull-Rate & Box-Odds Calculator",
    url: "https://cambridgetcg.com/tools/pull-odds",
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Any",
    offers: { "@type": "Offer", price: "0", priceCurrency: "GBP" },
  };

  return (
    <main lang={uiLang} className="min-h-screen bg-page text-ink">
      <JsonLd data={breadcrumbJsonLd} />
      <JsonLd data={appJsonLd} />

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
            <Link href="/pulls" className="hover:text-accent">
              {tx(
                { en: "the odds room", ja: "確率、正直に。", "zh-Hant": "機率檔案室", "zh-Hans": "概率档案室", es: "la sala de probabilidades" },
                uiLang,
              )}
            </Link>
            <span className="mx-2">/</span>
            <Link href="/blog/sets" className="hover:text-accent">
              {tx(
                {
                  en: "booster set hit dossiers",
                  ja: "ブースター収録・封入率記事",
                  "zh-Hant": "補充包熱門卡與爆率檔案",
                  "zh-Hans": "补充包热门卡与爆率档案",
                  es: "informes de hits por colección",
                },
                uiLang,
              )}
            </Link>
          </nav>
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-accent">
            {tx(
              {
                en: `Odds Intelligence · 13 Games · Snapshot ${PULL_ODDS_AS_OF}`,
                ja: `封入率データ・13タイトル・時点 ${PULL_ODDS_AS_OF}`,
                "zh-Hant": `封入機率檔案・13款遊戲・快照 ${PULL_ODDS_AS_OF}`,
                "zh-Hans": `封入概率档案 · 13款游戏 · 快照 ${PULL_ODDS_AS_OF}`,
                es: `Inteligencia de probabilidades · 13 juegos · Corte ${PULL_ODDS_AS_OF}`,
              },
              uiLang,
            )}
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-ink">
            {tx(
              {
                en: "Pull-Rate & Chase-Card Odds Calculator",
                ja: "封入率・目当てカード確率計算機",
                "zh-Hant": "封入率與目標卡機率計算機",
                "zh-Hans": "封入率与目标卡概率计算器",
                es: "Calculadora de probabilidades de sobres y cartas clave",
              },
              uiLang,
            )}
          </h1>
          <p className="mt-3 max-w-2xl text-sm sm:text-base leading-relaxed text-ink-muted">
            {tx(
              {
                en: "Know the real odds before you rip a box. Where publishers disclose collation tables (Magic, Flesh and Blood), we use official rates; where publishers hide probabilities (Bandai, Pokémon, Ravensburger), we preserve the honest community range instead of averaging disagreement away.",
                ja: "箱を開ける前に、ほんとうの確率を確かめます。公式が封入表を開示するゲーム（Magic、Flesh and Blood）は公式値を、非公開のゲーム（Bandai、Pokémon、Ravensburger）はばらつきを丸めず実測の幅のまま載せています。",
                "zh-Hant": "開盒前先看清真實機率。發行商公開配率的遊戲（Magic、Flesh and Blood）採用官方數據；未公開的遊戲（Bandai、Pokémon、Ravensburger）保留社群實測區間，不以單一平均掩蓋差異。",
                "zh-Hans": "开盒前先看清真实概率。厂商公布配率的游戏（Magic、Flesh and Blood）采用官方数据；未公布的游戏（Bandai、Pokémon、Ravensburger）保留社区实测区间，不以均值掩盖分歧。",
                es: "Conoce las probabilidades reales antes de abrir una caja. Cuando la editorial publica tasas (Magic, Flesh and Blood) usamos cifras oficiales; cuando no las publica (Bandai, Pokémon, Ravensburger) conservamos el rango real observado por la comunidad.",
              },
              uiLang,
            )}
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-4 py-8 space-y-10">
        <PullOddsCalculator uiLang={uiLang} />

        <section className="grid gap-4 border-t border-border-subtle pt-8 sm:grid-cols-3 text-xs text-ink-muted">
          <div className="rounded-lg border border-border-subtle bg-surface p-4">
            <h2 className="font-semibold text-sm text-ink mb-1">
              {tx(
                {
                  en: "Why 1-in-100 is not 100% in 100 packs",
                  ja: "100分の1が100パックで100%にならない理由",
                  "zh-Hant": "為何 1/100 開 100 包並非 100% 命中",
                  "zh-Hans": "为什么 1/100 开 100 包不是 100% 命中",
                  es: "Por qué 1 de cada 100 no es 100% en 100 sobres",
                },
                uiLang,
              )}
            </h2>
            <p className="leading-relaxed">
              {tx(
                {
                  en: "Under independent draws, opening 100 packs at a 1-in-100 rate gives a 63.4% chance of at least one hit — and a 36.6% chance of pulling zero. Reaching 90% odds takes 230 packs.",
                  ja: "独立試行では、1/100を100パック開けて1枚以上引く確率は63.4%、1枚も出ない確率が36.6%残ります。90%に達するには230パック必要です。",
                  "zh-Hant": "在獨立抽樣下，1/100 機率開 100 包至少中 1 張的機率為 63.4%，仍有 36.6% 機率掛零；要達到 90% 需要 230 包。",
                  "zh-Hans": "在独立抽样下，1/100 概率开 100 包至少中 1 张的概率为 63.4%，仍有 36.6% 的概率零命中；要达到 90% 需要 230 包。",
                  es: "Con extracciones independientes, abrir 100 sobres con probabilidad 1/100 da un 63,4% de lograr al menos un acierto y un 36,6% de cero. Alcanzar el 90% requiere 230 sobres.",
                },
                uiLang,
              )}
            </p>
          </div>
          <div className="rounded-lg border border-border-subtle bg-surface p-4">
            <h2 className="font-semibold text-sm text-ink mb-1">
              {tx(
                {
                  en: "Specific chase vs any tier hit",
                  ja: "特定の1枚ねらいと枠全体のちがい",
                  "zh-Hant": "指定單張與同稀有度任意張的差異",
                  "zh-Hans": "指定单张与同稀有度任意张的区别",
                  es: "Carta clave concreta frente a cualquier acierto del nivel",
                },
                uiLang,
              )}
            </h2>
            <p className="leading-relaxed">
              {tx(
                {
                  en: "Use \"Distinct cards in tier\" when hunting one exact artwork (for example, 1 specific Admiral Manga Rare out of 3 in OP-16, or 1 specific Illustration Rare out of ~13 in a Pokémon set).",
                  ja: "特定の絵柄1枚をねらうときは「枠内の種類数」を入力します（例：OP-16のコミックパラレル3種のうち1枚、PokémonのAR約13種のうち1枚）。",
                  "zh-Hant": "鎖定單一卡圖時請設定同稀有度總張數（例如 OP-16 三張漫畫異圖中的指定 1 張，或 Pokémon 約 13 張插畫稀有中的 1 張）。",
                  "zh-Hans": "瞄准单一卡图时请设置同稀有度总张数（例如 OP-16 三张漫画异画中的指定 1 张，或 Pokémon 约 13 张插画稀有中的 1 张）。",
                  es: "Usa el divisor de cartas distintas en el nivel cuando buscas una ilustración exacta (por ejemplo, 1 Manga Rare concreta entre 3 en OP-16, o 1 Illustration Rare entre ~13 en Pokémon).",
                },
                uiLang,
              )}
            </p>
          </div>
          <div className="rounded-lg border border-border-subtle bg-surface p-4">
            <h2 className="font-semibold text-sm text-ink mb-1">
              {tx(
                {
                  en: "Full 13-game disclosure audit",
                  ja: "13タイトルの封入率開示まとめ",
                  "zh-Hant": "13款遊戲封入率公開核對報告",
                  "zh-Hans": "13款游戏封入率披露核对报告",
                  es: "Auditoría completa de transparencia en 13 juegos",
                },
                uiLang,
              )}
            </h2>
            <p className="leading-relaxed">
              {tx(
                {
                  en: "Want full pack anatomy, god packs, and publisher source links? Read",
                  ja: "パック構成やゴッドパック、公式出典リンクまでくわしく見るなら、こちらから：",
                  "zh-Hant": "想看完整卡包結構、神包機制與發行商原始出處？請閱讀",
                  "zh-Hans": "想看完整卡包结构、神包机制与厂商原始出处？请查看",
                  es: "¿Quieres la anatomía completa de sobres, god packs y enlaces oficiales? Consulta",
                },
                uiLang,
              )}{" "}
              <Link href="/pulls" className="text-accent underline underline-offset-4">
                {tx(
                  {
                    en: "the complete 13-game odds room →",
                    ja: "13タイトルの封入率まとめ →",
                    "zh-Hant": "完整13款遊戲機率檔案室 →",
                    "zh-Hans": "完整13款游戏概率档案室 →",
                    es: "la sala completa de probabilidades →",
                  },
                  uiLang,
                )}
              </Link>
            </p>
          </div>
        </section>

        <DataPlatformCtaStrip context="pull-odds" uiLang={uiLang} />
      </div>
    </main>
  );
}
