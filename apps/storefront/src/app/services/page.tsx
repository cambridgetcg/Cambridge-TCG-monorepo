import type { Metadata } from "next";
import Link from "next/link";
import { tx, type Poly } from "@/lib/i18n";
import { getUiLang } from "@/lib/lang-mode-server";
import { ServiceCards } from "@/components/site/ServiceCards";
import { PageHeader } from "@/lib/ui/PageHeader";
import { PageLayout } from "@/lib/ui/PageLayout";

export async function generateMetadata(): Promise<Metadata> {
  const uiLang = await getUiLang();
  return {
    title: tx(
      {
        en: "Tools for your collection — Cambridge TCG",
        ja: "コレクションの道具箱 — Cambridge TCG",
        "zh-Hant": "藏家與資料工具｜Cambridge TCG",
        "zh-Hans": "卡友与数据工具 · Cambridge TCG",
        es: "Herramientas para tu colección — Cambridge TCG",
      },
      uiLang,
    ),
    description: tx(
      {
        en: "Find prices, organise your cards, inspect condition and download permitted source data.",
        ja: "相場をさがし、コレクションを整理し、状態を確認し、許諾済みのデータを取得できます。",
        "zh-Hant": "查詢行情、整理收藏、檢視品相並下載核准的資料集。",
        "zh-Hans": "查询行情、整理收藏、核验品相并下载经许可的数据集。",
        es: "Consulta precios, organiza tus cartas, revisa su estado y descarga datos de fuentes permitidas.",
      },
      uiLang,
    ),
    alternates: { canonical: "/services" },
  };
}

const link = "text-accent underline underline-offset-4 hover:text-accent-strong";

const PRICE_STEPS: readonly { step: string; title: Poly; body: Poly }[] = [
  {
    step: "01",
    title: {
      en: "Identify the printing",
      ja: "版と型番を特定する",
      "zh-Hant": "確認確切版本",
      "zh-Hans": "确认具体印刷版本",
      es: "Identifica la edición",
    },
    body: {
      en: "Match the card, set, number, language, and variant rather than relying on card name alone.",
      ja: "カード名だけに頼らず、ゲーム・セット・番号・言語・仕様まで揃えて照合します。",
      "zh-Hant": "同時核對遊戲、系列、編號、語言與異圖規格，而非只憑卡名搜尋。",
      "zh-Hans": "同时核对游戏、系列、编号、语言与异画规格，而非只凭卡名匹配。",
      es: "Coincide carta, colección, número, idioma y variante en lugar de depender solo del nombre.",
    },
  },
  {
    step: "02",
    title: {
      en: "Read source & timing",
      ja: "出典と時点をあわせて見る",
      "zh-Hant": "連同來源與日期一起讀",
      "zh-Hans": "结合来源与时间一起看",
      es: "Revisa fuente y fecha",
    },
    body: {
      en: "Keep the native currency, price metric, source name, and source observation date together.",
      ja: "もとの通貨、価格指標、出典名、観測日の4つを切り離さずに見ます。",
      "zh-Hant": "將原幣別、價格指標、來源名稱與觀測日期一併對照閱讀。",
      "zh-Hans": "把原币种、价格口径、来源名称和观测日期放在一起查看。",
      es: "Mantén juntos la divisa original, la métrica de precio, el nombre de la fuente y la fecha de observación.",
    },
  },
  {
    step: "03",
    title: {
      en: "Keep or export records",
      ja: "記録を残す・書き出す",
      "zh-Hant": "保存或匯出紀錄",
      "zh-Hans": "保存或导出记录",
      es: "Guarda o exporta registros",
    },
    body: {
      en: "Track your own collection or download permitted observations with their checksums and limits.",
      ja: "自分のコレクションを記録したり、許諾された観測データをチェックサム付きで書き出せます。",
      "zh-Hant": "追蹤個人收藏，或連同校驗碼與使用範圍下載經核准的觀測資料。",
      "zh-Hans": "追踪个人收藏，或连同校验和与使用边界下载经许可的观测数据。",
      es: "Lleva el control de tu colección o descarga observaciones permitidas con sus sumas de comprobación y límites.",
    },
  },
];

const TRADER_SHOP_SURFACES: readonly { href: string; label: Poly; badge: Poly; body: Poly }[] = [
  {
    href: "/market/pulse",
    label: {
      en: "Market Pulse",
      ja: "マーケット指標（Market Pulse）",
      "zh-Hant": "市場脈動（Market Pulse）",
      "zh-Hans": "市场脉动（Market Pulse）",
      es: "Pulso del mercado (Market Pulse)",
    },
    badge: {
      en: "Traders & shops",
      ja: "トレーダー・ショップ",
      "zh-Hant": "交易者與卡店",
      "zh-Hans": "交易者与卡店",
      es: "Comerciantes y tiendas",
    },
    body: {
      en: "Live Cambridge-derived set & game indices, 7/30/90-day movers, and JP / US / EU cross-market spreads.",
      ja: "Cambridge算出のセット・ゲーム別指数、7日・30日・90日の変動、日米欧の地域価格差をまとめて見られます。",
      "zh-Hant": "Cambridge衍生的系列與遊戲指數、7/30/90日漲跌名單，以及日/美/歐跨區價差。",
      "zh-Hans": "Cambridge衍生的系列与游戏指数、7/30/90日涨跌榜单，以及日/美/欧跨市场价差。",
      es: "Índices derivados de Cambridge por colección y juego, variaciones a 7/30/90 días y diferenciales JP / EE. UU. / UE.",
    },
  },
  {
    href: "/account/portfolio",
    label: {
      en: "Bulk CSV stock pricer",
      ja: "CSV一括在庫プライサー",
      "zh-Hant": "批次 CSV 庫存估價",
      "zh-Hans": "批量 CSV 库存估价",
      es: "Valorador masivo de inventario CSV",
    },
    badge: {
      en: "Shops & binders",
      ja: "ショップ・バインダー管理",
      "zh-Hant": "卡店與卡冊管理",
      "zh-Hans": "卡店与卡册管理",
      es: "Tiendas y carpetas",
    },
    body: {
      en: "Import stock or trade binders from CSV, review P&L and trends, and export your own valuations or canonical SKUs.",
      ja: "在庫やトレードファイルをCSVで取り込み、損益と推移を確認し、評価額や共通SKUを書き出せます。",
      "zh-Hant": "從CSV匯入庫存或換卡冊，檢視損益與走勢，並匯出自己的估值或標準SKU。",
      "zh-Hans": "从CSV导入库存或交换册，查看盈亏和走势，并导出自有估值或规范SKU。",
      es: "Importa inventario o carpetas desde CSV, revisa ganancias y tendencias, y exporta tus valoraciones o SKUs canónicos.",
    },
  },
  {
    href: "/account/data",
    label: {
      en: "Data plans, CSV snapshots & MCP keys",
      ja: "データプラン・CSVスナップショット・MCPキー",
      "zh-Hant": "資料方案、CSV 快照與 MCP 金鑰",
      "zh-Hans": "数据方案、CSV 快照与 MCP 密钥",
      es: "Planes de datos, capturas CSV y claves MCP",
    },
    badge: {
      en: "Free · Collector £7 · Pro £19 · Business £79",
      ja: "Free・Collector £7・Pro £19・Business £79",
      "zh-Hant": "Free・Collector £7・Pro £19・Business £79",
      "zh-Hans": "Free · Collector £7 · Pro £19 · Business £79",
      es: "Free · Collector £7 · Pro £19 · Business £79",
    },
    body: {
      en: "Inspect monthly quota, download daily derived CSV/NDJSON snapshots, mint read-only keys, and copy Claude / Cursor / Codex MCP config.",
      ja: "月間リクエスト残数の確認、日次派生CSV/NDJSONのダウンロード、読み取り専用キー発行、Claude / Cursor向けMCP設定コピーが行えます。",
      "zh-Hant": "查看每月額度、下載每日衍生CSV/NDJSON快照、建立唯讀金鑰，並複製Claude / Cursor等MCP設定。",
      "zh-Hans": "查看月度配额、下载每日衍生CSV/NDJSON快照、生成只读密钥，并复制Claude / Cursor等MCP配置。",
      es: "Revisa tu cuota mensual, descarga capturas diarias CSV/NDJSON derivadas, crea claves de solo lectura y copia la configuración MCP.",
    },
  },
  {
    href: "/agents",
    label: {
      en: "API & Data MCP workbench",
      ja: "API・データMCPワークベンチ",
      "zh-Hant": "API 與 Data MCP 工作台",
      "zh-Hans": "API 与 Data MCP 工作台",
      es: "Banco de pruebas API y Data MCP",
    },
    badge: {
      en: "TCG app builders",
      ja: "TCGアプリ開発者向け",
      "zh-Hant": "TCG 應用開發者",
      "zh-Hans": "TCG 应用开发者",
      es: "Desarrolladores de apps TCG",
    },
    body: {
      en: "Test shared data operations live, inspect JSON schemas, and copy HTTP, Python, JS, or Streamable HTTP MCP calls.",
      ja: "公開データ操作をその場で試し、JSONスキーマを確認し、HTTP・Python・JS・Streamable HTTP MCPの呼び出し例をコピーできます。",
      "zh-Hant": "即時測試共通資料端點、檢視JSON Schema，並複製HTTP、Python、JS或Streamable HTTP MCP呼叫範例。",
      "zh-Hans": "在线测试通用数据操作、查看JSON Schema，并复制HTTP、Python、JS或Streamable HTTP MCP调用示例。",
      es: "Prueba operaciones de datos en vivo, inspecciona esquemas JSON y copia llamadas HTTP, Python, JS o MCP por HTTP.",
    },
  },
];

const MARKET_CALCULATORS: readonly { href: string; title: Poly; note: Poly }[] = [
  {
    title: {
      en: "Pull-rate & box-odds calculator",
      ja: "封入率・ボックス確率計算",
      "zh-Hant": "封入率與整盒機率計算機",
      "zh-Hans": "封入率与整盒概率计算器",
      es: "Calculadora de probabilidades de sobres y cajas",
    },
    href: "/tools/pull-odds",
    note: {
      en: "Binomial chase odds across 13 audited games with 50%/90% box milestones.",
      ja: "13タイトルの検証済みデータで二項確率と50%・90%目安箱数を算出。",
      "zh-Hant": "13款核對遊戲的二項機率與50%/90%盒數門檻。",
      "zh-Hans": "13款核对游戏的二项概率与50%/90%盒数节点。",
      es: "Probabilidades binomiales en 13 juegos auditados con hitos del 50%/90%.",
    },
  },
  {
    title: {
      en: "Japan & US → UK / EU import calculator",
      ja: "日本・米国 → UK / EU 輸入コスト計算",
      "zh-Hant": "日美 → 英歐進口成本計算機",
      "zh-Hans": "日美 → 英欧进口成本计算器",
      es: "Calculadora de importación Japón y EE. UU. → UK / UE",
    },
    href: "/tools/import-calculator",
    note: {
      en: "Live ECB FX, proxy fees, EMS shipping, £135/€150 duty check & 20% VAT.",
      ja: "ECB為替、代行料、EMS送料、£135/€150関税基準と20% VATを一括試算。",
      "zh-Hant": "即時ECB匯率、代購費、EMS運費、£135/€150關稅判定與20% VAT。",
      "zh-Hans": "实时ECB汇率、代购费、EMS运费、£135/€150关税阈值与20% VAT。",
      es: "BCE en vivo, comisión proxy, envío EMS, umbrales £135/€150 y 20% de IVA.",
    },
  },
  {
    title: {
      en: "Seller margin & card-show buylist desk",
      ja: "販売手数料比較・イベント買取デスク",
      "zh-Hant": "賣家利潤與展場收卡台",
      "zh-Hans": "卖家利润与卡展收卡台",
      es: "Margen de venta y mesa de compra en eventos",
    },
    href: "/tools/seller-margin",
    note: {
      en: "Compare 7 selling channels (Cardmarket €100 cap) + fast cash/trade buylist quotes.",
      ja: "7販路（Cardmarket上限€100対応）を比較し、現金・下取り査定も計算。",
      "zh-Hant": "比較7大販賣管道（含Cardmarket €100上限）與現金/換卡報價。",
      "zh-Hans": "对比7大销售渠道（含Cardmarket €100封顶）与现金/置换报价。",
      es: "Compara 7 canales de venta (tope de €100 en Cardmarket) y cotizaciones de compra.",
    },
  },
  {
    title: {
      en: "Card grading breakeven & EV calculator",
      ja: "鑑定の損益分岐・期待値計算",
      "zh-Hant": "卡片評級損益平衡與期望值",
      "zh-Hans": "卡牌评级盈亏平衡与期望值",
      es: "Punto de equilibrio y valor esperado de calificación",
    },
    href: "/tools/grading-roi",
    note: {
      en: "Solve the minimum Gem-10 hit rate needed to beat selling raw today.",
      ja: "素体売却を上回るために必要な最小10評価率を逆算します。",
      "zh-Hant": "反推超越今日裸卡賣價所需的最低10分命中率。",
      "zh-Hans": "反推跑赢今日裸卡售价所需的最低10分率。",
      es: "Calcula la tasa mínima de nota 10 necesaria para superar la venta en crudo hoy.",
    },
  },
  {
    title: {
      en: "Hypergeometric draw & mulligan odds",
      ja: "超幾何ドロー・マリガン確率",
      "zh-Hant": "超幾何起手與調度機率",
      "zh-Hans": "超几何起手与调度概率",
      es: "Probabilidades hipergeométricas de robo y mulligan",
    },
    href: "/play/odds",
    note: {
      en: "One Piece mulligan, Pokémon 6-prize risk, MTG London & Lorcana selective alter.",
      ja: "One Piece引き直し、Pokémonサイド落ち、MTGロンドン、Lorcana選択交換に対応。",
      "zh-Hant": "支援One Piece重抽、Pokémon獎賞卡、MTG倫敦調度與Lorcana選換。",
      "zh-Hans": "支持One Piece重抽、Pokémon奖赏卡、MTG伦敦调度与Lorcana选换。",
      es: "Mulligan de One Piece, 6 premios de Pokémon, Londres de MTG y cambio de Lorcana.",
    },
  },
];

export default async function ServicesPage() {
  const uiLang = await getUiLang();

  return (
    <PageLayout>
      <div lang={uiLang} className="space-y-10">
        <div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-accent">
            {tx(
              {
                en: "The collector’s toolkit",
                ja: "コレクターの道具箱",
                "zh-Hant": "藏家工具箱",
                "zh-Hans": "藏家工具箱",
                es: "La caja de herramientas del coleccionista",
              },
              uiLang,
            )}
          </p>
          <PageHeader
            title={tx(
              {
                en: "Tools for your collection",
                ja: "コレクションのための道具",
                "zh-Hant": "藏家與資料工具",
                "zh-Hans": "卡友与数据工具",
                es: "Herramientas para tu colección",
              },
              uiLang,
            )}
            description={tx(
              {
                en: "Find prices, organise your cards and keep useful records.",
                ja: "相場をさがし、手元のカードを整理し、確かな記録を手元に残します。",
                "zh-Hant": "查詢行情、整理手邊卡片，並保留可靠的紀錄。",
                "zh-Hans": "查询行情、整理手中卡牌，并留存可靠的记录。",
                es: "Consulta precios, organiza tus cartas y conserva registros útiles.",
              },
              uiLang,
            )}
            size="large"
          />
          <ServiceCards uiLang={uiLang} />
        </div>

        <section
          aria-labelledby="traders-shops-builders"
          className="space-y-5 border-t border-border-strong pt-8"
        >
          <div className="max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-[0.12em] text-accent-strong">
              {tx(
                {
                  en: "Market data & automation",
                  ja: "市場データと自動化",
                  "zh-Hant": "市場資料與自動化",
                  "zh-Hans": "市场数据与自动化",
                  es: "Datos de mercado y automatización",
                },
                uiLang,
              )}
            </p>
            <h2 id="traders-shops-builders" className="mt-1 brand-editorial text-2xl text-ink">
              {tx(
                {
                  en: "For traders, indie shops & TCG app builders",
                  ja: "トレーダー、個人ショップ、TCG開発者の方へ",
                  "zh-Hant": "面向交易者、獨立卡店與 TCG 開發者",
                  "zh-Hans": "面向交易者、独立卡店与 TCG 开发者",
                  es: "Para comerciantes, tiendas independientes y creadores de apps TCG",
                },
                uiLang,
              )}
            </h2>
            <p className="mt-2 text-sm leading-6 text-ink-muted">
              {tx(
                {
                  en: "Same canonical SKUs across the web desk, daily CSV/NDJSON snapshots, REST API, and Data MCP. Start on Free (100,000 req/mo, 365-day history); scale cleanly to Collector (£7/mo), Pro (£19/mo), or Business (£79/mo) at",
                  ja: "Webデスク、日次CSV/NDJSONスナップショット、REST API、Data MCPのすべてで同じ共通SKUを使います。まずはFree（月100,000件・365日履歴）から、必要に応じてCollector（£7/月）、Pro（£19/月）、Business（£79/月）へ移行できます：",
                  "zh-Hant": "網頁桌面、每日CSV/NDJSON快照、REST API與Data MCP皆採用同一套標準SKU。可由Free（每月100,000次請求、365天歷史）起步，按需升級至Collector（£7/月）、Pro（£19/月）或Business（£79/月），詳見",
                  "zh-Hans": "网页工作台、每日CSV/NDJSON快照、REST API与Data MCP均采用同一套规范SKU。可从Free（每月100,000次请求、365天历史）起步，按需升级到Collector（£7/月）、Pro（£19/月）或Business（£79/月），详见",
                  es: "Los mismos SKUs canónicos en la web, capturas diarias CSV/NDJSON, API REST y Data MCP. Empieza en Free (100.000 pet./mes, historial de 365 días) y escala a Collector (£7/mes), Pro (£19/mes) o Business (£79/mes) en",
                },
                uiLang,
              )}{" "}
              <Link href="/membership" prefetch={false} className={link}>
                /membership
              </Link>
              {tx({ en: ".", ja: "。", "zh-Hant": "。", "zh-Hans": "。", es: "." }, uiLang)}
            </p>
          </div>

          <ul className="grid gap-px overflow-hidden border border-border-subtle bg-border-subtle sm:grid-cols-2">
            {TRADER_SHOP_SURFACES.map((surface) => (
              <li key={surface.href} className="bg-surface p-5 space-y-2">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <Link
                    href={surface.href}
                    prefetch={false}
                    className={`${link} text-sm font-semibold`}
                  >
                    {tx(surface.label, uiLang)} →
                  </Link>
                  <span className="font-mono text-[11px] text-ink-faint">
                    {tx(surface.badge, uiLang)}
                  </span>
                </div>
                <p className="text-sm leading-6 text-ink-muted">{tx(surface.body, uiLang)}</p>
              </li>
            ))}
          </ul>
        </section>

        <section
          aria-labelledby="market-calculators-heading"
          className="space-y-5 border-t border-border-strong pt-8"
        >
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="max-w-2xl">
              <p className="font-mono text-xs uppercase tracking-[0.12em] text-accent">
                {tx(
                  {
                    en: "Free browser-local tools · Shareable 16:9 result cards",
                    ja: "無料・ブラウザ完結・共有用16:9結果カード",
                    "zh-Hant": "免費本機運算工具・可分享 16:9 結果卡",
                    "zh-Hans": "免费本地运行工具 · 可分享 16:9 结果卡",
                    es: "Herramientas gratuitas locales · Tarjetas compartibles 16:9",
                  },
                  uiLang,
                )}
              </p>
              <h2 id="market-calculators-heading" className="mt-1 brand-editorial text-2xl text-ink">
                {tx(
                  {
                    en: "Interactive market & player calculators",
                    ja: "対話型マーケット・対戦計算機",
                    "zh-Hant": "互動市場與玩家計算機",
                    "zh-Hans": "互动市场与牌手计算器",
                    es: "Calculadoras interactivas de mercado y juego",
                  },
                  uiLang,
                )}
              </h2>
            </div>
            <Link href="/tools" className={`font-mono text-xs ${link}`}>
              {tx(
                {
                  en: "Open all tools hub →",
                  ja: "ツール一覧を開く →",
                  "zh-Hant": "打開完整工具總覽 →",
                  "zh-Hans": "打开全部工具中心 →",
                  es: "Abrir centro de herramientas →",
                },
                uiLang,
              )}
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {MARKET_CALCULATORS.map((calc) => (
              <Link
                key={calc.href}
                href={calc.href}
                className="group rounded-lg border border-border-subtle bg-surface p-4 transition-colors hover:border-accent/60 hover:bg-surface-subtle"
              >
                <p className="text-sm font-semibold text-ink group-hover:text-accent transition-colors">
                  {tx(calc.title, uiLang)} ↗
                </p>
                <p className="mt-1.5 text-xs leading-5 text-ink-muted">{tx(calc.note, uiLang)}</p>
              </Link>
            ))}
          </div>
        </section>

        <section
          aria-labelledby="how-prices-work"
          className="space-y-5 border-t border-border-strong pt-8"
        >
          <div className="max-w-2xl">
            <h2 id="how-prices-work" className="brand-editorial text-2xl text-ink">
              {tx(
                {
                  en: "How prices work",
                  ja: "価格のしくみ",
                  "zh-Hant": "價格如何運作",
                  "zh-Hans": "价格如何运作",
                  es: "Cómo funcionan los precios",
                },
                uiLang,
              )}
            </h2>
            <p className="mt-2 text-sm leading-6 text-ink-muted">
              {tx(
                {
                  en: "Prices depend on available imports; current means latest stored.",
                  ja: "価格は取り込み済みデータに依存します。「現在」とは最新の保存記録を指します。",
                  "zh-Hant": "價格取決於現有匯入紀錄；「目前」指的是最新留存的快照。",
                  "zh-Hans": "价格取决于已有导入记录；“当前”指的是最新保存的数据。",
                  es: "Los precios dependen de las importaciones disponibles; «actual» significa el último registro guardado.",
                },
                uiLang,
              )}{" "}
              <Link href="/methodology/member-pricing" className={link}>
                {tx(
                  {
                    en: "Price meanings and source permissions",
                    ja: "価格の意味と出典許諾",
                    "zh-Hant": "價格定義與來源授權",
                    "zh-Hans": "价格口径与来源许可",
                    es: "Significado de precios y permisos de fuentes",
                  },
                  uiLang,
                )}
              </Link>
            </p>
          </div>

          <ol className="grid gap-px overflow-hidden border border-border-subtle bg-border-subtle sm:grid-cols-3">
            {PRICE_STEPS.map((item) => (
              <li key={item.step} className="bg-surface p-5">
                <span aria-hidden="true" className="font-mono text-xs tabular-nums text-accent">
                  {item.step}
                </span>
                <h3 className="mt-2 text-sm font-semibold text-ink">{tx(item.title, uiLang)}</h3>
                <p className="mt-1.5 text-sm leading-6 text-ink-muted">{tx(item.body, uiLang)}</p>
              </li>
            ))}
          </ol>
        </section>

        <nav
          aria-label={tx(
            {
              en: "Related data and builder surfaces",
              ja: "関連するデータ・開発者向けページ",
              "zh-Hant": "相關資料與開發者頁面",
              "zh-Hans": "相关数据与开发者页面",
              es: "Superficies relacionadas de datos y desarrollo",
            },
            uiLang,
          )}
          className="flex flex-wrap items-center justify-between gap-4 border-t border-border-subtle pt-6 text-sm text-ink-muted"
        >
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            <Link href="/datasets" className={link}>
              {tx(
                {
                  en: "Dataset catalog →",
                  ja: "データセット一覧 →",
                  "zh-Hant": "資料集目錄 →",
                  "zh-Hans": "数据集目录 →",
                  es: "Catálogo de conjuntos de datos →",
                },
                uiLang,
              )}
            </Link>
            <Link href="/standards" className={link}>
              {tx(
                {
                  en: "Card data standards →",
                  ja: "カードデータ標準仕様 →",
                  "zh-Hant": "卡片資料標準 →",
                  "zh-Hans": "卡牌数据标准 →",
                  es: "Estándares de datos de cartas →",
                },
                uiLang,
              )}
            </Link>
            <Link href="/standards/validator" className={link}>
              {tx(
                {
                  en: "Identifier validator →",
                  ja: "識別子バリデータ →",
                  "zh-Hant": "識別碼驗證器 →",
                  "zh-Hans": "标识符校验器 →",
                  es: "Validador de identificadores →",
                },
                uiLang,
              )}
            </Link>
          </div>
          <p>
            {tx(
              {
                en: "Building an integration?",
                ja: "連携ツールを開発していますか？",
                "zh-Hant": "正在開發整合工具？",
                "zh-Hans": "正在开发数据集成？",
                es: "¿Construyendo una integración?",
              },
              uiLang,
            )}{" "}
            <Link href="/agents" className={link}>
              {tx(
                {
                  en: "Agent and API entry →",
                  ja: "エージェント・API入口 →",
                  "zh-Hant": "智能體與 API 入口 →",
                  "zh-Hans": "智能体与 API 入口 →",
                  es: "Entrada de agentes y API →",
                },
                uiLang,
              )}
            </Link>
          </p>
        </nav>
      </div>
    </PageLayout>
  );
}
