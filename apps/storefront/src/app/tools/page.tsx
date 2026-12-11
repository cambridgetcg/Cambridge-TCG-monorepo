import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { tx, type Poly } from "@/lib/i18n";
import { getUiLang } from "@/lib/lang-mode-server";
import { topicShareCard } from "@/lib/share-card";
import { JsonLd } from "@/components/site/JsonLd";
import { TopicIconBadge, type TopicIconKind } from "@/components/editorial/TopicIcons";
import { PUBLIC_ORIGIN } from "@/lib/public-discovery";
import { DataPlatformCtaStrip } from "@/components/tools/DataPlatformCtaStrip";

export async function generateMetadata(): Promise<Metadata> {
  const uiLang = await getUiLang();
  const title = tx(
    {
      en: "TCG Market Tools & Calculators — Pull Odds, Japan Import, Seller Margin, Grading ROI | Cambridge TCG",
      ja: "TCG市場ツールと計算機・封入率・日本輸入・出品収支・鑑定採算 | Cambridge TCG",
      "zh-Hant": "TCG市場工具與計算機｜封入機率、日本進口、賣家利潤、鑑定損益｜Cambridge TCG",
      "zh-Hans": "TCG市场工具与计算器 · 抽卡概率、日本进口、卖家利润、评级回报 | Cambridge TCG",
      es: "Herramientas y calculadoras TCG — Probabilidades, importación, margen y calificación | Cambridge TCG",
    },
    uiLang,
  );
  const description = tx(
    {
      en: "Free browser-local calculators for trading card collectors, cross-border buyers, vendors, and competitive players: pull-rate probability, Japan/US to UK/EU import cost with live ECB FX, seller fee margins, card-show buylist quotes, grading breakeven EV, and hypergeometric draw odds.",
      ja: "コレクター、海外購入者、ショップ、対戦プレイヤーのためのブラウザ完結・無料の計算機群。封入率、ECB為替連動の輸入コスト、販売手数料と買取査定、鑑定の損益分岐、初手ドロー確率をその場で計算できます。",
      "zh-Hant": "免登入、於瀏覽器本機運算的免費TCG計算機：抽卡機率、連動ECB即時匯率的日美進口成本、多平台賣家手續費與展場收卡台、鑑定損益平衡點，以及超幾何起手抽牌機率。",
      "zh-Hans": "免登录、在浏览器本地运行的免费TCG计算器：抽卡概率、联动ECB实时汇率的日美进口成本、多平台卖家手续费与卡展收卡报价、评级盈亏平衡点及超几何起手抽牌概率。",
      es: "Calculadoras gratuitas y locales en el navegador para coleccionistas, compradores internacionales, vendedores y jugadores: probabilidades de sobres, importación desde Japón/EE. UU. con tipos del BCE, márgenes de venta, mesa de compra, punto de equilibrio de calificación y probabilidades hipergeométricas.",
    },
    uiLang,
  );
  return {
    title,
    description,
    keywords: [
      "tcg calculators",
      "one piece pull rate calculator",
      "japan card import vat calculator uk",
      "cardmarket ebay seller fee calculator",
      "tcg grading roi calculator",
      "tcg hypergeometric mulligan calculator",
    ],
    openGraph: {
      title: tx(
        {
          en: "TCG Market Tools & Calculators — Cambridge TCG",
          ja: "TCG市場ツールと計算機 — Cambridge TCG",
          "zh-Hant": "TCG市場工具與計算機 — Cambridge TCG",
          "zh-Hans": "TCG市场工具与计算器 — Cambridge TCG",
          es: "Herramientas y calculadoras TCG — Cambridge TCG",
        },
        uiLang,
      ),
      description,
      type: "website",
      siteName: "Cambridge TCG",
      images: [
        topicShareCard(
          "tool-pull-odds",
          "Cambridge TCG Market Tools & Calculators — Pull odds, Japan import VAT, seller fees, and grading EV",
        ),
      ],
    },
    alternates: { canonical: `${PUBLIC_ORIGIN}/tools` },
  };
}

interface ToolEntry {
  num: string;
  href: string;
  audience: Poly;
  title: Poly;
  badge: Poly;
  stockSlug: string;
  coverAlt: string;
  icon: TopicIconKind;
  tone: "accent" | "ok" | "warning" | "secondary";
  description: Poly;
  highlights: readonly Poly[];
}

const TIER_ONE_TOOLS: readonly ToolEntry[] = [
  {
    num: "01",
    audience: {
      en: "Collectors & Pack Rippers",
      ja: "コレクター・開封する人",
      "zh-Hant": "藏家與開包玩家",
      "zh-Hans": "藏家与开包玩家",
      es: "Coleccionistas y apertura de sobres",
    },
    title: {
      en: "Pull-Rate & Chase-Card Odds Calculator",
      ja: "封入率・目当てカード確率計算",
      "zh-Hant": "封入率與目標卡機率計算機",
      "zh-Hans": "封入率与目标卡概率计算器",
      es: "Calculadora de probabilidades de sobres y cartas clave",
    },
    href: "/tools/pull-odds",
    badge: {
      en: "13 Audited Games",
      ja: "13タイトル収録",
      "zh-Hant": "13款核對遊戲",
      "zh-Hans": "13款核对游戏",
      es: "13 juegos auditados",
    },
    stockSlug: "tool-pull-odds",
    coverAlt:
      "Binomial hit probability curve across 1 to 12 booster boxes with 50% and 90% confidence markers.",
    icon: "odds",
    tone: "secondary",
    description: {
      en: "Calculate exact binomial odds across packs, boxes, and cases using Cambridge TCG's audited 13-game pull snapshot — preserving honest source ranges where publishers hide rates.",
      ja: "13タイトルの検証済み封入データを使い、パック・箱・カートン単位の二項確率を算出します。非公開ゲームは幅のまま正直に残します。",
      "zh-Hant": "依據Cambridge TCG核對的13款遊戲封入快照，精算單包、整盒與原箱的二項分布機率；發行商未公開的項目保留實測區間。",
      "zh-Hans": "基于Cambridge TCG核对的13款游戏封入快照，精确计算单包、整盒与整箱的二项概率；厂商未公开的项目保留真实区间。",
      es: "Calcula probabilidades binomiales exactas por sobre, caja o cartón con el registro auditado de 13 juegos de Cambridge TCG, conservando rangos honestos cuando las editoriales no publican tasas.",
    },
    highlights: [
      {
        en: "50% & 90% box milestones",
        ja: "50%・90%到達の目安箱数",
        "zh-Hant": "50% 與 90% 命中箱數門檻",
        "zh-Hans": "50% 与 90% 命中盒数节点",
        es: "Hitos del 50% y 90% por caja",
      },
      {
        en: "Specific chase card pool divider",
        ja: "特定1枚ねらいの枠内分割",
        "zh-Hant": "指定單張目標卡分母拆算",
        "zh-Hans": "指定单张目标卡池分母拆算",
        es: "Divisor para una carta clave concreta",
      },
      {
        en: "Shareable 16:9 SVG/PNG card",
        ja: "共有用16:9 SVG/PNG書き出し",
        "zh-Hant": "可分享 16:9 SVG/PNG 結果卡",
        "zh-Hans": "可分享 16:9 SVG/PNG 结果卡",
        es: "Tarjeta compartible 16:9 en SVG/PNG",
      },
    ],
  },
  {
    num: "02",
    audience: {
      en: "UK / EU ↔ Japan / US Buyers",
      ja: "UK / EU ↔ 日本・米国購入",
      "zh-Hant": "英歐 ↔ 日美跨境買家",
      "zh-Hans": "英欧 ↔ 日美跨境买家",
      es: "Compradores UK/UE ↔ Japón/EE. UU.",
    },
    title: {
      en: "Cross-Border Landed Card Import Calculator",
      ja: "海外カード輸入・総着地コスト計算",
      "zh-Hant": "跨境卡片進口總成本計算機",
      "zh-Hans": "跨境卡牌进口到手成本计算器",
      es: "Calculadora de coste total de importación",
    },
    href: "/tools/import-calculator",
    badge: {
      en: "Live ECB FX",
      ja: "ECB為替連動",
      "zh-Hant": "即時ECB匯率",
      "zh-Hans": "实时ECB汇率",
      es: "BCE en vivo",
    },
    stockSlug: "tool-import-calculator",
    coverAlt:
      "Door-to-door landed card import cost breakdown with live ECB exchange rates, proxy fees, and UK £135 VAT threshold check.",
    icon: "import",
    tone: "accent",
    description: {
      en: "Compute true door-to-door landed cost from Japan (CardRush via proxy) or the US into the UK or EU: live ECB exchange rates, proxy fees, EMS shipping, £135/€150 duty tests, 20% VAT, and per-card consolidation math.",
      ja: "日本（代行経由のCardRushなど）や米国からUK・EUへ取り寄せた際の最終総額を試算します。ECB為替、代行料、EMS送料、£135/€150関税基準、20% VAT、同梱1枚あたり単価まで一括計算。",
      "zh-Hant": "試算從日本（經代購於CardRush下單）或美國寄至英國與歐盟的實付總成本：即時ECB匯率、代購手續費、EMS運費、£135/€150關稅門檻、20%增值稅與合箱單張攤提。",
      "zh-Hans": "核算从日本（经代购在CardRush下单）或美国寄往英国和欧盟的真实到手价：实时ECB汇率、代购费、EMS运费、£135/€150关税阈值、20%增值税与合箱单卡摊薄。",
      es: "Calcula el coste real puerta a puerta desde Japón (CardRush vía proxy) o EE. UU. hacia Reino Unido o la UE: tipos del BCE, comisión proxy, envío EMS, umbrales de £135/€150, 20% de IVA y ahorro por consolidación.",
    },
    highlights: [
      {
        en: "Remambo & custom proxy presets",
        ja: "Remambo・任意代行プリセット",
        "zh-Hant": "Remambo 與自訂代購預設",
        "zh-Hans": "Remambo 与自定义代购预设",
        es: "Preajustes de Remambo y proxy propio",
      },
      {
        en: "UK £135 & EU €150 duty check",
        ja: "英国£135・EU €150関税判定",
        "zh-Hant": "英國 £135 與歐盟 €150 關稅檢核",
        "zh-Hans": "英国 £135 与欧盟 €150 关税核验",
        es: "Control arancelario UK £135 y UE €150",
      },
      {
        en: "Per-card consolidation savings",
        ja: "まとめ買い1枚単価の圧縮試算",
        "zh-Hant": "多張合箱單卡節省試算",
        "zh-Hans": "多卡合箱单张省费试算",
        es: "Ahorro por consolidación por carta",
      },
    ],
  },
  {
    num: "03",
    audience: {
      en: "LGS, Show Vendors & Sellers",
      ja: "ショップ・イベント出店・出品者",
      "zh-Hant": "卡店、展場攤商與賣家",
      "zh-Hans": "卡店、卡展摊主与卖家",
      es: "Tiendas, expositores y vendedores",
    },
    title: {
      en: "Seller Fee Comparator & Card-Show Buylist Desk",
      ja: "販売手数料比較・イベント買取デスク",
      "zh-Hant": "賣家手續費比較與展場收卡台",
      "zh-Hans": "卖家手续费对比与卡展收卡台",
      es: "Comparador de comisiones y mesa de compra en eventos",
    },
    href: "/tools/seller-margin",
    badge: {
      en: "7 Channels + Buylist",
      ja: "7販路＋買取査定",
      "zh-Hant": "7大管道＋收卡報價",
      "zh-Hans": "7大渠道＋收卡报价",
      es: "7 canales + mesa de compra",
    },
    stockSlug: "tool-seller-margin",
    coverAlt:
      "Seven-channel trading card seller fee comparator and instant cash or store-trade buylist quote desk.",
    icon: "margin",
    tone: "ok",
    description: {
      en: "Compare net payout, fees, profit, and ROI across Cardmarket (€100 fee cap enforced), eBay, TCGplayer, Whatnot, and in-person card shows — plus a fast multi-card cash/trade buylist desk with condition step-downs.",
      ja: "Cardmarket（上限€100反映）、eBay、TCGplayer、Whatnot、店頭・即売会の手取り額と利益率を横並び比較。状態別係数つきの複数枚・現金／下取り査定にも対応します。",
      "zh-Hant": "並排比較Cardmarket（內建€100手續費上限）、eBay、TCGplayer、Whatnot與實體卡展的實收、費用、利潤與報酬率，另附品相係數多卡現金／換卡報價台。",
      "zh-Hans": "横向对比Cardmarket（已计入€100佣金封顶）、eBay、TCGplayer、Whatnot与线下卡展的净入账、费用、利润和回报率，另带品相折算的多卡现金/置换报价台。",
      es: "Compara cobro neto, comisiones, beneficio y ROI entre Cardmarket (con tope de €100), eBay, TCGplayer, Whatnot y eventos presenciales, más una mesa rápida de compra en efectivo o intercambio por estado.",
    },
    highlights: [
      {
        en: "Cardmarket €100 cap enforced",
        ja: "Cardmarket手数料上限€100対応",
        "zh-Hant": "精準套用 Cardmarket €100 上限",
        "zh-Hans": "精确套用 Cardmarket €100 封顶",
        es: "Tope de €100 de Cardmarket aplicado",
      },
      {
        en: "Multi-card cash/trade desk",
        ja: "複数枚の現金・下取り一括査定",
        "zh-Hant": "多張卡片現金／換卡報價台",
        "zh-Hans": "多卡现金/置换快捷报价台",
        es: "Mesa multicarta efectivo/intercambio",
      },
      {
        en: "NM/LP/MP/HP/DMG multipliers",
        ja: "NM/LP/MP/HP/DMG状態係数",
        "zh-Hant": "NM/LP/MP/HP/DMG 品相係數",
        "zh-Hans": "NM/LP/MP/HP/DMG 品相系数",
        es: "Multiplicadores NM/LP/MP/HP/DMG",
      },
    ],
  },
  {
    num: "04",
    audience: {
      en: "Slab Submitters & Graders",
      ja: "鑑定に出すコレクター",
      "zh-Hant": "送評藏家與評級賣家",
      "zh-Hans": "送评藏家与评级卖家",
      es: "Envíos a calificación y coleccionistas",
    },
    title: {
      en: "Grading Breakeven & Expected Value Calculator",
      ja: "鑑定の損益分岐・期待値計算",
      "zh-Hant": "評級損益平衡與期望值計算機",
      "zh-Hans": "评级盈亏平衡与期望值计算器",
      es: "Calculadora de punto de equilibrio y valor esperado al calificar",
    },
    href: "/tools/grading-roi",
    badge: {
      en: "CGC UK · PSA · Custom",
      ja: "CGC UK・PSA・任意設定",
      "zh-Hant": "CGC UK・PSA・自訂",
      "zh-Hans": "CGC UK · PSA · 自定义",
      es: "CGC UK · PSA · Personalizado",
    },
    stockSlug: "tool-grading-roi",
    coverAlt:
      "Expected value breakeven chart solving the exact Gem-10 hit rate needed to beat selling a card raw today.",
    icon: "grading",
    tone: "warning",
    description: {
      en: "Solve the exact Gem-10 hit rate required to beat selling a card raw today. Includes verified CGC UK London and PSA Regular presets, live FX conversion, selling fees, and customizable 10 / 9 / ≤8 odds.",
      ja: "素体でいま売る場合を上回るために必要な10評価率を逆算します。CGC UKロンドン・PSA Regularプリセット、ECB為替、販売手数料、10/9/8以下の確率配分を自由に調整できます。",
      "zh-Hant": "反推評級超越今日裸卡賣價所需的10分命中率。內建已核對的CGC UK倫敦與PSA Regular方案、即時匯率換算、售出費用，以及可調的10 / 9 / ≤8機率。",
      "zh-Hans": "反推评级跑赢今日裸卡售价所需的10分率。内置核对过的CGC UK伦敦与PSA Regular档位、实时汇率、售出手续费及可自定义10 / 9 / ≤8概率。",
      es: "Calcula la tasa exacta de nota 10 necesaria para superar la venta en crudo hoy. Incluye preajustes de CGC UK Londres y PSA Regular, divisas en vivo, comisiones de venta y probabilidades editables de 10 / 9 / ≤8.",
    },
    highlights: [
      {
        en: "Exact breakeven 10% rate",
        ja: "損益分岐となる10取得率を逆算",
        "zh-Hant": "精算損益平衡10分率",
        "zh-Hans": "精确反推保本10分率",
        es: "Tasa exacta de equilibrio de nota 10",
      },
      {
        en: "Edge vs selling raw today",
        ja: "素体売却との期待差額を表示",
        "zh-Hant": "對比今日裸賣的期望優勢",
        "zh-Hans": "对比今日裸卖的期望差值",
        es: "Ventaja frente a vender en crudo hoy",
      },
      {
        en: "3× overhead sanity check",
        ja: "総経費3倍ラインの目安判定",
        "zh-Hant": "3倍成本合理性檢查",
        "zh-Hans": "3倍成本合理性检验",
        es: "Comprobación rápida de 3× costes",
      },
    ],
  },
  {
    num: "05",
    audience: {
      en: "Competitive Players & Deckbuilders",
      ja: "対戦プレイヤー・デッキ構築",
      "zh-Hant": "競技玩家與組牌者",
      "zh-Hans": "竞技牌手与构筑玩家",
      es: "Jugadores competitivos y constructores de mazos",
    },
    title: {
      en: "Game-Aware Hypergeometric Draw & Mulligan Odds",
      ja: "ルール対応・超幾何ドローとマリガン確率",
      "zh-Hant": "分遊戲超幾何起手與調度機率",
      "zh-Hans": "分游戏超几何起手与调度概率",
      es: "Probabilidades hipergeométricas de robo y mulligan por juego",
    },
    href: "/play/odds",
    badge: {
      en: "One Piece · Pokémon · MTG · Lorcana",
      ja: "One Piece・Pokémon・MTG・Lorcana",
      "zh-Hant": "One Piece・Pokémon・MTG・Lorcana",
      "zh-Hans": "One Piece · Pokémon · MTG · Lorcana",
      es: "One Piece · Pokémon · MTG · Lorcana",
    },
    stockSlug: "tool-play-odds",
    coverAlt:
      "Opening 5-card hand and bivariate hypergeometric combo probability readout for One Piece, Pokémon, MTG, and Lorcana.",
    icon: "deck",
    tone: "accent",
    description: {
      en: "Exact opening-hand, turn-by-turn, and 2-group combo probabilities tailored to real game rules: One Piece full-hand mulligan, Pokémon 6-prize risk, MTG London mulligan, and Lorcana selective alter.",
      ja: "実戦ルールに即した初手・ターン経過・2種コンボの正確な確率を算出します。One Pieceの引き直し、Pokémonのサイド落ち、MTGロンドンマリガン、Lorcanaの選択交換に対応。",
      "zh-Hant": "貼合實際規則計算起手、逐回合抽牌與雙組件連段機率：支援One Piece整手重抽、Pokémon 6張獎賞卡風險、MTG倫敦調度與Lorcana指定換牌。",
      "zh-Hans": "按真实规则精确计算起手、逐回合抽牌与双组件组合概率：支持One Piece全手重抽、Pokémon 6张奖赏卡风险、MTG伦敦调度与Lorcana选择性换牌。",
      es: "Probabilidades exactas de mano inicial, turno a turno y combos de 2 grupos adaptadas a reglas reales: mulligan completo de One Piece, 6 premios de Pokémon, mulligan de Londres en MTG y cambio selectivo de Lorcana.",
    },
    highlights: [
      {
        en: "Pokémon prized-out probability",
        ja: "Pokémonサイド落ち確率",
        "zh-Hant": "Pokémon 獎賞卡沉底機率",
        "zh-Hans": "Pokémon 奖赏卡沉底概率",
        es: "Probabilidad de cartas en premios de Pokémon",
      },
      {
        en: "Lorcana selective alter math",
        ja: "Lorcana選択交換の厳密計算",
        "zh-Hant": "Lorcana 選擇性換牌精算",
        "zh-Hans": "Lorcana 选择性换牌精算",
        es: "Cálculo de cambio selectivo en Lorcana",
      },
      {
        en: "2-group bivariate combo check",
        ja: "2系統コンボ同時引き判定",
        "zh-Hant": "雙組件聯合命中檢驗",
        "zh-Hans": "双组件联合抽中检验",
        es: "Verificación de combo bivariante",
      },
    ],
  },
  {
    num: "06",
    audience: {
      en: "Developers & Catalog Operators",
      ja: "開発者・目録運用者",
      "zh-Hant": "開發者與目錄維護者",
      "zh-Hans": "开发者与目录维护者",
      es: "Desarrolladores y operadores de catálogo",
    },
    title: {
      en: "CTCG-SKU-v1 Identifier Validator",
      ja: "CTCG-SKU-v1 識別子バリデータ",
      "zh-Hant": "CTCG-SKU-v1 識別碼驗證器",
      "zh-Hans": "CTCG-SKU-v1 标识符校验器",
      es: "Validador de identificadores CTCG-SKU-v1",
    },
    href: "/standards/validator",
    badge: {
      en: "CC0 Open Standard",
      ja: "CC0 公開標準",
      "zh-Hant": "CC0 開放標準",
      "zh-Hans": "CC0 开放标准",
      es: "Estándar abierto CC0",
    },
    stockSlug: "tool-sku-validator",
    coverAlt:
      "Canonical GAME-SET-NUM-LANG-VAR card identifier syntax parser validated against the CC0 CTCG-SKU-v1 specification.",
    icon: "code",
    tone: "secondary",
    description: {
      en: "Validate canonical GAME-SET-NUM-LANG-VAR card identifier syntax locally or over the public read-only JSON endpoint so printings and variants stay aligned across marketplaces.",
      ja: "共通SKU構文GAME-SET-NUM-LANG-VARをブラウザまたは公開読み取り専用JSONエンドポイントで検証し、市場間で版・パラレル表記を揃えます。",
      "zh-Hant": "於本機或公開唯讀 JSON 端點驗證標準 GAME-SET-NUM-LANG-VAR 卡片識別碼語法，讓跨平台印刷版與異圖版本維持一致。",
      "zh-Hans": "在本地或公开只读 JSON 端点校验规范的 GAME-SET-NUM-LANG-VAR 卡牌标识符语法，确保跨市场版本与异画对齐。",
      es: "Valida la sintaxis canónica GAME-SET-NUM-LANG-VAR localmente o en el endpoint JSON público de solo lectura para alinear ediciones y variantes entre mercados.",
    },
    highlights: [
      {
        en: "Canonical 5-token SKU grammar",
        ja: "5トークン正規SKU構文",
        "zh-Hant": "標準 5 段式 SKU 語法",
        "zh-Hans": "规范 5 段式 SKU 语法",
        es: "Gramática SKU canónica de 5 tokens",
      },
      {
        en: "Prevents base vs alt-art collisions",
        ja: "通常版とパラレル版の衝突を防止",
        "zh-Hant": "避免普通版與異圖版混用衝突",
        "zh-Hans": "防止普通版与异画版编号冲突",
        es: "Evita colisiones entre base y arte alternativo",
      },
      {
        en: "CC0 public-domain spec",
        ja: "CC0パブリックドメイン仕様",
        "zh-Hant": "CC0 公有領域標準規範",
        "zh-Hans": "CC0 公有领域规范",
        es: "Especificación de dominio público CC0",
      },
    ],
  },
];

interface CompanionEntry {
  href: string;
  icon: TopicIconKind;
  title: Poly;
  detail: Poly;
}

const COMPANION_TOOLS: readonly CompanionEntry[] = [
  {
    title: {
      en: "Card Condition Checklist & Centering Ratios",
      ja: "カード状態チェックリスト・センタリング比",
      "zh-Hant": "卡片品相檢核表與置中比例",
      "zh-Hans": "卡牌品相核查表与居中比例",
      es: "Lista de estado de carta y proporciones de centrado",
    },
    href: "/guides/condition/checklist",
    icon: "checklist",
    detail: {
      en: "Printable manual inspection worksheet with front/back border ratio arithmetic.",
      ja: "表裏の枠幅比をそのまま計算できる、印刷対応の検品シート。",
      "zh-Hant": "可列印的手動檢視表單，內建正反面邊框比例換算。",
      "zh-Hans": "可打印的手动核查表，支持正反面边框居中比例计算。",
      es: "Hoja de inspección manual imprimible con cálculo de proporciones de bordes delanteros y traseros.",
    },
  },
  {
    title: {
      en: "TCG Infographics & Export Studio",
      ja: "TCGインフォグラフィック書き出し工坊",
      "zh-Hant": "TCG資訊圖表與匯出工坊",
      "zh-Hans": "TCG信息图与导出工坊",
      es: "Estudio de infografías y exportación TCG",
    },
    href: "/infographics",
    icon: "chart",
    detail: {
      en: "Export publication-ready SVG & PNG charts in 16:9, 4:5, and 9:16.",
      ja: "16:9・4:5・9:16の掲載用SVG/PNG図表を書き出せます。",
      "zh-Hant": "匯出16:9、4:5與9:16可直接發佈的SVG與PNG圖表。",
      "zh-Hans": "导出16:9、4:5与9:16可直接发布的SVG和PNG图表。",
      es: "Exporta gráficos SVG y PNG listos para publicar en 16:9, 4:5 y 9:16.",
    },
  },
  {
    title: {
      en: "Deck Legality Checker & Banlist",
      ja: "デッキ構築ルール・禁止制限チェッカー",
      "zh-Hant": "牌組賽制合法性與禁卡表檢查",
      "zh-Hans": "卡组赛制合法性与禁限表校验",
      es: "Comprobador de legalidad de mazos y lista de prohibidas",
    },
    href: "/play/deck-check",
    icon: "shield",
    detail: {
      en: "Verify deck counts and format legality alongside live banlist references.",
      ja: "枚数規定とフォーマット適合を最新の禁止制限参照とあわせて確認します。",
      "zh-Hant": "搭配最新禁限表參考，核對牌組張數與賽制合法性。",
      "zh-Hans": "对照最新禁限表参考，核验卡组张数与赛制合法性。",
      es: "Verifica el conteo de cartas y la legalidad de formato junto a las referencias de prohibiciones.",
    },
  },
  {
    title: {
      en: "TCG Market Playbooks & Field Notes",
      ja: "TCG市場プレイブック・実務ノート",
      "zh-Hant": "TCG 市場實戰指南與筆記",
      "zh-Hans": "TCG 市场实战指南与笔记",
      es: "Guías de mercado TCG y notas de campo",
    },
    href: "/blog",
    icon: "book",
    detail: {
      en: "Worked 2026 guides on £135 import VAT, PSA vs CGC UK, seller fees, and pull rates.",
      ja: "£135輸入VAT、PSA対CGC UK、販売手数料、封入率を数値つきで解説する2026年ガイド。",
      "zh-Hant": "含實算案例的 2026 指南：英國 £135 進口稅、PSA 對比 CGC UK、平台手續費與封入率。",
      "zh-Hans": "带实算案例的 2026 指南：英国 £135 进口税、PSA 对比 CGC UK、卖家手续费与封入率。",
      es: "Guías 2026 con cálculos reales sobre IVA de importación £135, PSA vs CGC UK, comisiones y probabilidades.",
    },
  },
];

export default async function ToolsHubPage() {
  const uiLang = await getUiLang();

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: PUBLIC_ORIGIN },
      { "@type": "ListItem", position: 2, name: "Tools", item: `${PUBLIC_ORIGIN}/tools` },
    ],
  };

  const collectionJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Cambridge TCG Market Tools & Calculators",
    url: `${PUBLIC_ORIGIN}/tools`,
    description:
      "Free browser-local calculators for trading card pull odds, Japan/US import VAT & landed cost, multi-channel seller margins, card-show buylist quotes, grading breakeven EV, hypergeometric draw probabilities, and canonical SKU validation.",
  };

  const itemListJsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: TIER_ONE_TOOLS.map((tool, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: tool.title.en,
      url: `${PUBLIC_ORIGIN}${tool.href}`,
    })),
  };

  return (
    <main lang={uiLang} className="min-h-screen bg-page text-ink">
      <JsonLd data={breadcrumbJsonLd} />
      <JsonLd data={collectionJsonLd} />
      <JsonLd data={itemListJsonLd} />

      <section className="tech-grid-bg border-b border-border-subtle">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
          <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-accent">
            {tx(
              {
                en: "Cambridge TCG · Market Utility Terminal",
                ja: "Cambridge TCG・市場ツール端末",
                "zh-Hant": "Cambridge TCG・市場工具終端",
                "zh-Hans": "Cambridge TCG · 市场工具终端",
                es: "Cambridge TCG · Terminal de herramientas de mercado",
              },
              uiLang,
            )}
          </p>
          <h1 className="brand-editorial mt-3 text-3xl text-ink sm:text-5xl">
            {tx(
              {
                en: "Tools for every seat at the table.",
                ja: "テーブルのどの席にも、確かな計算道具を。",
                "zh-Hant": "為牌桌上的每個角色準備實用工具。",
                "zh-Hans": "为牌桌上的每个角色准备实用工具。",
                es: "Herramientas para cada lugar en la mesa.",
              },
              uiLang,
            )}
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-ink-muted">
            {tx(
              {
                en: "Math-first, browser-local calculators for collectors, cross-border buyers, show vendors, graders, competitive players, and developers. Every preset carries its source date, every assumption is editable, and every calculator exports a 16:9 SVG/PNG result card cleanly from your browser.",
                ja: "コレクター、海外購入者、イベント出店者、鑑定提出者、対戦プレイヤー、開発者のためのブラウザ完結計算機です。すべてのプリセットに出典日付を添え、前提条件は自由に編集でき、16:9のSVG/PNG結果カードをそのまま書き出せます。",
                "zh-Hant": "面向藏家、跨境買家、卡展攤商、送評者、競技玩家與開發者的本機運算工具。每項預設皆附核對日期、每個假設皆可修改，並可直接在瀏覽器匯出16:9的SVG/PNG結果卡。",
                "zh-Hans": "面向藏家、跨境买家、卡展摊主、送评者、竞技牌手与开发者的浏览器本地计算器。每项预设均注明核对日期，所有假设均可编辑，并可直接在浏览器导出16:9的SVG/PNG结果卡。",
                es: "Calculadoras matemáticas locales en el navegador para coleccionistas, compradores internacionales, vendedores, quienes califican cartas, jugadores competitivos y desarrolladores. Cada preajuste lleva su fecha de origen, cada supuesto es editable y cada calculadora exporta una tarjeta 16:9 en SVG/PNG.",
              },
              uiLang,
            )}
          </p>
          <div className="mt-6 flex flex-wrap gap-2.5 font-mono text-xs text-ink-muted">
            <span className="inline-flex items-center gap-2 rounded-full border border-border-subtle bg-surface px-3.5 py-1.5">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-ok" />
              {tx(
                {
                  en: "Zero sign-in required",
                  ja: "ログイン不要",
                  "zh-Hant": "無須登入",
                  "zh-Hans": "无需登录",
                  es: "Sin inicio de sesión",
                },
                uiLang,
              )}
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-border-subtle bg-surface px-3.5 py-1.5">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-accent" />
              {tx(
                {
                  en: "No inputs uploaded or tracked",
                  ja: "入力値は送信・追跡しません",
                  "zh-Hant": "輸入資料不上傳、不追蹤",
                  "zh-Hans": "输入内容不上传、不追踪",
                  es: "Sin subir ni rastrear tus datos",
                },
                uiLang,
              )}
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-border-subtle bg-surface px-3.5 py-1.5">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-warning" />
              {tx(
                {
                  en: "Live ECB FX · Dated provenance",
                  ja: "ECB為替連動・出典日付つき",
                  "zh-Hant": "即時ECB匯率・附出處日期",
                  "zh-Hans": "实时ECB汇率 · 附出处日期",
                  es: "BCE en vivo · Procedencia fechada",
                },
                uiLang,
              )}
            </span>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-12 px-4 py-10">
        <section aria-labelledby="tier1-heading">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="tier1-heading" className="brand-editorial text-2xl text-ink">
                {tx(
                  {
                    en: "Interactive Market Calculators & Validators",
                    ja: "対話型マーケット計算機・検証ツール",
                    "zh-Hant": "互動市場計算機與驗證工具",
                    "zh-Hans": "互动市场计算器与校验工具",
                    es: "Calculadoras interactivas de mercado y validadores",
                  },
                  uiLang,
                )}
              </h2>
              <p className="mt-1 text-sm text-ink-muted">
                {tx(
                  {
                    en: "Six standalone utilities covering pack odds, international landed cost, seller fees, grading EV, opening-hand probability, and canonical SKU validation.",
                    ja: "封入率、海外輸入の総コスト、出品手数料、鑑定期待値、初手確率、共通SKU検証を扱う6つの独立ツール。",
                    "zh-Hant": "六款獨立實用工具，涵蓋抽卡機率、跨境到手成本、賣家手續費、評級期望值、起手抽牌機率與標準 SKU 驗證。",
                    "zh-Hans": "六款独立实用工具，涵盖抽卡概率、跨境到手成本、卖家手续费、评级期望值、起手抽牌概率与规范 SKU 校验。",
                    es: "Seis utilidades independientes para probabilidades de sobres, coste de importación, comisiones de venta, valor esperado de calificación, mano inicial y validación de SKU.",
                  },
                  uiLang,
                )}
              </p>
            </div>
            <div className="flex flex-wrap gap-4 font-mono text-xs">
              <Link
                href="/blog"
                className="text-accent underline underline-offset-4 hover:text-accent-strong"
              >
                {tx(
                  {
                    en: "Read Market Playbooks →",
                    ja: "市場プレイブックを読む →",
                    "zh-Hant": "閱讀市場實戰指南 →",
                    "zh-Hans": "阅读市场实战指南 →",
                    es: "Leer guías de mercado →",
                  },
                  uiLang,
                )}
              </Link>
              <Link
                href="/infographics"
                className="text-accent underline underline-offset-4 hover:text-accent-strong"
              >
                {tx(
                  {
                    en: "Open Infographics Studio →",
                    ja: "インフォグラフィック工坊を開く →",
                    "zh-Hant": "打開資訊圖表工坊 →",
                    "zh-Hans": "打开信息图工坊 →",
                    es: "Abrir Estudio de infografías →",
                  },
                  uiLang,
                )}
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,19.5rem),1fr))] gap-6">
            {TIER_ONE_TOOLS.map((tool) => (
              <Link
                key={tool.href}
                href={tool.href}
                className="tech-card-frame group flex flex-col overflow-hidden rounded-2xl transition-colors hover:border-accent"
              >
                <div className="relative h-[clamp(9rem,15vw,10.75rem)] w-full overflow-hidden border-b border-border-subtle bg-[#080C12]">
                  <Image
                    src={`/images/stock/stock-${tool.stockSlug}.webp`}
                    alt={tool.coverAlt}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-contain p-1 transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <TopicIconBadge kind={tool.icon} tone={tool.tone} />
                      <span className="font-mono text-[11px] uppercase tracking-wider text-accent">
                        {tool.num} · {tx(tool.audience, uiLang)}
                      </span>
                    </div>
                  </div>
                  <div className="mt-2.5 flex items-center gap-2">
                    <span className="rounded-full border border-border-subtle bg-page px-2.5 py-0.5 font-mono text-[10px] text-ink-muted">
                      {tx(tool.badge, uiLang)}
                    </span>
                  </div>
                  <h3 className="brand-editorial mt-2.5 text-lg leading-snug text-ink transition-colors group-hover:text-accent">
                    {tx(tool.title, uiLang)}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                    {tx(tool.description, uiLang)}
                  </p>
                  <ul className="mt-4 space-y-1 border-t border-border-subtle pt-3 font-mono text-[11px] text-ink-faint">
                    {tool.highlights.map((h) => (
                      <li key={h.en}>· {tx(h, uiLang)}</li>
                    ))}
                  </ul>
                  <span className="mt-auto pt-4 font-mono text-xs font-semibold text-accent">
                    {tx(
                      {
                        en: "Launch utility ↗",
                        ja: "ツールを開く ↗",
                        "zh-Hant": "開啟工具 ↗",
                        "zh-Hans": "打开工具 ↗",
                        es: "Abrir utilidad ↗",
                      },
                      uiLang,
                    )}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        <section aria-labelledby="companion-heading" className="border-t border-border-subtle pt-10">
          <h2 id="companion-heading" className="brand-editorial mb-4 text-xl text-ink">
            {tx(
              {
                en: "More Cambridge TCG utilities & reading",
                ja: "その他のCambridge TCGツールと読み物",
                "zh-Hant": "更多 Cambridge TCG 實用工具與專文",
                "zh-Hans": "更多 Cambridge TCG 实用工具与专文",
                es: "Más utilidades y lecturas de Cambridge TCG",
              },
              uiLang,
            )}
          </h2>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,15.5rem),1fr))] gap-4">
            {COMPANION_TOOLS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="group rounded-xl border border-border-subtle bg-surface p-4 transition-colors hover:border-accent"
              >
                <div className="flex items-center gap-2.5">
                  <TopicIconBadge kind={item.icon} tone="accent" />
                  <p className="text-sm font-semibold text-ink group-hover:text-accent">
                    {tx(item.title, uiLang)}
                  </p>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-ink-muted">
                  {tx(item.detail, uiLang)}
                </p>
              </Link>
            ))}
          </div>
        </section>

        <DataPlatformCtaStrip context="tools" uiLang={uiLang} />
      </div>
    </main>
  );
}
