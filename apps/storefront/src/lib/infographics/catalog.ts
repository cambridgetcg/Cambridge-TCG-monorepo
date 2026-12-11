/**
 * Pure client-safe infographic catalog & data-shaping selectors.
 *
 * Intentionally imports ZERO server/Node modules (no @cambridge-tcg/data-ingest,
 * no fast-xml-parser, no db) so InfographicsStudio stays tiny and 100% browser-safe.
 */

import { GAMES, type GameCode } from "@cambridge-tcg/sku";
import { PULLS_SNAPSHOT } from "@/lib/pulls/pull-rates";
import { tx, type Poly } from "@/lib/i18n";
import type { UiLang } from "@/lib/lang-mode";
import type {
  CatalogGameMetric,
  InfographicAspect,
  InfographicDefinition,
  InfographicLiveContext,
  InfographicSlug,
  InfographicTheme,
} from "./types";

const INFOGRAPHIC_I18N: Record<
  InfographicSlug,
  {
    categoryLabel: Poly;
    title: Poly;
    subtitle: Poly;
    sourceLabel: Poly;
  }
> = {
  "pull-rate-transparency": {
    categoryLabel: { en: "Pull Odds", ja: "封入率", "zh-Hant": "抽卡機率", "zh-Hans": "抽卡概率", es: "Probabilidades" },
    title: {
      en: "Who Tells You The Odds?",
      ja: "封入率を明かしているのはどこか",
      "zh-Hant": "誰把抽卡機率說清楚",
      "zh-Hans": "哪些厂商公开了抽卡概率",
      es: "¿Quién dice las probabilidades?",
    },
    subtitle: {
      en: "Publisher pull-rate disclosure matrix across 8 major TCG publishers and 13 tracked card games.",
      ja: "主要TCGパブリッシャー8社と13タイトルの封入率開示状況を一覧にまとめた図表。",
      "zh-Hant": "整理8家主要TCG發行商、13款追蹤遊戲的封入率公開情況。",
      "zh-Hans": "汇总8家主流TCG厂商与13款追踪游戏的封入率披露情况。",
      es: "Matriz de transparencia de probabilidades en 8 editoriales y 13 juegos de cartas.",
    },
    sourceLabel: {
      en: "Read full pull-rate dossier",
      ja: "封入率まとめを読む",
      "zh-Hant": "閱讀完整機率紀錄",
      "zh-Hans": "查看完整概率档案",
      es: "Leer el informe completo de probabilidades",
    },
  },
  "cross-market-fx-corridor": {
    categoryLabel: { en: "Prices & FX", ja: "相場と為替", "zh-Hant": "行情與匯率", "zh-Hans": "行情与汇率", es: "Precios y divisas" },
    title: {
      en: "Global TCG Pricing Corridor",
      ja: "世界のTCG相場コリドー",
      "zh-Hant": "全球TCG行情走廊",
      "zh-Hans": "全球TCG行情走廊",
      es: "Corredor global de precios TCG",
    },
    subtitle: {
      en: "Live ECB FX rates, regional market desks (CardRush JP · Cardmarket EU · TCGplayer US), and Cambridge-derived GBP index structure.",
      ja: "ECB為替レート、日欧米の相場デスク（CardRush JP・Cardmarket EU・TCGplayer US）、Cambridge算出GBP指数の全体像。",
      "zh-Hant": "即時ECB匯率、日歐美三地行情來源（CardRush JP・Cardmarket EU・TCGplayer US）及Cambridge英鎊衍生指數結構。",
      "zh-Hans": "实时ECB汇率、日欧美三地行情来源（CardRush JP · Cardmarket EU · TCGplayer US）与Cambridge英镑衍生指数结构。",
      es: "Tipos de cambio del BCE en vivo, mesas regionales (CardRush JP · Cardmarket EU · TCGplayer US) y estructura del índice GBP de Cambridge.",
    },
    sourceLabel: {
      en: "Open live price desk",
      ja: "相場デスクを開く",
      "zh-Hant": "打開行情桌面",
      "zh-Hans": "打开行情工作台",
      es: "Abrir mesa de precios",
    },
  },
  "one-piece-box-anatomy": {
    categoryLabel: { en: "Pull Odds", ja: "封入率", "zh-Hant": "抽卡機率", "zh-Hans": "抽卡概率", es: "Probabilidades" },
    title: {
      en: "Inside a One Piece Booster Box",
      ja: "One Piece ブースターボックスの中身",
      "zh-Hant": "One Piece 補充盒結構拆解",
      "zh-Hans": "One Piece 补充盒结构拆解",
      es: "Por dentro de una caja de One Piece",
    },
    subtitle: {
      en: "JP 6-card vs EN 12-card pack math, 12-box carton structure, and observed SR → SEC → Parallel → SP → Manga Rare staircase.",
      ja: "日本版6枚入りと英語版12枚入りの比較、12ボックスカートン構成、SR→SEC→パラレル→SP→コミックパラレルの階段。",
      "zh-Hant": "日版6張包與英版12張包比例、12盒原箱結構，以及實測SR→SEC→異圖→SP→漫畫異圖階梯。",
      "zh-Hans": "日版6张包与英版12张包对比、12盒原箱结构，以及实测SR→SEC→异画→SP→漫画异画阶梯。",
      es: "Cálculo de sobres JP de 6 cartas frente a EN de 12, estructura de caja de 12 cajas y escalera observada SR → SEC → Parallel → SP → Manga Rare.",
    },
    sourceLabel: {
      en: "Explore One Piece pull rates",
      ja: "One Pieceの封入率を見る",
      "zh-Hant": "查看One Piece封入率",
      "zh-Hans": "查看One Piece封入率",
      es: "Ver probabilidades de One Piece",
    },
  },
  "pokemon-jp-vs-en-odds": {
    categoryLabel: { en: "Pull Odds", ja: "封入率", "zh-Hant": "抽卡機率", "zh-Hans": "抽卡概率", es: "Probabilidades" },
    title: {
      en: "Pokémon EN vs JP Pack Architecture",
      ja: "Pokémon 英語版・日本版パック構造比較",
      "zh-Hant": "Pokémon 英版與日版補充包結構",
      "zh-Hans": "Pokémon 英版与日版卡包结构",
      es: "Arquitectura de sobres Pokémon EN frente a JP",
    },
    subtitle: {
      en: "How 36-pack English booster displays compare with Japanese 30-pack & High-Class boxes across foil slots, SIR/SAR hits, and God Packs.",
      ja: "英語36パック箱と日本30パック箱・ハイクラスパックを、フォイル枠・SIR/SAR封入率・ゴッドパックで比較。",
      "zh-Hant": "比較英版36包盒、日版30包盒與高級補充包在閃卡位、SIR/SAR機率與神包的差異。",
      "zh-Hans": "对比英版36包盒、日版30包盒与高级包在闪卡位、SIR/SAR概率和神包上的差异。",
      es: "Comparativa entre cajas EN de 36 sobres y cajas JP de 30 o High-Class en espacios foil, aciertos SIR/SAR y God Packs.",
    },
    sourceLabel: {
      en: "Explore Pokémon pull rates",
      ja: "Pokémonの封入率を見る",
      "zh-Hant": "查看Pokémon封入率",
      "zh-Hans": "查看Pokémon封入率",
      es: "Ver probabilidades de Pokémon",
    },
  },
  "tcg-catalog-atlas": {
    categoryLabel: { en: "Catalog & Specs", ja: "目録と仕様", "zh-Hant": "目錄與標準", "zh-Hans": "目录与标准", es: "Catálogo y normas" },
    title: {
      en: "21 Games, One Universal Card SKU",
      ja: "21ゲームをひとつの共通カードSKUで",
      "zh-Hant": "21款遊戲，一套共通卡片SKU",
      "zh-Hans": "21款游戏，一套通用卡牌SKU",
      es: "21 juegos, un SKU universal de cartas",
    },
    subtitle: {
      en: "Observed catalog record depth across active games paired with Cambridge TCG's canonical GAME-SET-NUM-LANG-VAR identity grammar.",
      ja: "収録済みゲームの目録件数と、Cambridge TCGの共通識別構文GAME-SET-NUM-LANG-VARの対応図。",
      "zh-Hant": "呈現各遊戲的實錄目錄深度，以及Cambridge TCG的GAME-SET-NUM-LANG-VAR標準識別語法。",
      "zh-Hans": "展示各游戏的实录目录深度，以及Cambridge TCG的GAME-SET-NUM-LANG-VAR标准识别语法。",
      es: "Profundidad del catálogo observado en juegos activos junto a la gramática canónica GAME-SET-NUM-LANG-VAR de Cambridge TCG.",
    },
    sourceLabel: {
      en: "Inspect SKU & data standards",
      ja: "SKUとデータ標準を見る",
      "zh-Hant": "查看SKU與資料標準",
      "zh-Hans": "查看SKU与数据标准",
      es: "Consultar normas de SKU y datos",
    },
  },
  "woodblock-to-holofoil": {
    categoryLabel: { en: "Art & Media", ja: "アートと図版", "zh-Hant": "藝術與媒體", "zh-Hans": "艺术与媒体", es: "Arte y archivo" },
    title: {
      en: "From Edo Woodblocks to Holofoil",
      ja: "江戸木版画から現代のホログラム箔まで",
      "zh-Hant": "從江戶木版畫到現代閃卡",
      "zh-Hans": "从江户木版画到现代闪卡",
      es: "De la xilografía de Edo al holofoil",
    },
    subtitle: {
      en: "Tracing mica-ground pigments, Prussian blue keyblocks, and artist signatures from 18th-century ukiyo-e presses to modern parallel-art TCG prints.",
      ja: "18世紀浮世絵の雲母摺り・ベロ藍・絵師落款から、現代TCGのパラレル印刷へと続く技法の系譜。",
      "zh-Hant": "從18世紀浮世繪的雲母地、普魯士藍主版與畫師落款，追尋至現代TCG異圖印刷。",
      "zh-Hans": "从18世纪浮世绘的云母地、普鲁士蓝主版与画师落款，一路追溯到现代TCG异画印刷。",
      es: "Del pigmento de mica, el azul de Prusia y las firmas de artistas del ukiyo-e del siglo XVIII a las cartas paralelas modernas.",
    },
    sourceLabel: {
      en: "Explore media & art archive",
      ja: "メディア・アート書庫を見る",
      "zh-Hant": "打開媒體與藝術館藏",
      "zh-Hans": "浏览媒体与艺术馆藏",
      es: "Explorar el archivo visual y de arte",
    },
  },
};

export function infographicCopy(item: InfographicDefinition, uiLang: UiLang) {
  const entry = INFOGRAPHIC_I18N[item.slug];
  if (!entry || uiLang === "en") {
    return {
      categoryLabel: item.categoryLabel,
      title: item.title,
      subtitle: item.subtitle,
      sourceLabel: item.sourceLabel,
    };
  }
  return {
    categoryLabel: tx(entry.categoryLabel, uiLang),
    title: tx(entry.title, uiLang),
    subtitle: tx(entry.subtitle, uiLang),
    sourceLabel: tx(entry.sourceLabel, uiLang),
  };
}

export const INFOGRAPHIC_CATALOG: readonly InfographicDefinition[] = [
  {
    slug: "pull-rate-transparency",
    kicker: "ODDS INTELLIGENCE · 13 GAMES",
    title: "Who Tells You The Odds?",
    subtitle:
      "Publisher pull-rate disclosure matrix across 8 major TCG publishers and 13 tracked card games.",
    category: "odds",
    categoryLabel: "Pull Odds",
    accentHex: "#5cd1ff",
    dataBasis: `Verified ${PULLS_SNAPSHOT.asOf} · Cambridge TCG Pulls Snapshot`,
    sourcePath: "/pulls",
    sourceLabel: "Read full pull-rate dossier",
    tags: ["13 games", "Disclosure", "Box odds"],
    featured: true,
  },
  {
    slug: "cross-market-fx-corridor",
    kicker: "PRICE TELEMETRY · JP · EU · US",
    title: "Global TCG Pricing Corridor",
    subtitle:
      "Live ECB FX rates, regional market desks (CardRush JP · Cardmarket EU · TCGplayer US), and Cambridge-derived GBP index structure.",
    category: "prices",
    categoryLabel: "Prices & FX",
    accentHex: "#5eead4",
    dataBasis: "ECB FX + ctcg.market-derived/v1 methodology",
    sourcePath: "/prices",
    sourceLabel: "Open live price desk",
    tags: ["FX rates", "JP / EU / US", "Indices"],
    featured: true,
  },
  {
    slug: "one-piece-box-anatomy",
    kicker: "BOOSTER ECONOMICS · ONE PIECE TCG",
    title: "Inside a One Piece Booster Box",
    subtitle:
      "JP 6-card vs EN 12-card pack math, 12-box carton structure, and observed SR → SEC → Parallel → SP → Manga Rare staircase.",
    category: "odds",
    categoryLabel: "Pull Odds",
    accentHex: "#ff99ac",
    dataBasis: `OP-16 era research (${PULLS_SNAPSHOT.asOf}) · Community + distributor data`,
    sourcePath: "/pulls/one-piece",
    sourceLabel: "Explore One Piece pull rates",
    tags: ["One Piece", "JP vs EN", "Manga Rare"],
    featured: true,
  },
  {
    slug: "pokemon-jp-vs-en-odds",
    kicker: "BOOSTER ECONOMICS · POKÉMON TCG",
    title: "Pokémon EN vs JP Pack Architecture",
    subtitle:
      "How 36-pack English booster displays compare with Japanese 30-pack & High-Class boxes across foil slots, SIR/SAR hits, and God Packs.",
    category: "odds",
    categoryLabel: "Pull Odds",
    accentHex: "#ffd166",
    dataBasis: `SV & Mega era research (${PULLS_SNAPSHOT.asOf}) · TPCi + large-sample breaks`,
    sourcePath: "/pulls/pokemon",
    sourceLabel: "Explore Pokémon pull rates",
    tags: ["Pokémon", "SIR / SAR", "God Packs"],
  },
  {
    slug: "tcg-catalog-atlas",
    kicker: "OPEN INFRASTRUCTURE · CTCG-SKU-v1",
    title: "21 Games, One Universal Card SKU",
    subtitle:
      "Observed catalog record depth across active games paired with Cambridge TCG's canonical GAME-SET-NUM-LANG-VAR identity grammar.",
    category: "catalog",
    categoryLabel: "Catalog & Specs",
    accentHex: "#bda6ff",
    dataBasis: "Live catalog registry + @cambridge-tcg/sku",
    sourcePath: "/standards/card-data",
    sourceLabel: "Inspect SKU & data standards",
    tags: ["SKU spec", "Catalog depth", "CC0"],
  },
  {
    slug: "woodblock-to-holofoil",
    kicker: "ART & PRINTMAKING · 1794 → 2026",
    title: "From Edo Woodblocks to Holofoil",
    subtitle:
      "Tracing mica-ground pigments, Prussian blue keyblocks, and artist signatures from 18th-century ukiyo-e presses to modern parallel-art TCG prints.",
    category: "art",
    categoryLabel: "Art & Media",
    accentHex: "#93c5fd",
    dataBasis: "Met Open Access · ArtIC Public Domain · Named Hands archive",
    sourcePath: "/media",
    sourceLabel: "Explore media & art archive",
    tags: ["Woodblock", "Card art", "Illustrators"],
  },
];

const CURATED_GAME_SLUGS: readonly { slug: string; code: GameCode; name: string }[] = [
  { slug: "one-piece", code: "op", name: "One Piece" },
  { slug: "pokemon", code: "pkm", name: "Pokémon" },
  { slug: "dragon-ball", code: "dbf", name: "Dragon Ball" },
  { slug: "digimon", code: "dmw", name: "Digimon" },
  { slug: "vanguard", code: "vng", name: "Vanguard" },
  { slug: "battle-spirits", code: "bsr", name: "Battle Spirits" },
  { slug: "magic", code: "mtg", name: "Magic" },
  { slug: "yu-gi-oh", code: "ygo", name: "Yu-Gi-Oh!" },
  { slug: "lorcana", code: "lgr", name: "Lorcana" },
  { slug: "flesh-and-blood", code: "fab", name: "FaB" },
  { slug: "star-wars-unlimited", code: "swu", name: "Star Wars Unlimited" },
  { slug: "gundam", code: "gcg", name: "Gundam" },
  { slug: "union-arena", code: "una", name: "Union Arena" },
];

export function getInfographicBySlug(slug: string): InfographicDefinition | undefined {
  return INFOGRAPHIC_CATALOG.find((item) => item.slug === slug);
}

export function isInfographicSlug(value: string): value is InfographicSlug {
  return INFOGRAPHIC_CATALOG.some((item) => item.slug === value);
}

export function parseAspect(raw: string | null | undefined): InfographicAspect {
  if (raw === "4x5" || raw === "9x16" || raw === "16x9") return raw;
  return "16x9";
}

export function parseInfographicTheme(raw: string | null | undefined): InfographicTheme {
  return raw === "light" ? "light" : "dark";
}

export function defaultCatalogGames(): CatalogGameMetric[] {
  return CURATED_GAME_SLUGS.map((entry) => ({
    slug: entry.slug,
    code: entry.code.toUpperCase(),
    name: entry.name,
    cardCount: null,
    observed: GAMES[entry.code]?.confirmed === true,
  }));
}

export function fallbackInfographicContext(): InfographicLiveContext {
  return {
    generatedOn: new Date().toISOString().slice(0, 10),
    displayCurrency: "GBP",
    fxRates: {
      base: "GBP",
      rates: {
        GBP: 1.0,
        USD: 1.27,
        EUR: 1.17,
        JPY: 188.5,
        HKD: 9.92,
        CHF: 1.12,
      },
      source: "fallback",
      as_of: "2026-05-14",
      fetched_at: "2026-05-14T00:00:00.000Z",
      is_fallback: true,
    },
    catalogGames: defaultCatalogGames(),
    derivedStatus: "staged",
    derivedIndices: [],
    derivedPremiums: [],
  };
}

export function registeredGameTotal(): number {
  return Object.keys(GAMES).filter((code) => code !== "tst").length;
}

export function disclosureBreakdown() {
  const map = PULLS_SNAPSHOT.disclosureMap;
  const full = map.filter((d) => d.publishes === "yes");
  const partial = map.filter((d) => d.publishes === "partial");
  const none = map.filter((d) => d.publishes === "no");
  return {
    totalPublishers: map.length,
    totalGames: PULLS_SNAPSHOT.games.length,
    asOf: PULLS_SNAPSHOT.asOf,
    full,
    partial,
    none,
    rows: map,
  };
}
