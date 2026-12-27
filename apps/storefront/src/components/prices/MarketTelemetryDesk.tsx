import Link from "next/link";
import { tx, type Poly } from "@/lib/i18n";
import type { UiLang } from "@/lib/lang-mode";
import type { PublicTelemetrySnapshot } from "@/lib/prices/public-telemetry";
import type { Currency } from "@/lib/fx/rates";

const FX_TICKERS: { code: Currency; region: string; symbol: string }[] = [
  { code: "JPY", region: "JP", symbol: "¥" },
  { code: "USD", region: "US · TCGplayer", symbol: "$" },
  { code: "EUR", region: "EU · Cardmarket", symbol: "€" },
  { code: "HKD", region: "APAC", symbol: "HK$" },
  { code: "CHF", region: "CH", symbol: "CHF " },
];

const SOURCE_COPY: Record<string, { role: Poly; access: Poly }> = {
  cardrush: {
    role: {
      en: "Japanese retail prices, collected until 27 December 2026",
      ja: "日本の店頭価格（2026年12月27日に収集終了）",
      "zh-Hant": "日本零售價格（已於2026年12月27日停止收集）",
      "zh-Hans": "日本零售价格（已于2026年12月27日停止收集）",
      es: "Precios minoristas de Japón, recopilados hasta el 27 de diciembre de 2026",
    },
    access: {
      en: "No longer shown · never in API/downloads",
      ja: "現在は非表示・APIやダウンロードには非公開",
      "zh-Hant": "不再顯示・不提供API或下載",
      "zh-Hans": "不再展示 · 不进入API或下载",
      es: "Ya no se muestran · nunca en API ni descargas",
    },
  },
  tcgplayer: {
    role: {
      en: "North American price-guide benchmarks",
      ja: "北米の相場基準データ",
      "zh-Hant": "北美行情基準數據",
      "zh-Hans": "北美行情基准数据",
      es: "Referencias de precios de Norteamérica",
    },
    access: {
      en: "Display-only on Cambridge pages · derived inputs under permission",
      ja: "Cambridgeページ表示専用・許諾に基づく算出入力",
      "zh-Hant": "僅限Cambridge頁面顯示・依授權作衍生計算輸入",
      "zh-Hans": "仅限Cambridge页面展示 · 按许可作为衍生计算输入",
      es: "Solo visualización en páginas de Cambridge · insumos derivados bajo permiso",
    },
  },
  cardmarket: {
    role: {
      en: "European daily market-file benchmarks",
      ja: "欧州の日次マーケット基準データ",
      "zh-Hant": "歐洲每日市場基準數據",
      "zh-Hans": "欧洲每日市场基准数据",
      es: "Referencias diarias del mercado europeo",
    },
    access: {
      en: "Member display · bulk export paused per 2026-11-24 review",
      ja: "会員向け表示・一括書き出しは2026-11-24の見直しにより停止中",
      "zh-Hant": "會員檢視・批次匯出按2026-11-24檢視暫停",
      "zh-Hans": "会员查看 · 批量导出按2026-11-24评审暂停",
      es: "Vista para miembros · exportación masiva pausada según revisión del 2026-11-24",
    },
  },
  scryfall: {
    role: {
      en: "Magic: The Gathering catalog & value-added lookup",
      ja: "Magic: The Gathering目録・参照データ",
      "zh-Hant": "Magic: The Gathering目錄與輔助查詢",
      "zh-Hans": "Magic: The Gathering目录与辅助查询",
      es: "Catálogo y consulta de valor añadido de Magic: The Gathering",
    },
    access: {
      en: "Policy-governed free value-added use · activation staged",
      ja: "規約に沿った無料付加利用・有効化は段階準備中",
      "zh-Hant": "依條款免費輔助使用・啟用排程中",
      "zh-Hans": "按条款免费增值使用 · 启用排期中",
      es: "Uso gratuito de valor añadido según política · activación por fases",
    },
  },
};

function fmtFx(rate: number, code: Currency, symbol: string): string {
  if (!Number.isFinite(rate)) return "—";
  if (code === "JPY") return `${symbol}${Math.round(rate).toLocaleString("en-GB")}`;
  return `${symbol}${rate.toFixed(2)}`;
}

function DeltaPill({ value }: { value: string | null }) {
  if (!value) {
    return (
      <span className="border border-border-subtle bg-surface-subtle px-2 py-0.5 font-mono text-[11px] text-ink-faint">
        7d —
      </span>
    );
  }
  const n = Number(value);
  const cls =
    Number.isFinite(n) && n > 0
      ? "border-bid/40 bg-secondary-wash text-bid"
      : Number.isFinite(n) && n < 0
        ? "border-ask/40 bg-accent-wash text-ask"
        : "border-border-subtle bg-surface-subtle text-ink-muted";
  return (
    <span className={`border px-2 py-0.5 font-mono text-[11px] tabular-nums ${cls}`}>
      {Number.isFinite(n) && n > 0 ? "+" : ""}
      {value}%
    </span>
  );
}

/**
 * Public market telemetry desk — surfaces real ECB FX rates, catalog depth,
 * pull-rate transparency, and Cambridge-derived indices/spreads (when published)
 * without ever exposing raw member-only upstream prices or synthetic numbers.
 * Those rows include ended CardRush series, so no label here calls them live.
 */
export function MarketTelemetryDesk({
  telemetry,
  compact = false,
  uiLang = "en",
}: {
  telemetry: PublicTelemetrySnapshot;
  compact?: boolean;
  uiLang?: UiLang;
}) {
  const topCatalog = [...telemetry.catalogGames]
    .filter((g) => (g.cardCount ?? 0) > 0)
    .sort((a, b) => (b.cardCount ?? 0) - (a.cardCount ?? 0))
    .slice(0, compact ? 4 : 6);
  const maxCatalog = Math.max(1, ...topCatalog.map((g) => g.cardCount ?? 0));

  const isLive = telemetry.derivedStatus === "live";

  const derivedStatusNote =
    uiLang === "en"
      ? telemetry.derivedReason
      : isLive
        ? tx(
            {
              en: telemetry.derivedReason,
              ja: "Cambridge算出のGBP指数と地域間スプレッドです。それぞれに日付が付いています。CardRushの価格収集は2026年12月27日に終了しました。スプレッドはすべてCardRushとの比較のため、新しいCardRush指数とスプレッドの作成は2027年1月3日ごろまでに終わります。CC0ではなく、外部ショップの生の掲載価格は含みません。",
              "zh-Hant": "Cambridge衍生的英鎊指數與跨區價差，各自附有日期。我們已於2026年12月27日停止收集CardRush價格；所有價差都是與CardRush作比較，因此約2027年1月3日後，不會再有新的CardRush指數與價差。並非CC0，亦不含第三方原始掛牌價格。",
              "zh-Hans": "Cambridge衍生的英镑指数与跨区价差，各自附有日期。我们已于2026年12月27日停止收集CardRush价格；所有价差都是与CardRush作比较，因此约2027年1月3日后，不会再有新的CardRush指数与价差。并非CC0，也不含第三方原始挂牌价格。",
              es: "Índices en GBP y diferenciales entre mercados derivados por Cambridge, cada uno con su fecha. El 27 de diciembre de 2026 dejamos de recopilar precios de CardRush y todos los diferenciales se comparan con CardRush, así que hacia el 3 de enero de 2027 dejará de haber nuevos índices de CardRush y nuevos diferenciales. No son CC0 y no incluyen precios sin procesar de terceros.",
            },
            uiLang,
          )
        : tx(
            {
              en: telemetry.derivedReason,
              ja: "ECB為替レートと目録件数を公開中です。Cambridge算出指数は許諾済みのデータ公開準備が整い次第、段階的に有効化されます。",
              "zh-Hant": "ECB即時匯率與目錄統計已公開；Cambridge衍生指數待授權資料發佈完成後分階段啟用。",
              "zh-Hans": "ECB实时汇率与目录统计已公开；Cambridge衍生指数将在许可数据发布后分阶段启用。",
              es: "Tipos de cambio del BCE y catálogo público activos; los índices derivados de Cambridge se activarán por fases según permisos.",
            },
            uiLang,
          );

  return (
    <section
      lang={uiLang}
      aria-label={tx(
        {
          en: "Market telemetry and cross-region pricing",
          ja: "相場指標と地域間為替",
          "zh-Hant": "行情指標與跨區匯率",
          "zh-Hans": "行情指标与跨区汇率",
          es: "Telemetría de mercado y precios entre regiones",
        },
        uiLang,
      )}
      className="rounded-xl border border-border-subtle bg-surface p-5 sm:p-6"
    >
      {/* Top header + status pill */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border-subtle pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-surface-subtle px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-accent">
              <span
                aria-hidden="true"
                className={`h-2 w-2 rounded-full ${isLive ? "bg-ok" : "bg-warning"}`}
              />
              {isLive
                ? tx(
                    {
                      en: "Derived indices, each dated",
                      ja: "算出指数・日付つき",
                      "zh-Hant": "衍生指數・各附日期",
                      "zh-Hans": "衍生指数 · 各附日期",
                      es: "Índices derivados, con fecha",
                    },
                    uiLang,
                  )
                : tx(
                    {
                      en: "ECB FX live · Derived indices staged",
                      ja: "ECB為替ライブ・算出指数は準備中",
                      "zh-Hant": "ECB匯率即時・衍生指數準備中",
                      "zh-Hans": "ECB汇率实时 · 衍生指数准备中",
                      es: "Divisas BCE en vivo · Índices derivados en preparación",
                    },
                    uiLang,
                  )}
            </span>
            <span className="font-mono text-xs text-ink-faint">
              ECB FX {(telemetry.fxRates?.as_of ?? "—").slice(0, 10)} ({telemetry.fxRates?.source ?? "fallback"})
            </span>
          </div>
          <h2 className="brand-editorial mt-3 text-xl text-ink sm:text-2xl">
            {tx(
              {
                en: "Trading card price telemetry & global FX corridor",
                ja: "カード相場指標とグローバル為替コリドー",
                "zh-Hant": "卡牌行情指標與全球匯率走廊",
                "zh-Hans": "卡牌行情指标与全球汇率走廊",
                es: "Telemetría de precios de cartas y corredor global de divisas",
              },
              uiLang,
            )}
          </h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-ink-muted">
            {derivedStatusNote}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/infographics?slug=cross-market-fx-corridor"
            prefetch={false}
            className="inline-flex min-h-11 items-center rounded-lg border border-border-strong bg-surface-elevated px-3.5 py-2 font-mono text-xs font-semibold text-ink transition hover:border-accent hover:text-accent"
          >
            {tx(
              {
                en: "Export FX infographic →",
                ja: "為替図表を書き出す →",
                "zh-Hant": "匯出匯率圖表 →",
                "zh-Hans": "导出汇率图表 →",
                es: "Exportar infografía FX →",
              },
              uiLang,
            )}
          </Link>
          <Link
            href="/market/pulse"
            prefetch={false}
            className="inline-flex min-h-11 items-center rounded-lg border border-accent bg-accent-wash px-3.5 py-2 font-mono text-xs font-semibold text-accent transition hover:text-accent-strong"
          >
            {tx(
              {
                en: "Market Pulse →",
                ja: "Market Pulse →",
                "zh-Hant": "市場脈動 →",
                "zh-Hans": "市场脉动 →",
                es: "Pulso del mercado →",
              },
              uiLang,
            )}
          </Link>
        </div>
      </div>

      {/* Live ECB FX Strip */}
      <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
        {FX_TICKERS.map((fx) => (
          <div
            key={fx.code}
            className="rounded-lg border border-border-subtle bg-page px-3.5 py-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-accent">
                £1 → {fx.code}
              </span>
              <span className="font-mono text-[10px] text-ink-faint">{fx.region}</span>
            </div>
            <p className="tech-tabular mt-1.5 text-lg font-semibold text-ink">
              {fmtFx(telemetry.fxRates?.rates?.[fx.code] ?? Number.NaN, fx.code, fx.symbol)}
            </p>
          </div>
        ))}
      </div>

      {/* Main Telemetry Grid */}
      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        {/* Left: Derived Indices & Spreads OR Regional Source Matrix */}
        <div className="rounded-lg border border-border-subtle bg-page p-4 sm:p-5">
          {isLive && telemetry.indices.length > 0 ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-accent">
                  {tx(
                    {
                      en: "Cambridge-Derived GBP Indices (ctcg.market-derived/v1)",
                      ja: "Cambridge算出GBP指数（ctcg.market-derived/v1）",
                      "zh-Hant": "Cambridge衍生GBP指數（ctcg.market-derived/v1）",
                      "zh-Hans": "Cambridge衍生GBP指数（ctcg.market-derived/v1）",
                      es: "Índices GBP derivados por Cambridge (ctcg.market-derived/v1)",
                    },
                    uiLang,
                  )}
                </h3>
                <span className="font-mono text-[11px] text-ink-faint">
                  {tx({ en: "Base 100", ja: "基準 100", "zh-Hant": "基期 100", "zh-Hans": "基期 100", es: "Base 100" }, uiLang)}
                </span>
              </div>
              <div className="mt-3 divide-y divide-border-subtle">
                {telemetry.indices.slice(0, compact ? 4 : 8).map((idx) => (
                  <div
                    key={`${idx.game}-${idx.market}`}
                    className="flex flex-wrap items-center justify-between gap-3 py-2.5"
                  >
                    <div>
                      <p className="font-mono text-xs font-semibold uppercase text-ink">
                        {idx.game} · {idx.market}
                      </p>
                      <p className="font-mono text-[11px] text-ink-faint">
                        {idx.constituents}{" "}
                        {tx(
                          {
                            en: "constituent SKUs · as of",
                            ja: "構成SKU・基準日",
                            "zh-Hant": "個成分SKU・截至",
                            "zh-Hans": "个成分SKU · 截至",
                            es: "SKUs componentes · al",
                          },
                          uiLang,
                        )}{" "}
                        {idx.asOf}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="tech-tabular text-base font-semibold text-ink">
                        {idx.level}
                      </span>
                      <DeltaPill value={idx.change7d} />
                    </div>
                  </div>
                ))}
              </div>
              {telemetry.premiums.length > 0 && (
                <div className="mt-4 border-t border-border-subtle pt-4">
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-secondary">
                    {tx(
                      {
                        en: "Last Recorded Cross-Market Spread Ratios (Median)",
                        ja: "最後に記録した地域間スプレッド比率（中央値）",
                        "zh-Hant": "最後記錄的跨區價差比率（中位數）",
                        "zh-Hans": "最后记录的跨市场价差比率（中位数）",
                        es: "Últimos ratios de diferencial entre mercados registrados (mediana)",
                      },
                      uiLang,
                    )}
                  </p>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    {telemetry.premiums.slice(0, 4).map((prem) => (
                      <div
                        key={`${prem.game}-${prem.setCode}-${prem.market}-${prem.baseMarket}`}
                        className="rounded border border-border-subtle bg-surface px-3 py-2"
                      >
                        <div className="flex items-center justify-between gap-2 font-mono text-xs">
                          <span className="font-semibold uppercase text-ink">
                            {prem.setCode} · {prem.market}/{prem.baseMarket}
                          </span>
                          <span className="font-semibold text-bid">{prem.ratioMedian}×</span>
                        </div>
                        <p className="mt-0.5 font-mono text-[10px] text-ink-faint">
                          IQR {prem.ratioP25}×–{prem.ratioP75}× · {prem.skuCount} SKUs · {prem.asOf}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <>
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-accent">
                  {tx(
                    {
                      en: "Regional Pricing Sources & Rights Posture",
                      ja: "地域別データ源と利用権限",
                      "zh-Hant": "地區價格來源與授權邊界",
                      "zh-Hans": "地区价格来源与权利边界",
                      es: "Fuentes regionales de precios y derechos",
                    },
                    uiLang,
                  )}
                </h3>
                <span className="font-mono text-[11px] text-ink-faint">
                  {tx(
                    {
                      en: "No synthetic prices",
                      ja: "架空の価格なし",
                      "zh-Hant": "無捏造價格",
                      "zh-Hans": "无合成价格",
                      es: "Sin precios sintéticos",
                    },
                    uiLang,
                  )}
                </span>
              </div>
              <ul className="mt-3 divide-y divide-border-subtle">
                {telemetry.sources.map((src) => {
                  const localized = SOURCE_COPY[src.id];
                  return (
                    <li key={src.id} className="py-3 first:pt-1 last:pb-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-ink">
                          {src.name}{" "}
                          <span className="ml-1 font-mono text-[11px] font-normal text-accent">
                            [{src.region} · {src.currency}]
                          </span>
                        </span>
                        <span className="font-mono text-[11px] text-ink-faint">
                          {src.id === "scryfall"
                            ? tx({ en: "Staged", ja: "準備中", "zh-Hant": "排程中", "zh-Hans": "准备中", es: "En preparación" }, uiLang)
                            : tx({ en: "Attributed", ja: "出典明記", "zh-Hant": "已署名", "zh-Hans": "已署名", es: "Acreditado" }, uiLang)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs leading-5 text-ink-muted">
                        {localized ? tx(localized.role, uiLang) : src.role}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-ink-faint">
                        {localized ? tx(localized.access, uiLang) : src.access}
                      </p>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>

        {/* Right: Observed Catalog Depth + Pull-Rate Odds Signal */}
        <div className="flex flex-col gap-4">
          <div className="rounded-lg border border-border-subtle bg-page p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-secondary">
                {tx(
                  {
                    en: "Observed Catalog Depth",
                    ja: "収録目録の件数",
                    "zh-Hant": "已收錄目錄深度",
                    "zh-Hans": "已收录目录深度",
                    es: "Profundidad del catálogo observado",
                  },
                  uiLang,
                )}
              </h3>
              <span className="font-mono text-[11px] text-ink-faint">
                {telemetry.catalogAvailable
                  ? `${telemetry.totalObservedCards.toLocaleString("en-GB")} ${tx(
                      {
                        en: "live rows",
                        ja: "件",
                        "zh-Hant": "筆紀錄",
                        "zh-Hans": "条记录",
                        es: "registros activos",
                      },
                      uiLang,
                    )}`
                  : tx(
                      {
                        en: "Catalog offline",
                        ja: "目録オフライン",
                        "zh-Hant": "目錄暫不可用",
                        "zh-Hans": "目录暂不可用",
                        es: "Catálogo fuera de línea",
                      },
                      uiLang,
                    )}
              </span>
            </div>

            {topCatalog.length > 0 ? (
              <ul className="mt-3 space-y-2.5">
                {topCatalog.map((game) => {
                  const pct = Math.max(
                    6,
                    Math.round(((game.cardCount ?? 0) / maxCatalog) * 100),
                  );
                  return (
                    <li key={game.slug}>
                      <Link
                        href={`/prices/${game.slug}`}
                        prefetch={false}
                        className="group block rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                      >
                        <div className="flex items-baseline justify-between gap-2 text-xs">
                          <span className="font-medium text-ink group-hover:text-accent">
                            {game.name}{" "}
                            <span className="font-mono text-[10px] text-ink-faint">
                              [{game.code}]
                            </span>
                          </span>
                          <span className="tech-tabular text-ink-muted">
                            {(game.cardCount ?? 0).toLocaleString("en-GB")}
                          </span>
                        </div>
                        <div className="mt-1 h-2 overflow-hidden rounded-full bg-surface-subtle">
                          <div
                            className="h-full rounded-full bg-accent transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-3 text-xs leading-6 text-ink-muted">
                {tx(
                  {
                    en: "Live catalog counts are currently unavailable. Browse curated game routes or check",
                    ja: "現在の目録件数を読み込めませんでした。各ゲームの案内か、こちらを確認できます。",
                    "zh-Hant": "暫時未能讀取即時目錄件數。你可以瀏覽各遊戲頁面或查看",
                    "zh-Hans": "暂时无法读取实时目录数量。你可以浏览各游戏页面或查看",
                    es: "Los recuentos del catálogo en vivo no están disponibles ahora. Puedes recorrer las rutas por juego o revisar",
                  },
                  uiLang,
                )}{" "}
                <Link href="/prices/coverage" className="text-accent underline underline-offset-4">
                  {tx(
                    {
                      en: "source coverage",
                      ja: "データ源のカバレッジ",
                      "zh-Hant": "來源覆蓋狀況",
                      "zh-Hans": "来源覆盖情况",
                      es: "la cobertura de fuentes",
                    },
                    uiLang,
                  )}
                </Link>
                .
              </p>
            )}
          </div>

          <div className="rounded-lg border border-border-subtle bg-page p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-warning">
                {tx(
                  {
                    en: "Booster Odds Transparency",
                    ja: "封入率の開示状況",
                    "zh-Hant": "補充包機率透明度",
                    "zh-Hans": "补充包概率透明度",
                    es: "Transparencia de probabilidades",
                  },
                  uiLang,
                )}
              </h3>
              <span className="font-mono text-[11px] text-ink-faint">
                {telemetry.pullSummary.trackedGames}{" "}
                {tx(
                  {
                    en: "games",
                    ja: "タイトル",
                    "zh-Hant": "款遊戲",
                    "zh-Hans": "款游戏",
                    es: "juegos",
                  },
                  uiLang,
                )}
              </span>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              <div className="rounded border border-border-subtle bg-surface p-2.5">
                <p className="tech-tabular text-xl font-bold text-ok">
                  {telemetry.pullSummary.publishersFull}
                </p>
                <p className="font-mono text-[10px] uppercase text-ink-faint">
                  {tx({ en: "Official", ja: "公式開示", "zh-Hant": "官方公開", "zh-Hans": "官方公开", es: "Oficial" }, uiLang)}
                </p>
              </div>
              <div className="rounded border border-border-subtle bg-surface p-2.5">
                <p className="tech-tabular text-xl font-bold text-warning">
                  {telemetry.pullSummary.publishersPartial}
                </p>
                <p className="font-mono text-[10px] uppercase text-ink-faint">
                  {tx({ en: "Partial", ja: "一部開示", "zh-Hant": "部分公開", "zh-Hans": "部分公开", es: "Parcial" }, uiLang)}
                </p>
              </div>
              <div className="rounded border border-border-subtle bg-surface p-2.5">
                <p className="tech-tabular text-xl font-bold text-ask">
                  {telemetry.pullSummary.publishersNone}
                </p>
                <p className="font-mono text-[10px] uppercase text-ink-faint">
                  {tx({ en: "Zero odds", ja: "非開示", "zh-Hant": "未公開", "zh-Hans": "未公开", es: "Sin datos" }, uiLang)}
                </p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <Link
                href="/pulls"
                prefetch={false}
                className="text-accent underline underline-offset-4 hover:text-accent-strong"
              >
                {tx(
                  {
                    en: "Explore 13-game pull odds →",
                    ja: "13タイトルの封入率を見る →",
                    "zh-Hant": "瀏覽13款遊戲抽卡機率 →",
                    "zh-Hans": "浏览13款游戏抽卡概率 →",
                    es: "Ver probabilidades en 13 juegos →",
                  },
                  uiLang,
                )}
              </Link>
              <Link
                href="/infographics?slug=pull-rate-transparency"
                prefetch={false}
                className="font-mono text-[11px] text-ink-muted hover:text-ink"
              >
                {tx(
                  {
                    en: "Download chart ↗",
                    ja: "図表を保存 ↗",
                    "zh-Hant": "下載圖表 ↗",
                    "zh-Hans": "下载图表 ↗",
                    es: "Descargar gráfico ↗",
                  },
                  uiLang,
                )}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
