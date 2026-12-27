import Link from "next/link";
import { tx, type Poly } from "@/lib/i18n";
import type { UiLang } from "@/lib/lang-mode";

export type DataPlatformCtaContext =
  | "tools"
  | "import"
  | "margin"
  | "grading"
  | "pull-odds"
  | "draw-odds"
  | "infographics";

const COPY: Record<DataPlatformCtaContext, { heading: Poly; detail: Poly }> = {
  tools: {
    heading: {
      en: "Pair these calculators with live US / EU market indices & Data API",
      ja: "計算機と米・欧の市場指数・データAPIを組み合わせて活用",
      "zh-Hant": "搭配即時美／歐市場指數與資料 API 使用這些計算機",
      "zh-Hans": "将这些计算器与实时美／欧市场指数及数据 API 搭配使用",
      es: "Combina estas calculadoras con índices en vivo EE. UU. / UE y la API de datos",
    },
    detail: {
      en: "Inspect derived One Piece set indices on Market Pulse, or start free with 25,000 req/mo REST & Data MCP access.",
      ja: "Market PulseでOne Pieceの派生セット指数を確認し、月間25,000リクエスト無料のREST・Data MCPから始められます。",
      "zh-Hant": "於 Market Pulse 檢視 One Piece 衍生系列指數，或免費啟用每月 25,000 次請求的 REST 與 Data MCP。",
      "zh-Hans": "在 Market Pulse 查看 One Piece 衍生系列指数，或免费开通每月 25,000 次请求的 REST 与 Data MCP。",
      es: "Explora índices derivados de One Piece en Market Pulse, o empieza gratis con 25.000 peticiones/mes en REST y Data MCP.",
    },
  },
  import: {
    heading: {
      en: "See how US & EU set indices are moving before placing a proxy order",
      ja: "代行注文の前に、米国・欧州のセット指数の動きを確認",
      "zh-Hant": "代購下單前，先看看美國與歐洲的系列指數走勢",
      "zh-Hans": "代购下单前，先看看美国与欧洲的系列指数走势",
      es: "Mira cómo se mueven los índices de colecciones de EE. UU. y UE antes de pedir por proxy",
    },
    detail: {
      en: "Follow US (TCGplayer) and EU (Cardmarket) derived set indices on Market Pulse, or read them over REST & Data MCP, starting on the Free tier with 25,000 req/mo.",
      ja: "Market Pulseで米国（TCGplayer）・欧州（Cardmarket）の派生セット指数を確認でき、月間25,000リクエストのFreeプランからREST・Data MCPでも取得できます。",
      "zh-Hant": "於 Market Pulse 查看美國（TCGplayer）與歐洲（Cardmarket）的衍生系列指數，或由每月 25,000 次請求的 Free 方案起，透過 REST 與 Data MCP 讀取。",
      "zh-Hans": "在 Market Pulse 查看美国（TCGplayer）与欧洲（Cardmarket）的衍生系列指数，或从每月 25,000 次请求的 Free 档位起，通过 REST 与 Data MCP 读取。",
      es: "Consulta los índices derivados de colecciones de EE. UU. (TCGplayer) y UE (Cardmarket) en Market Pulse, o léelos por REST y Data MCP desde el plan Free con 25.000 peticiones/mes.",
    },
  },
  margin: {
    heading: {
      en: "Manage inventory with derived set indices & batch SKU crosswalks",
      ja: "派生セット指数と一括SKU照合で在庫を管理",
      "zh-Hant": "以衍生系列指數與批次 SKU 對照表管理庫存",
      "zh-Hans": "用衍生系列指数与批量 SKU 对照表管理库存",
      es: "Gestiona tu inventario con índices derivados de colecciones y equivalencias SKU por lotes",
    },
    detail: {
      en: "Monitor live set movers on Market Pulse or connect your scripts and spreadsheets via REST & Data MCP: Free 25,000 req/mo; for business use, Pro £19/mo and Business £79/mo.",
      ja: "Market Pulseで注目シリーズを追跡し、スクリプトや表計算をREST・Data MCPに接続できます（Free 25,000回/月、事業向けにPro £19/月・Business £79/月）。",
      "zh-Hant": "於 Market Pulse 追蹤熱門變動系列，或透過 REST 與 Data MCP 串接腳本與試算表：Free 25,000 次/月；業務用途另有 Pro £19/月、Business £79/月。",
      "zh-Hans": "在 Market Pulse 追踪热门异动系列，或通过 REST 与 Data MCP 对接脚本和表格：Free 25,000 次/月；业务用途另有 Pro £19/月、Business £79/月。",
      es: "Sigue los movimientos de colecciones en Market Pulse o conecta tus scripts y hojas de cálculo vía REST y Data MCP: Free 25.000 peticiones/mes; para uso profesional, Pro £19/mes y Business £79/mes.",
    },
  },
  grading: {
    heading: {
      en: "See how set indices are moving before you send cards off",
      ja: "鑑定に出す前に、セット指数の動きを確認",
      "zh-Hant": "送評前，先看看系列指數的走勢",
      "zh-Hans": "送评前，先看看系列指数的走势",
      es: "Mira cómo se mueven los índices de colecciones antes de enviar cartas a calificar",
    },
    detail: {
      en: "With a free account, Market Pulse shows the latest level of each derived US and EU set index, and how it moved over 7 and 30 days.",
      ja: "無料アカウントなら、米国・欧州の派生セット指数の最新値と、7日・30日の変動をMarket Pulseで見られます。",
      "zh-Hant": "以免費帳戶登入，即可在 Market Pulse 查看美國與歐洲衍生系列指數的最新數值，以及7日與30日的漲跌。",
      "zh-Hans": "用免费账户登录，即可在 Market Pulse 查看美国与欧洲衍生系列指数的最新数值，以及7日与30日的涨跌。",
      es: "Con una cuenta gratuita, Market Pulse muestra el último nivel de cada índice derivado de colección de EE. UU. y la UE, y su variación a 7 y 30 días.",
    },
  },
  "pull-odds": {
    heading: {
      en: "Compare booster pull odds against live derived set indices",
      ja: "ブースターの封入率をリアルタイムの派生セット指数と見比べる",
      "zh-Hant": "將補充包封入率與即時衍生系列指數對照比較",
      "zh-Hans": "将补充包抽卡概率与实时衍生系列指数对照比较",
      es: "Compara probabilidades de sobres con índices derivados en vivo",
    },
    detail: {
      en: "Track set-level market momentum across the US and EU on Market Pulse, or build with Cambridge TCG Data API & Data MCP starting on the Free tier.",
      ja: "Market Pulseで米・欧のセット別相場動向を追い、FreeプランからCambridge TCGのData API・Data MCPでアプリ開発を始められます。",
      "zh-Hant": "於 Market Pulse 掌握美、歐各系列行情動能，或直接從 Free 方案起用 Cambridge TCG Data API 與 Data MCP 開發工具。",
      "zh-Hans": "在 Market Pulse 掌握美、欧各系列行情走势，或直接从 Free 档位起用 Cambridge TCG Data API 与 Data MCP 构建工具。",
      es: "Sigue el impulso de cada colección en EE. UU. y UE en Market Pulse, o desarrolla con la API de datos y Data MCP de Cambridge TCG desde el plan Free.",
    },
  },
  "draw-odds": {
    heading: {
      en: "Track competitive set indices & market movers alongside deck math",
      ja: "デッキ確率計算とあわせて競技環境セットの相場動向をチェック",
      "zh-Hant": "在精算牌組機率之餘，同步掌握競技系列指數與行情異動",
      "zh-Hans": "在精算卡组概率的同时，同步掌握竞技系列指数与行情异动",
      es: "Sigue índices competitivos y movimientos del mercado junto a tus cálculos de mazo",
    },
    detail: {
      en: "Explore live derived set indices on Market Pulse or connect your deck tools to the Cambridge TCG Data API & Data MCP, starting on the Free tier.",
      ja: "Market Pulseで最新の派生セット指数を確認したり、デッキツールをCambridge TCGのData API・Data MCPに接続したりできます。Freeプランから始められます。",
      "zh-Hant": "於 Market Pulse 瀏覽即時衍生系列指數，或由 Free 方案起，將你的組牌工具串接至 Cambridge TCG 資料 API 與 Data MCP。",
      "zh-Hans": "在 Market Pulse 浏览实时衍生系列指数，或从 Free 档位起，将你的构筑工具接入 Cambridge TCG 数据 API 与 Data MCP。",
      es: "Explora índices derivados en Market Pulse o conecta tus herramientas de mazo a la API de datos y Data MCP de Cambridge TCG desde el plan Free.",
    },
  },
  infographics: {
    heading: {
      en: "Automate derived TCG benchmarks via REST API & Data MCP",
      ja: "REST APIとData MCPで派生TCG指標を自動取得",
      "zh-Hant": "透過 REST API 與 Data MCP 自動取得衍生 TCG 基準數據",
      "zh-Hans": "通过 REST API 与 Data MCP 自动获取衍生 TCG 基准数据",
      es: "Automatiza referencias TCG derivadas mediante REST API y Data MCP",
    },
    detail: {
      en: "Inspect live indices on Market Pulse, or read them over the Data API & MCP (Free 25k requests/mo for your own use; Pro £19/mo for internal business use). You can use the graphics on this page in a newsletter as they are. To publish figures from the API yourself, in a newsletter or a public dashboard, you need Business (£79/mo), with attribution.",
      ja: "Market Pulseでライブ指数を確認でき、Data API・MCPでも取得できます（Free 月2.5万回・ご自身の利用、Pro £19/月・社内業務）。このページの図版は、そのままニュースレターに使えます。APIで取得した数値をニュースレターや公開ダッシュボードに載せるには、Business（£79/月）の契約と出典の明記が必要です。",
      "zh-Hant": "於 Market Pulse 檢視即時指數，或透過資料 API 與 MCP 讀取（Free 每月 2.5 萬次，供自用；Pro £19/月，供企業內部使用）。本頁的圖表可直接用於電子報。若要在電子報或公開儀表板刊登取自 API 的數據，需使用 Business（£79/月）並標明出處。",
      "zh-Hans": "在 Market Pulse 查看实时指数，或通过数据 API 与 MCP 读取（Free 每月 2.5 万次，供自用；Pro £19/月，供企业内部使用）。本页的图表可直接用于电子通讯。若要在电子通讯或公开看板中展示取自 API 的数据，需使用 Business（£79/月）并注明出处。",
      es: "Consulta índices en vivo en Market Pulse, o léelos por la API de datos y MCP (Free 25k peticiones/mes para uso propio; Pro £19/mes para uso interno de empresa). Puedes usar los gráficos de esta página tal cual en un boletín. Para publicar tú mismo cifras de la API, en un boletín o en un panel público, necesitas Business (£79/mes), con atribución.",
    },
  },
};

export function DataPlatformCtaStrip({
  context = "tools",
  uiLang = "en",
}: {
  readonly context?: DataPlatformCtaContext;
  readonly uiLang?: UiLang;
}) {
  const { heading, detail } = COPY[context];

  return (
    <aside
      aria-label={tx(
        {
          en: "Market Pulse and Data API plans",
          ja: "Market PulseとデータAPIプラン",
          "zh-Hant": "Market Pulse 與資料 API 方案",
          "zh-Hans": "Market Pulse 与数据 API 方案",
          es: "Market Pulse y planes de API de datos",
        },
        uiLang,
      )}
      className="rounded-xl border border-border-subtle bg-surface p-5 sm:p-6"
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="max-w-2xl space-y-1.5">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
            {tx(
              {
                en: "Cambridge TCG · Market Pulse & Data API",
                ja: "Cambridge TCG・Market Pulse & データAPI",
                "zh-Hant": "Cambridge TCG・Market Pulse 與資料 API",
                "zh-Hans": "Cambridge TCG · Market Pulse 与数据 API",
                es: "Cambridge TCG · Market Pulse y API de datos",
              },
              uiLang,
            )}
          </p>
          <h2 className="font-display text-lg font-semibold text-ink">{tx(heading, uiLang)}</h2>
          <p className="text-xs sm:text-sm leading-relaxed text-ink-muted">{tx(detail, uiLang)}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link
            href="/market/pulse"
            prefetch={false}
            className="inline-flex min-h-10 items-center rounded-lg border border-border-strong bg-page px-4 py-2 text-xs font-semibold text-ink transition hover:border-accent hover:text-accent"
          >
            {tx(
              {
                en: "Market Pulse →",
                ja: "Market Pulse →",
                "zh-Hant": "Market Pulse →",
                "zh-Hans": "Market Pulse →",
                es: "Market Pulse →",
              },
              uiLang,
            )}
          </Link>
          <Link
            href="/membership"
            prefetch={false}
            className="inline-flex min-h-10 items-center rounded-lg bg-ink px-4 py-2 text-xs font-semibold text-page transition hover:opacity-90"
          >
            {tx(
              {
                en: "Data API & MCP plans →",
                ja: "データAPI・MCPプラン →",
                "zh-Hant": "資料 API 與 MCP 方案 →",
                "zh-Hans": "数据 API 与 MCP 方案 →",
                es: "Planes de API y MCP →",
              },
              uiLang,
            )}
          </Link>
        </div>
      </div>
    </aside>
  );
}
