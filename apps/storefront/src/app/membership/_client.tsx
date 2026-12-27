"use client";

import { useState } from "react";
import Link from "next/link";
import { tx, type Poly } from "@/lib/i18n";
import type { UiLang } from "@/lib/lang-mode";
import type {
  DataApiBillingInterval,
  DataApiFeature,
  DataApiPlan,
  DataApiPlanId,
} from "@/lib/data-api/plans";
import { BusinessUseBox } from "@/components/membership/BusinessUseBox";
import { BUSINESS_USE_NOTE } from "@/lib/data-api/business-use";
import type { DataApiSaleStatus } from "@/lib/data-api/posture";
import { Button, Card, ErrorAlert } from "@/lib/ui";

type PaidPlanId = Exclude<DataApiPlanId, "free">;

interface MembershipPlansClientProps {
  readonly plans: readonly DataApiPlan[];
  /** Plans not taking new sign-ups. Existing subscribers still manage them in the portal. */
  readonly pausedPlanIds?: readonly DataApiPlanId[];
  /** Plans sold only to a buyer who confirms it is for a business. */
  readonly businessUsePlanIds?: readonly DataApiPlanId[];
  readonly currentPlanId: DataApiPlanId;
  readonly hasOpenSubscription: boolean;
  readonly hasBillingCustomer: boolean;
  readonly signedIn: boolean;
  readonly canCheckout: boolean;
  readonly annualCheckoutAvailable?: boolean;
  readonly saleStatus: DataApiSaleStatus;
  readonly isPastDue?: boolean;
  readonly subscriptionNotice: string | null;
  readonly uiLang?: UiLang;
}

const FEATURE_HIGHLIGHTS: readonly { feature: DataApiFeature; label: Poly }[] = [
  {
    feature: "daily-export",
    label: {
      en: "Daily CSV & NDJSON derived exports",
      ja: "日次CSV・NDJSON派生データ書き出し",
      "zh-Hant": "每日 CSV 與 NDJSON 衍生資料匯出",
      "zh-Hans": "每日 CSV 与 NDJSON 衍生数据导出",
      es: "Exportaciones diarias derivadas en CSV y NDJSON",
    },
  },
  {
    feature: "portfolio-risk-digest",
    label: {
      en: "Weekly portfolio mover & risk digest",
      ja: "週次ポートフォリオ変動・リスク要約",
      "zh-Hant": "每週收藏異動與風險摘要",
      "zh-Hans": "每周收藏异动与风险简报",
      es: "Resumen semanal de movimientos y riesgo del portafolio",
    },
  },
  {
    feature: "cross-market-radar",
    label: {
      en: "JP / US / EU Cross-Market Spread Radar",
      ja: "日・米・欧 クロスマーケットスプレッドレーダー",
      "zh-Hant": "日／美／歐 跨市場價差雷達",
      "zh-Hans": "日／美／欧 跨市场价差雷达",
      es: "Radar de diferenciales entre mercados JP / EE. UU. / UE",
    },
  },
  {
    feature: "commercial-redisplay",
    label: {
      en: "Commercial redisplay rights (with attribution)",
      ja: "商用再表示権（出典明記）",
      "zh-Hant": "商用再展示權（附出處署名）",
      "zh-Hans": "商用再展示权（附出处署名）",
      es: "Derechos de redistribución comercial (con atribución)",
    },
  },
];

const PLAN_COPY_I18N: Record<DataApiPlanId, { summary: Poly; permittedUse: Poly }> = {
  free: {
    summary: {
      en: "Open card lookup, personal collection tracking, and a generous free data API & MCP floor.",
      ja: "公開カード検索、個人コレクション管理、充実した無料データAPI・MCP枠。",
      "zh-Hant": "開放卡片查詢、個人收藏追蹤，以及充裕的免費資料 API 與 MCP 基礎額度。",
      "zh-Hans": "开放卡牌查询、个人收藏追踪，以及充裕的免费数据 API 与 MCP 基础额度。",
      es: "Consulta abierta de cartas, control personal de colección y amplio acceso gratuito a la API y MCP.",
    },
    permittedUse: {
      en: "Your own use, including pricing your own stock.",
      ja: "ご自身の利用（自社在庫の値付けを含む）。",
      "zh-Hant": "個人或自有使用，包含為自有庫存定價。",
      "zh-Hans": "个人或自有使用，包含为自有库存定价。",
      es: "Uso propio, incluida la valoración de tu propio inventario.",
    },
  },
  collector: {
    summary: {
      en: "Full derived history, daily CSV/NDJSON exports, unlimited price alerts, and weekly portfolio mover digest.",
      ja: "全期間の派生履歴、日次CSV/NDJSON書き出し、価格通知無制限、週次ポートフォリオ変動要約。",
      "zh-Hant": "完整衍生歷史、每日 CSV/NDJSON 匯出、無限價格提醒與每週收藏異動摘要。",
      "zh-Hans": "完整衍生历史、每日 CSV/NDJSON 导出、不限量价格提醒与每周收藏异动简报。",
      es: "Historial derivado completo, exportaciones diarias CSV/NDJSON, alertas ilimitadas y resumen semanal de portafolio.",
    },
    permittedUse: {
      en: "Personal collecting, portfolio monitoring, and non-commercial scripts.",
      ja: "個人コレクション、ポートフォリオ監視、非商用スクリプト。",
      "zh-Hant": "個人收藏、資產組合監測與非商業腳本。",
      "zh-Hans": "个人收藏、资产组合监测与非商业脚本。",
      es: "Coleccionismo personal, seguimiento de portafolio y scripts no comerciales.",
    },
  },
  pro: {
    summary: {
      en: "High-quota data API & MCP access, batch SKU crosswalks, and JP/US/EU cross-market spread radar.",
      ja: "大容量API・MCP枠、一括SKU照合、日米欧クロスマーケットスプレッドレーダー。",
      "zh-Hant": "高配額資料 API 與 MCP、批次 SKU 對照解析及日／美／歐跨市場價差雷達。",
      "zh-Hans": "高配额数据 API 与 MCP、批量 SKU 对照解析与日／美／欧跨市场价差雷达。",
      es: "Alta cuota de API y MCP, equivalencias SKU por lotes y radar de diferenciales JP/EE. UU./UE.",
    },
    permittedUse: {
      en: "Internal business use, apps, and active cross-market trading.",
      ja: "社内業務、アプリ開発、クロスマーケット取引の分析。",
      "zh-Hant": "企業內部營運、應用程式開發與跨市場交易分析。",
      "zh-Hans": "企业内部业务、应用开发与跨市场交易分析。",
      es: "Uso comercial interno, aplicaciones y comercio activo entre mercados.",
    },
  },
  business: {
    summary: {
      en: "Commercial redisplay rights, highest API & batch throughput, and multi-key team scale.",
      ja: "商用再表示権、最大API・一括スループット、複数キーでのチーム運用。",
      "zh-Hant": "商用再展示權、最高 API 與批次吞吐量，以及多金鑰團隊規模。",
      "zh-Hans": "商用再展示权、最高 API 与批量吞吐量，以及多密钥团队规模。",
      es: "Derechos de redistribución comercial, máxima capacidad API y lotes, y escala para equipos.",
    },
    permittedUse: {
      en: "Commercial redisplay, with attribution.",
      ja: "出典明記を伴う商用再表示。",
      "zh-Hant": "標明出處的商業再展示。",
      "zh-Hans": "注明出处的商业再展示。",
      es: "Redistribución comercial, con atribución.",
    },
  },
};

function formatGbp(pence: number): string {
  if (pence === 0) return "£0";
  const pounds = pence / 100;
  return Number.isInteger(pounds) ? `£${pounds}` : `£${pounds.toFixed(2)}`;
}

function formatNumber(n: number): string {
  return n.toLocaleString("en-GB");
}

export function MembershipPlansClient({
  plans,
  pausedPlanIds = [],
  businessUsePlanIds = [],
  currentPlanId,
  hasOpenSubscription,
  hasBillingCustomer,
  signedIn,
  canCheckout,
  annualCheckoutAvailable = true,
  saleStatus,
  isPastDue = false,
  subscriptionNotice,
  uiLang = "en",
}: MembershipPlansClientProps) {
  const [interval, setInterval] = useState<DataApiBillingInterval>("month");
  const [busyPlan, setBusyPlan] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmedPlanIds, setConfirmedPlanIds] = useState<readonly DataApiPlanId[]>([]);

  const checkoutErr = tx(
    {
      en: "Could not start Stripe Checkout.",
      ja: "Stripe決済を開始できませんでした。",
      "zh-Hant": "無法啟動 Stripe 結帳。",
      "zh-Hans": "无法启动 Stripe 结账。",
      es: "No se pudo iniciar Stripe Checkout.",
    },
    uiLang,
  );
  const portalErr = tx(
    {
      en: "Could not open the billing portal.",
      ja: "請求ポータルを開けませんでした。",
      "zh-Hant": "無法開啟帳務入口。",
      "zh-Hans": "无法打开计费门户。",
      es: "No se pudo abrir el portal de facturación.",
    },
    uiLang,
  );

  async function startCheckout(plan: PaidPlanId) {
    if (busyPlan) return;
    setBusyPlan(plan);
    setError(null);
    try {
      const res = await fetch("/api/data-api/checkout", {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plan,
          interval,
          ...(businessUsePlanIds.includes(plan) ? { business_use: confirmedPlanIds.includes(plan) } : {}),
        }),
      });
      const body = (await res.json().catch(() => ({}))) as { url?: string; error?: { message?: string } };
      if (!res.ok || typeof body.url !== "string") {
        throw new Error(body.error?.message ?? checkoutErr);
      }
      window.location.assign(body.url);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : checkoutErr);
      setBusyPlan(null);
    }
  }

  async function openPortal() {
    if (busyPlan) return;
    setBusyPlan("portal");
    setError(null);
    try {
      const res = await fetch("/api/data-api/portal", {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const body = (await res.json().catch(() => ({}))) as { url?: string; error?: { message?: string } };
      if (!res.ok || typeof body.url !== "string") {
        throw new Error(body.error?.message ?? portalErr);
      }
      window.location.assign(body.url);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : portalErr);
      setBusyPlan(null);
    }
  }

  return (
    <div className="space-y-6">
      {error && <ErrorAlert description={error} />}

      {subscriptionNotice && (
        <div
          role={isPastDue ? "alert" : undefined}
          className={`flex flex-wrap items-center justify-between gap-3 border p-4 text-sm ${
            isPastDue
              ? "border-warning/50 bg-warning/10 text-ink"
              : "border-border-subtle bg-surface text-ink-muted"
          }`}
        >
          <span>{subscriptionNotice}</span>
          {hasBillingCustomer && (
            <Button
              variant={isPastDue ? "primary" : "secondary"}
              size="sm"
              disabled={busyPlan !== null}
              onClick={openPortal}
            >
              {busyPlan === "portal"
                ? tx(
                    {
                      en: "Opening portal…",
                      ja: "ポータルを開いています…",
                      "zh-Hant": "正在開啟入口…",
                      "zh-Hans": "正在打开门户…",
                      es: "Abriendo portal…",
                    },
                    uiLang,
                  )
                : isPastDue
                  ? tx(
                      {
                        en: "Update payment in Billing Portal",
                        ja: "請求ポータルで支払い方法を更新",
                        "zh-Hant": "在帳務入口更新付款方式",
                        "zh-Hans": "在计费门户更新付款方式",
                        es: "Actualizar pago en el portal",
                      },
                      uiLang,
                    )
                  : tx(
                      {
                        en: "Manage billing in Stripe",
                        ja: "Stripeで請求を管理",
                        "zh-Hant": "在 Stripe 管理帳務",
                        "zh-Hans": "在 Stripe 管理计费",
                        es: "Gestionar facturación en Stripe",
                      },
                      uiLang,
                    )}
            </Button>
          )}
        </div>
      )}

      {/* Monthly / Annual billing interval toggle */}
      <div className="flex flex-wrap items-center justify-between gap-4 border border-border-subtle bg-surface px-4 py-3">
        <div
          role="group"
          aria-label={tx(
            {
              en: "Billing interval",
              ja: "支払い周期",
              "zh-Hant": "計費週期",
              "zh-Hans": "计费周期",
              es: "Periodo de facturación",
            },
            uiLang,
          )}
          className="inline-flex border border-border-subtle bg-page p-0.5"
        >
          <button
            type="button"
            aria-pressed={interval === "month"}
            onClick={() => setInterval("month")}
            className={`px-3.5 py-1.5 text-xs font-medium transition ${
              interval === "month"
                ? "bg-ink text-page"
                : "text-ink-muted hover:text-ink"
            }`}
          >
            {tx(
              {
                en: "Monthly",
                ja: "月払い",
                "zh-Hant": "月繳",
                "zh-Hans": "月付",
                es: "Mensual",
              },
              uiLang,
            )}
          </button>
          <button
            type="button"
            aria-pressed={interval === "year"}
            onClick={() => setInterval("year")}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium transition ${
              interval === "year"
                ? "bg-ink text-page"
                : "text-ink-muted hover:text-ink"
            }`}
          >
            <span>
              {tx(
                {
                  en: "Annual",
                  ja: "年払い",
                  "zh-Hant": "年繳",
                  "zh-Hans": "年付",
                  es: "Anual",
                },
                uiLang,
              )}
            </span>
            <span
              className={`font-mono text-[10px] uppercase tracking-wider ${
                interval === "year" ? "text-page/90" : "text-accent"
              }`}
            >
              {tx(
                {
                  en: "Save 2 months",
                  ja: "2か月分無料",
                  "zh-Hant": "省 2 個月",
                  "zh-Hans": "省 2 个月",
                  es: "Ahorra 2 meses",
                },
                uiLang,
              )}
            </span>
          </button>
        </div>
        <p className="text-xs text-ink-muted">
          {tx(
            {
              en: "All paid prices in GBP ex VAT; UK VAT calculated at Stripe Checkout.",
              ja: "有料プランの価格はすべて英ポンド税抜表示です。英国VATはStripe Checkoutで計算されます。",
              "zh-Hant": "所有付費價格均以英鎊未稅計價；英國 VAT 將於 Stripe Checkout 自動計算。",
              "zh-Hans": "所有付费价格均为英镑不含税价；英国 VAT 将在 Stripe Checkout 自动计算。",
              es: "Todos los precios de pago están en GBP sin IVA; el IVA del Reino Unido se calcula en Stripe Checkout.",
            },
            uiLang,
          )}
        </p>
      </div>

      {interval === "year" && canCheckout && !annualCheckoutAvailable && (
        <p className="text-xs text-ink-muted">
          {tx(
            {
              en: "Annual Stripe price IDs are being activated. Switch to Monthly to subscribe immediately, or check back shortly.",
              ja: "年払い用のStripe価格IDを有効化中です。今すぐ契約する場合は月払いへ切り替えるか、しばらくしてから再度ご確認ください。",
              "zh-Hant": "年繳 Stripe 價格 ID 正在啟用中。請先切換至月繳立即訂閱，或稍後再試。",
              "zh-Hans": "年付 Stripe 价格 ID 正在启用中。如需立即订阅请切回月付，或稍后再试。",
              es: "Los identificadores de precio anual de Stripe se están activando. Cambia a Mensual para suscribirte ahora o vuelve en breve.",
            },
            uiLang,
          )}
        </p>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {plans.map((plan) => {
          const isCurrent = signedIn && currentPlanId === plan.id;
          const isPaid = plan.id !== "free";
          const activePrice = interval === "year" ? plan.annualPrice : plan.price;
          const highlights = FEATURE_HIGHLIGHTS.filter((item) => plan.features.includes(item.feature));
          const annualBlocked = interval === "year" && !annualCheckoutAvailable;
          const copy = PLAN_COPY_I18N[plan.id];
          const asksBusinessUse = businessUsePlanIds.includes(plan.id) && !hasOpenSubscription;
          const confirmed = confirmedPlanIds.includes(plan.id);

          return (
            <Card key={plan.id} className="flex flex-col justify-between space-y-5">
              <div className="space-y-3">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="font-display text-xl font-semibold text-ink">{plan.name}</h2>
                  {isCurrent && (
                    <span className="border border-accent/40 bg-accent/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-accent">
                      {tx(
                        {
                          en: "Current",
                          ja: "利用中",
                          "zh-Hant": "目前方案",
                          "zh-Hans": "当前方案",
                          es: "Actual",
                        },
                        uiLang,
                      )}
                    </span>
                  )}
                </div>

                <div>
                  <span className="font-mono text-3xl font-semibold text-ink">
                    {formatGbp(activePrice.amountPence)}
                  </span>
                  <span className="ml-1 text-xs text-ink-faint">
                    {!isPaid
                      ? tx(
                          {
                            en: "forever",
                            ja: "ずっと無料",
                            "zh-Hant": "永久免費",
                            "zh-Hans": "永久免费",
                            es: "para siempre",
                          },
                          uiLang,
                        )
                      : interval === "year"
                        ? tx(
                            {
                              en: "/ year ex VAT",
                              ja: "/ 年（税抜）",
                              "zh-Hant": "/ 年（未稅）",
                              "zh-Hans": "/ 年（不含税）",
                              es: "/ año sin IVA",
                            },
                            uiLang,
                          )
                        : tx(
                            {
                              en: "/ month ex VAT",
                              ja: "/ 月（税抜）",
                              "zh-Hant": "/ 月（未稅）",
                              "zh-Hans": "/ 月（不含税）",
                              es: "/ mes sin IVA",
                            },
                            uiLang,
                          )}
                  </span>
                  {isPaid && (
                    <p className="mt-1 font-mono text-[11px] text-ink-faint">
                      {interval === "year"
                        ? tx(
                            {
                              en: `2 months free · ${formatGbp(plan.price.amountPence)}/mo if billed monthly`,
                              ja: `2か月分無料・月払いの場合は ${formatGbp(plan.price.amountPence)}/月`,
                              "zh-Hant": `省 2 個月・若月繳為 ${formatGbp(plan.price.amountPence)}/月`,
                              "zh-Hans": `省 2 个月 · 若月付为 ${formatGbp(plan.price.amountPence)}/月`,
                              es: `2 meses gratis · ${formatGbp(plan.price.amountPence)}/mes con facturación mensual`,
                            },
                            uiLang,
                          )
                        : tx(
                            {
                              en: `or ${formatGbp(plan.annualPrice.amountPence)} / yr (2 months free)`,
                              ja: `または年払い ${formatGbp(plan.annualPrice.amountPence)} / 年（2か月分無料）`,
                              "zh-Hant": `或年繳 ${formatGbp(plan.annualPrice.amountPence)} / 年（省 2 個月）`,
                              "zh-Hans": `或年付 ${formatGbp(plan.annualPrice.amountPence)} / 年（省 2 个月）`,
                              es: `o ${formatGbp(plan.annualPrice.amountPence)} / año (2 meses gratis)`,
                            },
                            uiLang,
                          )}
                    </p>
                  )}
                </div>

                <p className="text-sm leading-6 text-ink-muted">
                  {copy ? tx(copy.summary, uiLang) : plan.summary}
                </p>

                <dl className="space-y-1.5 border-t border-border-subtle pt-3 text-xs text-ink-muted">
                  <div className="flex justify-between gap-2">
                    <dt>
                      {tx(
                        {
                          en: "API rate / key",
                          ja: "API上限 / キー",
                          "zh-Hant": "單鑰速率",
                          "zh-Hans": "单密钥速率",
                          es: "Tasa API / clave",
                        },
                        uiLang,
                      )}
                    </dt>
                    <dd className="font-mono text-ink">
                      {formatNumber(plan.requestsPerMinutePerKey)}{" "}
                      {tx(
                        { en: "/ min", ja: "/ 分", "zh-Hant": "/ 分", "zh-Hans": "/ 分", es: "/ min" },
                        uiLang,
                      )}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt>
                      {tx(
                        {
                          en: "Monthly requests",
                          ja: "月間リクエスト",
                          "zh-Hant": "每月請求數",
                          "zh-Hans": "每月请求数",
                          es: "Peticiones mensuales",
                        },
                        uiLang,
                      )}
                    </dt>
                    <dd className="font-mono text-ink">{formatNumber(plan.requestsPerMonthPerAccount)}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt>
                      {tx(
                        {
                          en: "Derived history",
                          ja: "派生データ履歴",
                          "zh-Hant": "衍生歷史區間",
                          "zh-Hans": "衍生历史区间",
                          es: "Historial derivado",
                        },
                        uiLang,
                      )}
                    </dt>
                    <dd className="font-mono text-ink">
                      {plan.historyDays === null
                        ? tx(
                            { en: "Full", ja: "全期間", "zh-Hant": "完整", "zh-Hans": "全量", es: "Completo" },
                            uiLang,
                          )
                        : tx(
                            {
                              en: `${plan.historyDays} days`,
                              ja: `${plan.historyDays}日`,
                              "zh-Hant": `${plan.historyDays} 天`,
                              "zh-Hans": `${plan.historyDays} 天`,
                              es: `${plan.historyDays} días`,
                            },
                            uiLang,
                          )}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt>
                      {tx(
                        {
                          en: "Active API keys",
                          ja: "有効APIキー数",
                          "zh-Hant": "有效 API 金鑰",
                          "zh-Hans": "活跃 API 密钥",
                          es: "Claves API activas",
                        },
                        uiLang,
                      )}
                    </dt>
                    <dd className="font-mono text-ink">{plan.maxActiveKeys}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt>
                      {tx(
                        {
                          en: "Batch SKU resolve",
                          ja: "一括SKU照合",
                          "zh-Hant": "批次 SKU 解析",
                          "zh-Hans": "批量 SKU 解析",
                          es: "Resolución por lotes",
                        },
                        uiLang,
                      )}
                    </dt>
                    <dd className="font-mono text-ink">
                      {formatNumber(plan.maxBatchResolveSize)}{" "}
                      {tx(
                        { en: "/ call", ja: "/ 回", "zh-Hant": "/ 次", "zh-Hans": "/ 次", es: "/ llamada" },
                        uiLang,
                      )}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt>
                      {tx(
                        {
                          en: "Portfolio alerts",
                          ja: "ポートフォリオ通知",
                          "zh-Hant": "收藏價格提醒",
                          "zh-Hans": "收藏价格提醒",
                          es: "Alertas de portafolio",
                        },
                        uiLang,
                      )}
                    </dt>
                    <dd className="font-mono text-ink">
                      {plan.maxActiveAlerts === null
                        ? tx(
                            {
                              en: "Unlimited",
                              ja: "無制限",
                              "zh-Hant": "無上限",
                              "zh-Hans": "不限量",
                              es: "Ilimitadas",
                            },
                            uiLang,
                          )
                        : plan.maxActiveAlerts}
                    </dd>
                  </div>
                </dl>

                {highlights.length > 0 && (
                  <ul className="space-y-1 border-t border-border-subtle pt-3 text-xs text-ink-muted">
                    {highlights.map((item) => (
                      <li key={item.feature} className="flex items-start gap-1.5">
                        <span aria-hidden="true" className="text-accent">+</span>
                        <span>{tx(item.label, uiLang)}</span>
                      </li>
                    ))}
                  </ul>
                )}

                <p className="border-t border-border-subtle pt-3 text-xs leading-5 text-ink-faint">
                  <strong className="text-ink-muted">
                    {tx(
                      {
                        en: "Permitted use:",
                        ja: "利用範囲：",
                        "zh-Hant": "允許用途：",
                        "zh-Hans": "允许用途：",
                        es: "Uso permitido:",
                      },
                      uiLang,
                    )}
                  </strong>{" "}
                  {copy ? tx(copy.permittedUse, uiLang) : plan.permittedUse}
                </p>
              </div>

              <div className="space-y-3 pt-2">
                {asksBusinessUse && (
                  <p className="text-xs leading-5 text-ink-muted">{tx(BUSINESS_USE_NOTE, uiLang)}</p>
                )}
                {asksBusinessUse && signedIn && canCheckout && (
                  <BusinessUseBox
                    checked={confirmed}
                    onChange={(ticked) =>
                      setConfirmedPlanIds((ids) => {
                        if (ids.includes(plan.id) === ticked) return ids;
                        return ticked ? [...ids, plan.id] : ids.filter((id) => id !== plan.id);
                      })
                    }
                    uiLang={uiLang}
                  />
                )}
                {!isPaid ? (
                  signedIn ? (
                    <Link
                      href="/account/data"
                      className="inline-flex w-full items-center justify-center border border-border-subtle px-3 py-2 text-xs font-medium text-ink hover:border-border-strong"
                    >
                      {isCurrent
                        ? tx(
                            {
                              en: "Open keys & usage",
                              ja: "キーと利用量を開く",
                              "zh-Hant": "查看金鑰與用量",
                              "zh-Hans": "查看密钥与用量",
                              es: "Abrir claves y uso",
                            },
                            uiLang,
                          )
                        : tx(
                            {
                              en: "Included with every account",
                              ja: "すべてのアカウントに付帯",
                              "zh-Hant": "所有帳戶均包含",
                              "zh-Hans": "所有账户均包含",
                              es: "Incluido en cada cuenta",
                            },
                            uiLang,
                          )}
                    </Link>
                  ) : (
                    <Link
                      href="/login?return=%2Faccount%2Fdata"
                      className="inline-flex w-full items-center justify-center border border-border-subtle px-3 py-2 text-xs font-medium text-ink hover:border-border-strong"
                    >
                      {tx(
                        {
                          en: "Sign in for Free access",
                          ja: "ログインして無料で使う",
                          "zh-Hant": "登入啟用免費額度",
                          "zh-Hans": "登录启用免费额度",
                          es: "Inicia sesión para acceso Free",
                        },
                        uiLang,
                      )}
                    </Link>
                  )
                ) : pausedPlanIds.includes(plan.id) && !hasOpenSubscription ? (
                  <div className="space-y-2">
                    <span className="inline-flex w-full items-center justify-center border border-dashed border-border-subtle px-3 py-2 text-xs text-ink-faint">
                      {tx(
                        {
                          en: "New sign-ups paused",
                          ja: "新規申し込みを一時停止中",
                          "zh-Hant": "暫停接受新訂閱",
                          "zh-Hans": "暂停接受新订阅",
                          es: "Altas nuevas en pausa",
                        },
                        uiLang,
                      )}
                    </span>
                    <p className="text-[11px] leading-4 text-ink-muted">
                      {tx(
                        {
                          en: `We are updating our sign-up pages for new UK subscription rules. Existing ${plan.name} plans carry on as usual.`,
                          ja: `英国の新しい定期購入ルールに合わせて、申し込みページを更新しています。契約中の${plan.name}プランは、これまでどおり使えます。`,
                          "zh-Hant": `我們正依英國新的訂閱規定更新訂閱頁面。現有的 ${plan.name} 訂閱照常使用。`,
                          "zh-Hans": `我们正按英国新的订阅规定更新订阅页面。现有的 ${plan.name} 订阅照常使用。`,
                          es: `Estamos adaptando nuestras páginas de alta a las nuevas normas británicas sobre suscripciones. Los planes ${plan.name} existentes siguen como siempre.`,
                        },
                        uiLang,
                      )}
                    </p>
                  </div>
                ) : !signedIn ? (
                  <Link
                    href="/login?return=%2Fmembership"
                    className="inline-flex w-full items-center justify-center bg-ink px-3 py-2 text-xs font-semibold text-page hover:opacity-90"
                  >
                    {tx(
                      {
                        en: `Sign in to choose ${plan.name}`,
                        ja: `ログインして${plan.name}を選ぶ`,
                        "zh-Hant": `登入選擇 ${plan.name}`,
                        "zh-Hans": `登录选择 ${plan.name}`,
                        es: `Inicia sesión para elegir ${plan.name}`,
                      },
                      uiLang,
                    )}
                  </Link>
                ) : hasOpenSubscription ? (
                  <Button
                    variant={isCurrent ? "secondary" : "primary"}
                    size="sm"
                    className="w-full"
                    disabled={busyPlan !== null || !hasBillingCustomer}
                    onClick={openPortal}
                  >
                    {busyPlan === "portal"
                      ? tx(
                          {
                            en: "Opening billing portal…",
                            ja: "請求ポータルを開いています…",
                            "zh-Hant": "正在開啟帳務入口…",
                            "zh-Hans": "正在打开计费门户…",
                            es: "Abriendo portal de facturación…",
                          },
                          uiLang,
                        )
                      : isCurrent
                        ? tx(
                            {
                              en: "Manage or cancel",
                              ja: "管理・解約する",
                              "zh-Hant": "管理或取消",
                              "zh-Hans": "管理或取消",
                              es: "Gestionar o cancelar",
                            },
                            uiLang,
                          )
                        : tx(
                            {
                              en: `Switch to ${plan.name} in portal`,
                              ja: `ポータルで${plan.name}へ変更`,
                              "zh-Hant": `在入口切換至 ${plan.name}`,
                              "zh-Hans": `在门户切换至 ${plan.name}`,
                              es: `Cambiar a ${plan.name} en el portal`,
                            },
                            uiLang,
                          )}
                  </Button>
                ) : canCheckout ? (
                  <Button
                    variant="primary"
                    size="sm"
                    className="w-full"
                    disabled={busyPlan !== null || annualBlocked || (asksBusinessUse && !confirmed)}
                    onClick={() => startCheckout(plan.id as PaidPlanId)}
                  >
                    {busyPlan === plan.id
                      ? tx(
                          {
                            en: "Opening Stripe Checkout…",
                            ja: "Stripe決済を開いています…",
                            "zh-Hant": "正在開啟 Stripe 結帳…",
                            "zh-Hans": "正在打开 Stripe 结账…",
                            es: "Abriendo Stripe Checkout…",
                          },
                          uiLang,
                        )
                      : annualBlocked
                        ? tx(
                            {
                              en: "Switch to Monthly to subscribe",
                              ja: "月払いへ切り替えて契約する",
                              "zh-Hant": "切換至月繳以訂閱",
                              "zh-Hans": "切换至月付以订阅",
                              es: "Cambia a Mensual para suscribirte",
                            },
                            uiLang,
                          )
                        : saleStatus === "test-mode-operators-only"
                          ? tx(
                              {
                                en: `Test checkout: ${plan.name} (${interval === "year" ? "annual" : "monthly"})`,
                                ja: `テスト決済：${plan.name}（${interval === "year" ? "年払い" : "月払い"}）`,
                                "zh-Hant": `測試結帳：${plan.name}（${interval === "year" ? "年繳" : "月繳"}）`,
                                "zh-Hans": `测试结账：${plan.name}（${interval === "year" ? "年付" : "月付"}）`,
                                es: `Prueba de pago: ${plan.name} (${interval === "year" ? "anual" : "mensual"})`,
                              },
                              uiLang,
                            )
                          : tx(
                              {
                                en: `Subscribe to ${plan.name} (${interval === "year" ? "annual" : "monthly"})`,
                                ja: `${plan.name}を契約する（${interval === "year" ? "年払い" : "月払い"}）`,
                                "zh-Hant": `訂閱 ${plan.name}（${interval === "year" ? "年繳" : "月繳"}）`,
                                "zh-Hans": `订阅 ${plan.name}（${interval === "year" ? "年付" : "月付"}）`,
                                es: `Suscribirse a ${plan.name} (${interval === "year" ? "anual" : "mensual"})`,
                              },
                              uiLang,
                            )}
                  </Button>
                ) : (
                  <span className="inline-flex w-full items-center justify-center border border-dashed border-border-subtle px-3 py-2 text-xs text-ink-faint">
                    {tx(
                      {
                        en: "Checkout opening soon",
                        ja: "まもなく受付開始",
                        "zh-Hant": "結帳即將開放",
                        "zh-Hans": "结账即将开放",
                        es: "Pago disponible pronto",
                      },
                      uiLang,
                    )}
                  </span>
                )}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
