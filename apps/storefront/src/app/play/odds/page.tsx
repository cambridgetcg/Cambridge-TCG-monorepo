import type { Metadata } from "next";
import Link from "next/link";
import { tx } from "@/lib/i18n";
import { getUiLang } from "@/lib/lang-mode-server";
import { topicShareCard } from "@/lib/share-card";
import { JsonLd } from "@/components/site/JsonLd";
import { DrawOddsCalculator } from "@/components/tools/DrawOddsCalculator";
import { DataPlatformCtaStrip } from "@/components/tools/DataPlatformCtaStrip";

export async function generateMetadata(): Promise<Metadata> {
  const uiLang = await getUiLang();
  return {
    title: tx(
      {
        en: "TCG Hypergeometric Draw, Mulligan & Prize Calculator — One Piece, Pokémon, MTG, Lorcana | Cambridge TCG",
        ja: "TCG超幾何ドロー・マリガン・サイド落ち確率計算機（One Piece・Pokémon・MTG・Lorcana） | Cambridge TCG",
        "zh-Hant": "TCG 超幾何起手、調度與獎賞卡機率計算機（One Piece・Pokémon・MTG・Lorcana）｜Cambridge TCG",
        "zh-Hans": "TCG 超几何起手、调度与奖赏卡概率计算器（One Piece、Pokémon、MTG、Lorcana） | Cambridge TCG",
        es: "Calculadora hipergeométrica de robo, mulligan y premios TCG — One Piece, Pokémon, MTG, Lorcana | Cambridge TCG",
      },
      uiLang,
    ),
    description: tx(
      {
        en: "Exact hypergeometric opening-hand, mulligan, turn-by-turn, prize-card, and 2-group combo probability calculator built for real TCG rules: One Piece full-hand mulligan, Pokémon 6-prize risk, MTG London mulligan, Lorcana selective alter, and Yu-Gi-Oh!.",
        ja: "実戦のTCGルールに即した超幾何初手・マリガン・ターン経過・サイド落ち・2種コンボ確率計算機。One Piece全引き直し、Pokémonサイド6枚リスク、MTGロンドンマリガン、Lorcana選択交換、Yu-Gi-Oh!対応。",
        "zh-Hant": "依實戰 TCG 規則打造之超幾何起手、調度、逐回合、獎賞卡與雙組件連段機率計算機：支援 One Piece 整手重抽、Pokémon 6 張獎賞卡風險、MTG 倫敦調度、Lorcana 指定換牌與 Yu-Gi-Oh!。",
        "zh-Hans": "按真实 TCG 规则打造的超几何起手、调度、逐回合、奖赏卡与双组件组合概率计算器：支持 One Piece 全手重抽、Pokémon 6 张奖赏卡风险、MTG 伦敦调度、Lorcana 选择性换牌与 Yu-Gi-Oh!。",
        es: "Calculadora hipergeométrica exacta de mano inicial, mulligan, turno a turno, cartas de premio y combos de 2 grupos adaptada a One Piece, Pokémon, MTG, Lorcana y Yu-Gi-Oh!.",
      },
      uiLang,
    ),
    keywords: [
      "one piece tcg mulligan calculator",
      "pokemon prize card probability calculator",
      "lorcana alter mulligan odds calculator",
      "tcg hypergeometric calculator",
      "mtg london mulligan probability calculator",
      "yugioh opening hand combo calculator",
    ],
    openGraph: {
      title: "Game-Aware TCG Hypergeometric Draw & Mulligan Calculator — Cambridge TCG",
      description:
        "Exact opening-hand, mulligan, Pokémon prize-risk, and 2-card combo probabilities tailored to One Piece, Pokémon, Magic, Lorcana, and Yu-Gi-Oh!.",
      type: "website",
      siteName: "Cambridge TCG",
      images: [
        topicShareCard(
          "tool-play-odds",
          "Cambridge TCG Game-Aware Hypergeometric Draw, Mulligan & Pokémon 6-Prize Odds Calculator",
        ),
      ],
    },
    alternates: { canonical: "https://cambridgetcg.com/play/odds" },
  };
}

export default async function PlayDrawOddsPage() {
  const uiLang = await getUiLang();

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: "https://cambridgetcg.com" },
      { "@type": "ListItem", position: 2, name: "Play", item: "https://cambridgetcg.com/play" },
      {
        "@type": "ListItem",
        position: 3,
        name: "Draw & Mulligan Odds",
        item: "https://cambridgetcg.com/play/odds",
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
            <Link href="/play" className="hover:text-accent">
              {tx(
                { en: "← play lobby", ja: "← プレイロビー", "zh-Hant": "← 對戰大廳", "zh-Hans": "← 对战大厅", es: "← sala de juego" },
                uiLang,
              )}
            </Link>
            <span className="mx-2">/</span>
            <Link href="/tools" className="hover:text-accent">
              {tx(
                { en: "all market tools", ja: "市場ツール一覧", "zh-Hant": "所有市場工具", "zh-Hans": "全部市场工具", es: "todas las herramientas" },
                uiLang,
              )}
            </Link>
          </nav>
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-accent">
            {tx(
              {
                en: "Deckbuilding Math · Exact Hypergeometric & Bivariate Combo Engine",
                ja: "デッキ構築の数学・厳密超幾何分布＆2系統コンボ計算エンジン",
                "zh-Hant": "組牌數學・精確超幾何與雙組件連段機率引擎",
                "zh-Hans": "构筑数学 · 精确超几何与双组件组合概率引擎",
                es: "Matemática de mazos · Motor hipergeométrico exacto y combos bivariantes",
              },
              uiLang,
            )}
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-ink">
            {tx(
              {
                en: "TCG Opening-Hand, Mulligan & Prize Odds Calculator",
                ja: "TCG初手・マリガン・サイド落ち確率計算機",
                "zh-Hant": "TCG 起手、調度與獎賞卡機率計算機",
                "zh-Hans": "TCG 起手、调度与奖赏卡概率计算器",
                es: "Calculadora de mano inicial, mulligan y premios TCG",
              },
              uiLang,
            )}
          </h1>
          <p className="mt-3 max-w-2xl text-sm sm:text-base leading-relaxed text-ink-muted">
            {tx(
              {
                en: "Generic hypergeometric calculators ignore how card games actually start. Model One Piece's full-hand redraw, Pokémon's 6-card prize risk (chance your 1-of ACE SPEC is prized), MTG's London Mulligan, Lorcana's selective alter, and exact two-card opening combos.",
                ja: "一般的な超幾何計算機は各タイトルの初手ルールを省いています。One Pieceの全引き直し、Pokémonのサイド6枚落ち（ピン挿しACE SPECのサイド落ち率）、MTGロンドンマリガン、Lorcanaの選択交換、2枚同時引き確率を正確にモデル化します。",
                "zh-Hant": "一般超幾何計算器往往忽略不同卡牌遊戲的開局規則。本工具完整模擬 One Piece 整手重抽、Pokémon 6 張獎賞卡風險（單張 ACE SPEC 沉底機率）、MTG 倫敦調度、Lorcana 指定換牌與精確雙卡起手連段。",
                "zh-Hans": "通用超几何计算器常忽略不同卡牌游戏的开局规则。这里精确建模 One Piece 全手重抽、Pokémon 6 张奖赏卡风险（单张 ACE SPEC 沉底概率）、MTG 伦敦调度、Lorcana 选择性换牌与精确双卡起手组合。",
                es: "Las calculadoras hipergeométricas genéricas ignoran cómo empiezan realmente las partidas. Modela el robo completo de One Piece, los 6 premios de Pokémon (riesgo de que tu ACE SPEC única quede en premios), el mulligan de Londres en MTG, el cambio selectivo de Lorcana y combos exactos de dos cartas.",
              },
              uiLang,
            )}
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-4 py-8 space-y-10">
        <DrawOddsCalculator uiLang={uiLang} />

        <section className="grid gap-4 border-t border-border-subtle pt-8 sm:grid-cols-3 text-xs text-ink-muted">
          <div className="rounded-lg border border-border-subtle bg-surface p-4 space-y-1">
            <h2 className="font-semibold text-sm text-ink">
              {tx(
                {
                  en: "Why Lorcana Alter beats full mulligans",
                  ja: "Lorcanaの選択交換が全引き直しより強い理由",
                  "zh-Hant": "為何 Lorcana 指定換牌優於整手重抽",
                  "zh-Hans": "为什么 Lorcana 选择性换牌优于全手重抽",
                  es: "Por qué el cambio selectivo de Lorcana supera al mulligan completo",
                },
                uiLang,
              )}
            </h2>
            <p className="leading-relaxed">
              {tx(
                {
                  en: "Because Lorcana lets you keep hits and draw fresh replacements from the remaining 53 cards without reshuffling the misses back in, altering all 7 cards for a 1-hit target gives the exact same odds as seeing 14 distinct cards.",
                  ja: "Lorcanaでは欲しい札を残し、戻す札を山札に戻す前に残り53枚から補充するため、1枚以上狙いで7枚すべて交換したときの確率は14枚の重複なしドローと完全に一致します。",
                  "zh-Hant": "由於 Lorcana 允許保留命中牌，並在將未中牌洗回前直接從剩餘 53 張補抽，針對單一目標全換 7 張的機率完全等同於看過 14 張不重複的牌。",
                  "zh-Hans": "由于 Lorcana 允许保留命中牌，并在洗回未中牌前先从剩余 53 张补抽，针对单一目标全换 7 张的概率完全等同于看过 14 张不重复的牌。",
                  es: "Como Lorcana te permite conservar aciertos y robar reemplazos de las 53 cartas restantes antes de barajar los descartes, cambiar las 7 cartas buscando 1 acierto equivale exactamente a ver 14 cartas distintas.",
                },
                uiLang,
              )}
            </p>
          </div>
          <div className="rounded-lg border border-border-subtle bg-surface p-4 space-y-1">
            <h2 className="font-semibold text-sm text-ink">
              {tx(
                {
                  en: "Pokémon Prize Math",
                  ja: "Pokémonサイド落ちの確率",
                  "zh-Hant": "Pokémon 獎賞卡機率",
                  "zh-Hans": "Pokémon 奖赏卡概率",
                  es: "Matemática de premios en Pokémon",
                },
                uiLang,
              )}
            </h2>
            <p className="leading-relaxed">
              {tx(
                {
                  en: "A 1-of card in a 60-card deck lands in your 6 Prize Cards exactly 10.0% of games. Running 2 copies drops the chance of prizing *all* copies to 0.85%.",
                  ja: "60枚デッキの1枚採用カードがサイド6枚に落ちる確率はちょうど10.0%。2枚採用にすると全枚数がサイド落ちする確率は0.85%まで下がります。",
                  "zh-Hant": "60 張牌組中的單張（1-of）有整整 10.0% 機率落入 6 張獎賞卡；投入 2 張後，全部沉底的機率會降至 0.85%。",
                  "zh-Hans": "60 张卡组中的单张（1-of）有整整 10.0% 的概率落入 6 张奖赏卡；投入 2 张后，全部沉底的概率会降至 0.85%。",
                  es: "Una carta a 1 copia en un mazo de 60 cae en tus 6 premios exactamente el 10,0% de las partidas. Llevar 2 copias reduce la probabilidad de perder todas las copias en premios al 0,85%.",
                },
                uiLang,
              )}
            </p>
          </div>
          <div className="rounded-lg border border-border-subtle bg-surface p-4 space-y-1">
            <h2 className="font-semibold text-sm text-ink">
              {tx(
                {
                  en: "Check legality & banlists",
                  ja: "構築ルールと禁止制限を確認",
                  "zh-Hant": "檢查賽制合法性與禁卡表",
                  "zh-Hans": "核验赛制合法性与禁限表",
                  es: "Comprueba legalidad y listas de prohibidas",
                },
                uiLang,
              )}
            </h2>
            <p className="leading-relaxed">
              {tx(
                {
                  en: "Verify copy limits and current banned/restricted cards in",
                  ja: "同名枚数上限や最新の禁止・制限カードの確認には",
                  "zh-Hant": "核對同名張數上限與最新禁限卡表，請使用",
                  "zh-Hans": "核对同名张数上限与最新禁限卡表，请使用",
                  es: "Verifica límites de copias y cartas prohibidas o restringidas en",
                },
                uiLang,
              )}{" "}
              <Link href="/play/deck-check" className="text-accent underline underline-offset-4">
                {tx(
                  { en: "Deck Checker", ja: "デッキチェッカー", "zh-Hant": "牌組檢查器", "zh-Hans": "卡组校验器", es: "Comprobador de mazos" },
                  uiLang,
                )}
              </Link>{" "}
              {tx({ en: "and", ja: "と", "zh-Hant": "與", "zh-Hans": "与", es: "y" }, uiLang)}{" "}
              <Link href="/play/banlist" className="text-accent underline underline-offset-4">
                {tx(
                  { en: "Banlist Reference →", ja: "禁止制限リスト →", "zh-Hant": "禁限表參考 →", "zh-Hans": "禁限表参考 →", es: "Referencia de prohibidas →" },
                  uiLang,
                )}
              </Link>
            </p>
          </div>
        </section>

        <DataPlatformCtaStrip context="draw-odds" uiLang={uiLang} />
      </div>
    </main>
  );
}
