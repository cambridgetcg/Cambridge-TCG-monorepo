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
      en: "Pair these calculators with live JP / US / EU market indices & Data API",
      ja: "計算機と日・米・欧の市場指数・データAPIを組み合わせて活用",
      "zh-Hant": "搭配即時日／美／歐市場指數與資料 API 使用這些計算機",
      "zh-Hans": "将这些计算器与实时日／美／欧市场指数及数据 API 搭配使用",
      es: "Combina estas calculadoras con índices en vivo JP / EE. UU. / UE y la API de datos",
    },
    detail: {
      en: "Inspect derived One Piece set indices and cross-market spreads on Market Pulse, or start free with 25,000 req/mo REST & Data MCP access (Collector £7/mo, Pro Cross-Market Radar £19/mo; 2 months free annually).",
      ja: "Market PulseでOne Pieceの派生セット指数と日米欧スプレッドを確認し、月間25,000リクエスト無料のREST・Data MCPから始められます（Collector £7/月、Proクロスマーケットレーダー £19/月、年払いで2か月分無料）。",
      "zh-Hant": "於 Market Pulse 檢視 One Piece 衍生系列指數與跨區價差，或免費啟用每月 25,000 次請求的 REST 與 Data MCP（Collector £7/月、Pro 跨區價差雷達 £19/月；年繳省兩個月）。",
      "zh-Hans": "在 Market Pulse 查看 One Piece 衍生系列指数与跨区价差，或免费开通每月 25,000 次请求的 REST 与 Data MCP（Collector £7/月、Pro 跨区价差雷达 £19/月；年付立省两个月）。",
      es: "Explora índices derivados de One Piece y diferenciales entre mercados en Market Pulse, o empieza gratis con 25.000 peticiones/mes en REST y Data MCP (Collector £7/mes, Pro Radar £19/mes; 2 meses gratis al año).",
    },
  },
  import: {
    heading: {
      en: "Check live Japan vs US & EU set spreads before placing a proxy order",
      ja: "代行注文の前に、日本と米国・欧州のシリーズ価格差を確認",
      "zh-Hant": "代購下單前，先核對日本對比美國與歐洲的即時系列價差",
      "zh-Hans": "代购下单前，先核对日本对比美国与欧洲的实时系列价差",
      es: "Revisa los diferenciales Japón vs EE. UU. y UE antes de pedir por proxy",
    },
    detail: {
      en: "See JP (CardRush) vs US (TCGplayer) and EU (Cardmarket) derived set ratios on Market Pulse, or unlock live Cross-Market Spread Radar and REST / Data MCP feeds on Pro (£19/mo or £190/yr).",
      ja: "Market Pulseで日本（CardRush）と米国（TCGplayer）・欧州（Cardmarket）の派生シリーズ比率を確認し、Pro（£19/月・£190/年）でクロスマーケットレーダーとREST/Data MCPを解放できます。",
      "zh-Hant": "於 Market Pulse 查看日本（CardRush）與美國（TCGplayer）、歐洲（Cardmarket）衍生系列比價，或升級 Pro（£19/月或 £190/年）啟用跨區價差雷達與 REST / Data MCP。",
      "zh-Hans": "在 Market Pulse 查看日本（CardRush）与美国（TCGplayer）、欧洲（Cardmarket）衍生系列比价，或升级 Pro（£19/月或 £190/年）解锁跨区价差雷达与 REST / Data MCP。",
      es: "Consulta ratios derivados JP (CardRush) frente a EE. UU. (TCGplayer) y UE (Cardmarket) en Market Pulse, o desbloquea el Radar de diferenciales y REST / Data MCP en Pro (£19/mes o £190/año).",
    },
  },
  margin: {
    heading: {
      en: "Benchmark inventory with derived GBP prices & batch SKU crosswalks",
      ja: "派生GBP相場と一括SKU照合で在庫の値付けを効率化",
      "zh-Hant": "以衍生英鎊基準價與批次 SKU 對照表為庫存定價",
      "zh-Hans": "用衍生英镑基准价与批量 SKU 对照表为库存定价",
      es: "Valora tu inventario con precios derivados en GBP y equivalencias SKU por lotes",
    },
    detail: {
      en: "Monitor live set movers on Market Pulse or connect your pricing scripts and spreadsheets via REST & Data MCP — Free 25,000 req/mo, Collector £7/mo, Pro £19/mo, Business £79/mo.",
      ja: "Market Pulseで注目シリーズを追跡し、値付けスクリプトや表計算をREST・Data MCPに接続できます（Free 25,000回/月、Collector £7/月、Pro £19/月、Business £79/月）。",
      "zh-Hant": "於 Market Pulse 追蹤熱門變動系列，或透過 REST 與 Data MCP 串接定價腳本與試算表：Free 25,000 次/月、Collector £7/月、Pro £19/月、Business £79/月。",
      "zh-Hans": "在 Market Pulse 追踪热门异动系列，或通过 REST 与 Data MCP 对接定价脚本和表格：Free 25,000 次/月、Collector £7/月、Pro £19/月、Business £79/月。",
      es: "Sigue los movimientos de colecciones en Market Pulse o conecta tus scripts y hojas de cálculo vía REST y Data MCP: Free 25.000/mes, Collector £7/mes, Pro £19/mes, Business £79/mes.",
    },
  },
  grading: {
    heading: {
      en: "Track derived card values & weekly portfolio mover alerts",
      ja: "派生カード価格と週次ポートフォリオ変動ダイジェストを追跡",
      "zh-Hant": "追蹤衍生卡片估值與每週收藏變動提醒",
      "zh-Hans": "追踪衍生卡牌估值与每周收藏异动提醒",
      es: "Sigue valores derivados y alertas semanales de cambios en tu portafolio",
    },
    detail: {
      en: "Follow live derived market indices on Market Pulse, or unlock full derived history, unlimited alerts, and Monday portfolio risk digests on Collector (£7/mo or £70/yr).",
      ja: "Market Pulseで派生市場指数を追いつつ、Collector（£7/月・£70/年）で全期間履歴、無制限アラート、月曜日のポートフォリオ変動・リスク要約を解放できます。",
      "zh-Hant": "於 Market Pulse 關注即時衍生市場指數，或透過 Collector（£7/月或 £70/年）解鎖完整歷史紀錄、無限提醒與每週一收藏風險摘要。",
      "zh-Hans": "在 Market Pulse 关注实时衍生市场指数，或开通 Collector（£7/月或 £70/年）解锁完整历史数据、不限量提醒及每周一收藏风险简报。",
      es: "Sigue índices derivados en Market Pulse o desbloquea historial completo, alertas ilimitadas y resúmenes semanales de riesgo en Collector (£7/mes o £70/año).",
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
      en: "Track set-level market momentum across JP, US, and EU on Market Pulse, or build with Cambridge TCG Data API & Data MCP starting on the Free tier.",
      ja: "Market Pulseで日・米・欧のセット別相場動向を追い、FreeプランからCambridge TCGのData API・Data MCPでアプリ開発を始められます。",
      "zh-Hant": "於 Market Pulse 掌握日、美、歐各系列行情動能，或直接從 Free 方案起用 Cambridge TCG Data API 與 Data MCP 開發工具。",
      "zh-Hans": "在 Market Pulse 掌握日、美、欧各系列行情走势，或直接从 Free 档位起用 Cambridge TCG Data API 与 Data MCP 构建工具。",
      es: "Sigue el impulso de cada colección en JP, EE. UU. y UE en Market Pulse, o desarrolla con la API de datos y Data MCP de Cambridge TCG desde el plan Free.",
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
      en: "Explore live derived set indices on Market Pulse or connect your deck tools to Cambridge TCG's Free, Collector, Pro, and Business Data API & MCP plans.",
      ja: "Market Pulseで最新の派生セット指数を確認し、Free・Collector・Pro・Businessの各Data API・MCPプランへデッキツールを接続できます。",
      "zh-Hant": "於 Market Pulse 瀏覽即時衍生系列指數，或將你的組牌工具串接至 Cambridge TCG 的 Free、Collector、Pro 與 Business 資料 API 與 MCP 方案。",
      "zh-Hans": "在 Market Pulse 浏览实时衍生系列指数，或将你的构筑工具接入 Cambridge TCG 的 Free、Collector、Pro 与 Business 数据 API 及 MCP 方案。",
      es: "Explora índices derivados en Market Pulse o conecta tus herramientas de mazo a los planes Free, Collector, Pro y Business de la API de datos y MCP.",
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
      en: "Inspect live indices and cross-market spreads on Market Pulse, or power dashboards and newsletters with Cambridge TCG's Data API & MCP plans (Free 25k/mo; Collector £7/mo; Pro £19/mo; Business £79/mo with commercial redisplay).",
      ja: "Market Pulseでライブ指数と市場間スプレッドを確認でき、ダッシュボードやニュースレターをData API・MCPで駆動できます（Free 月2.5万回、Collector £7/月、Pro £19/月、Business £79/月・商用再表示つき）。",
      "zh-Hant": "於 Market Pulse 檢視即時指數與跨區價差，或以 Cambridge TCG 資料 API 與 MCP 驅動儀表板與電子報（Free 2.5萬/月；Collector £7/月；Pro £19/月；Business £79/月含商用再展示）。",
      "zh-Hans": "在 Market Pulse 查看实时指数与跨区价差，或用 Cambridge TCG 数据 API 与 MCP 驱动数据看板与通讯（Free 2.5万/月；Collector £7/月；Pro £19/月；Business £79/月含商用再展示）。",
      es: "Consulta índices en vivo y diferenciales en Market Pulse, o alimenta paneles y boletines con la API de datos y MCP (Free 25k/mes; Collector £7/mes; Pro £19/mes; Business £79/mes con redistribución comercial).",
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
