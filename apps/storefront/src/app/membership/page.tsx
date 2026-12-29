import type { Metadata } from "next";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { tx } from "@/lib/i18n";
import { getUiLang } from "@/lib/lang-mode-server";
import { DATA_API_PLANS, DATA_API_PLAN_IDS, type DataApiPlanId } from "@/lib/data-api/plans";
import {
  dataApiActiveBillingEnvironment,
  dataApiAsksBusinessUse,
  dataApiSaleStatus,
  dataApiSignUps,
} from "@/lib/data-api/posture";
import { DATA_API_PAST_DUE_GRACE_DAYS, readAccountEntitlement } from "@/lib/data-api/entitlements";
import {
  findDataApiCustomer,
  inspectDataApiBillingConfig,
  listOpenDataApiSubscriptions,
} from "@/lib/data-api/billing";
import { subscriptionToDescribe } from "@/lib/data-api/billing/events";
import { isAccountAdmissionOpen, NEW_ACCOUNTS_CLOSED } from "@/lib/release/production-gates";
import { Audience, Callout, PageHeader, PageLayout, audienceMetadata } from "@/lib/ui";
import { MembershipPlansClient } from "./_client";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const uiLang = await getUiLang();
  return {
    title: tx(
      {
        en: "Membership & data plans — Cambridge TCG",
        ja: "メンバーシップとデータプラン — Cambridge TCG",
        "zh-Hant": "會員與資料方案｜Cambridge TCG",
        "zh-Hans": "会员与数据方案 · Cambridge TCG",
        es: "Membresía y planes de datos — Cambridge TCG",
      },
      uiLang,
    ),
    description: tx(
      {
        en: "Free forever for card search and a 25,000 req/mo Data API & MCP floor. Paid plans add full derived history, daily exports and a weekly portfolio risk digest; only Business allows commercial redisplay.",
        ja: "カード検索と、月間25,000リクエストのData API・MCP無料枠はずっと無料。有料プランでは、全期間の派生履歴、日次書き出し、週次ポートフォリオリスク要約が使えます。商用再表示ができるのはBusinessプランのみです。",
        "zh-Hant": "卡片查詢與每月 25,000 次請求的 Data API 與 MCP 基礎額度永久免費；付費方案提供完整衍生歷史、每日匯出與每週收藏風險摘要，商用再展示權僅限 Business 方案。",
        "zh-Hans": "卡牌查询与每月 25,000 次请求的 Data API 及 MCP 基础额度永久免费；付费方案提供完整衍生历史、每日导出与每周收藏风险简报，商用再展示权仅限 Business 方案。",
        es: "Gratis para siempre: búsqueda de cartas y 25.000 peticiones/mes en Data API y MCP. Los planes de pago añaden historial derivado completo, exportaciones diarias y un resumen semanal de riesgo del portafolio; la redistribución comercial solo está en Business.",
      },
      uiLang,
    ),
    other: audienceMetadata("consumer", ["seller", "documentation", "builder"]),
  };
}

export default async function MembershipPage({
  searchParams,
}: {
  searchParams?: Promise<{ billing?: string }>;
}) {
  const [params, session, uiLang] = await Promise.all([
    searchParams ? searchParams : Promise.resolve({} as { billing?: string }),
    auth(),
    getUiLang(),
  ]);
  const userId = session?.user?.id ?? null;
  const isAdmin = session?.user?.role === "admin";
  const saleStatus = dataApiSaleStatus();
  const billingEnv = dataApiActiveBillingEnvironment();
  const billingConfig = inspectDataApiBillingConfig();
  const annualCheckoutAvailable = billingConfig.ok && billingConfig.config.annualPrices !== null;

  let currentPlanId: DataApiPlanId = "free";
  let hasOpenSubscription = false;
  let subscribedPlanId: DataApiPlanId | null = null;
  let hasBillingCustomer = false;
  let isPastDue = false;
  let subscriptionNotice: string | null = null;

  if (userId) {
    try {
      const [entitlementRes, customerId, openSubs] = await Promise.all([
        readAccountEntitlement(userId, undefined, billingEnv),
        findDataApiCustomer(userId, { environment: billingEnv }).catch(() => null),
        listOpenDataApiSubscriptions(userId, { environment: billingEnv }).catch(() => []),
      ]);
      currentPlanId = entitlementRes.entitlement.planId;
      hasBillingCustomer = customerId !== null;
      hasOpenSubscription = openSubs.length > 0;
      const latest = subscriptionToDescribe(openSubs, currentPlanId);
      if (latest) {
        subscribedPlanId = latest.planId;
        const planName = DATA_API_PLANS[latest.planId].name;
        const endDate = latest.currentPeriodEnd ? latest.currentPeriodEnd.slice(0, 10) : null;
        isPastDue = latest.status === "past_due";
        const endsNote = tx(
          {
            en: ` Your ${planName} subscription is set to end and will not renew.`,
            ja: `${planName}プランは解約手続き済みで、更新されません。`,
            "zh-Hant": `你的 ${planName} 訂閱已設定取消，不會再續訂。`,
            "zh-Hans": `你的 ${planName} 订阅已设置取消，不会再续订。`,
            es: ` Tu suscripción ${planName} está programada para finalizar y no se renovará.`,
          },
          uiLang,
        );
        if (isPastDue && currentPlanId === "free") {
          // The grace period has ended.
          subscriptionNotice = tx(
            {
              en: `Payment failed on your ${planName} subscription and the ${DATA_API_PAST_DUE_GRACE_DAYS}-day grace period has ended, so your account is on Free limits. Your subscription has not ended: Stripe may try your card again for the full price, and your ${planName} limits come back once a payment goes through. You can pay now or update your card in the Stripe billing portal.`,
              ja: `${planName}プランのお支払いに失敗し、${DATA_API_PAST_DUE_GRACE_DAYS}日間の猶予期間が終了したため、現在はFreeの上限が適用されています。契約は終了していません。Stripeが全額の請求をもう一度試みることがあり、支払いが完了すると${planName}の上限に戻ります。Stripe請求ポータルで、今すぐのお支払いやカード情報の更新ができます。`,
              "zh-Hant": `你的 ${planName} 訂閱扣款失敗，${DATA_API_PAST_DUE_GRACE_DAYS} 天寬限期已結束，帳戶目前適用 Free 額度。訂閱尚未結束：Stripe 可能會再次嘗試收取全額費用，付款成功後即恢復 ${planName} 額度。你可以在 Stripe 帳務入口立即付款或更新付款方式。`,
              "zh-Hans": `你的 ${planName} 订阅扣款失败，${DATA_API_PAST_DUE_GRACE_DAYS} 天宽限期已结束，账户目前适用 Free 额度。订阅尚未结束：Stripe 可能会再次尝试收取全额费用，付款成功后即恢复 ${planName} 额度。你可以在 Stripe 计费门户立即付款或更新银行卡。`,
              es: `Falló el pago de tu suscripción ${planName} y el periodo de gracia de ${DATA_API_PAST_DUE_GRACE_DAYS} días ha terminado, así que tu cuenta tiene los límites Free. Tu suscripción no ha terminado: Stripe puede volver a intentar el cobro del precio completo, y recuperarás tus límites de ${planName} cuando se complete un pago. Puedes pagar ahora o actualizar tu tarjeta en el portal de Stripe.`,
            },
            uiLang,
          );
          subscriptionNotice += latest.cancelAtPeriodEnd ? endsNote : "";
        } else if (isPastDue) {
          subscriptionNotice = tx(
            {
              en: `Payment failed on your ${planName} subscription — your ${planName} limits remain active during the ${DATA_API_PAST_DUE_GRACE_DAYS}-day grace period while Stripe retries. Update your card in the Stripe billing portal to avoid stepping down to Free.`,
              ja: `${planName}プランのお支払いに失敗しました。Stripeの再試行中、${DATA_API_PAST_DUE_GRACE_DAYS}日間の猶予期間は${planName}の上限をそのまま維持します。Freeへ戻るのを防ぐため、Stripe請求ポータルでカード情報を更新してください。`,
              "zh-Hant": `你的 ${planName} 訂閱扣款失敗——在 Stripe 重試扣款期間，你的 ${planName} 額度將保留 ${DATA_API_PAST_DUE_GRACE_DAYS} 天寬限期。請至 Stripe 帳務入口更新付款方式，以免降回 Free 方案。`,
              "zh-Hans": `你的 ${planName} 订阅扣款失败——在 Stripe 重试期间，你的 ${planName} 额度将在 ${DATA_API_PAST_DUE_GRACE_DAYS} 天宽限期内继续有效。请在 Stripe 计费门户更新银行卡，以避免降回 Free 方案。`,
              es: `Falló el pago de tu suscripción ${planName}: tus límites de ${planName} siguen activos durante el periodo de gracia de ${DATA_API_PAST_DUE_GRACE_DAYS} días mientras Stripe reintenta el cobro. Actualiza tu tarjeta en el portal de Stripe para evitar volver al plan Free.`,
            },
            uiLang,
          );
          subscriptionNotice += latest.cancelAtPeriodEnd ? endsNote : "";
        } else {
          subscriptionNotice = latest.cancelAtPeriodEnd && endDate
            ? tx(
                {
                  en: `Your ${planName} subscription (${latest.status}) is scheduled to end on ${endDate} UTC.`,
                  ja: `${planName}プラン（${latest.status}）は${endDate} UTCに終了予定です。`,
                  "zh-Hant": `你的 ${planName} 訂閱（${latest.status}）預定於 ${endDate} UTC 結束。`,
                  "zh-Hans": `你的 ${planName} 订阅（${latest.status}）计划于 ${endDate} UTC 结束。`,
                  es: `Tu suscripción ${planName} (${latest.status}) finalizará el ${endDate} UTC.`,
                },
                uiLang,
              )
            : endDate && (latest.status === "active" || latest.status === "trialing")
              ? tx(
                  {
                    en: `Active subscription: ${planName} (${latest.status}), current period through ${endDate} UTC.`,
                    ja: `契約中のプラン：${planName}（${latest.status}）、現在の請求期間：${endDate} UTCまで。`,
                    "zh-Hant": `有效訂閱：${planName}（${latest.status}），本期至 ${endDate} UTC。`,
                    "zh-Hans": `有效订阅：${planName}（${latest.status}），本期至 ${endDate} UTC。`,
                    es: `Suscripción activa: ${planName} (${latest.status}), periodo actual hasta ${endDate} UTC.`,
                  },
                  uiLang,
                )
              : tx(
                  {
                    en: `Subscription on file: ${planName} (${latest.status}).`,
                    ja: `登録済みプラン：${planName}（${latest.status}）。`,
                    "zh-Hant": `登記中的訂閱：${planName}（${latest.status}）。`,
                    "zh-Hans": `已登记订阅：${planName}（${latest.status}）。`,
                    es: `Suscripción registrada: ${planName} (${latest.status}).`,
                  },
                  uiLang,
                );
        }
      }
    } catch {
      // Fall back cleanly to free display if billing storage is not yet provisioned.
    }
  }

  const canCheckout = saleStatus === "live" || (saleStatus === "test-mode-operators-only" && isAdmin);
  const plans = DATA_API_PLAN_IDS.map((id) => DATA_API_PLANS[id]);

  return (
    <PageLayout width="standard">
      <Audience kind="consumer" contexts={["seller", "builder"]} />
      <div lang={uiLang} className="space-y-8" data-replaces-site-notice="">
        <PageHeader
          size="large"
          title={tx(
            {
              en: "Membership & data plans",
              ja: "メンバーシップとデータプラン",
              "zh-Hant": "會員與資料方案",
              "zh-Hans": "会员与数据方案",
              es: "Membresía y planes de datos",
            },
            uiLang,
          )}
          description={tx(
            {
              en: `Free floor for collectors and indie builders; predictable fixed ${annualCheckoutAvailable ? "monthly or annual tiers (2 months free on annual)" : "monthly tiers"} for full derived history, weekly portfolio risk digests, and commercial redisplay.`,
              ja: `コレクターと個人開発者のための充実した無料枠。全期間の派生履歴、週次ポートフォリオリスク要約、商用再表示にはわかりやすい${annualCheckoutAvailable ? "月額・年額固定プラン（年払いで2か月分無料）" : "月額固定プラン"}を用意しています。`,
              "zh-Hant": `為藏家與獨立開發者保留充裕免費基礎額度；需要完整衍生歷史、每週收藏風險摘要與商用再展示時，提供可預期的固定${annualCheckoutAvailable ? "月繳或年繳級距（年繳省兩個月）" : "月繳級距"}。`,
              "zh-Hans": `为藏家与独立开发者提供充裕免费基础额度；需要完整衍生历史、每周收藏风险简报与商用再展示时，提供可预期的固定${annualCheckoutAvailable ? "月付或年付档位（年付省两个月）" : "月付档位"}。`,
              es: `Base gratuita para coleccionistas y desarrolladores independientes; planes fijos ${annualCheckoutAvailable ? "mensuales o anuales (2 meses gratis al año)" : "mensuales"} para historial derivado completo, resúmenes semanales de riesgo del portafolio y redistribución comercial.`,
            },
            uiLang,
          )}
        />

        <div className="grid gap-4 md:grid-cols-2">
          <Callout
            tone="note"
            title={tx(
              {
                en: "What stays free — and what never goes into a paid API",
                ja: "無料のままのもの・有料APIに入らないもの",
                "zh-Hant": "永久免費的項目——以及絕不納入付費 API 的資料",
                "zh-Hans": "永久免费的部分——以及绝不进入付费 API 的数据",
                es: "Qué sigue siendo gratis — y qué nunca entra en una API de pago",
              },
              uiLang,
            )}
          >
            <p>
              {tx(
                {
                  en: "P2P marketplace commission remains",
                  ja: "コレクター同士のP2P手数料は",
                  "zh-Hant": "P2P 藏家市集佣金維持",
                  "zh-Hans": "P2P 藏家市集佣金保持",
                  es: "La comisión del mercado P2P sigue siendo del",
                },
                uiLang,
              )}{" "}
              <strong>0%</strong>{" "}
              {tx(
                {
                  en: "(new paid retail and marketplace commerce stays retired). Card search, browser calculators, condition guides, and",
                  ja: "のままです（新規の有料小売・マーケット販売は終了しています）。カード検索、ブラウザ計算機、状態の手引き、",
                  "zh-Hant": "（新的付費零售與市集交易維持停用）。卡片搜尋、瀏覽器計算機、品相指南與",
                  "zh-Hans": "（新的付费零售与市集交易保持停用）。卡牌搜索、浏览器计算器、品相指南与",
                  es: "(el comercio minorista de pago permanece retirado). La búsqueda de cartas, calculadoras locales, guías de estado y",
                },
                uiLang,
              )}{" "}
              <code>/mekiki</code>{" "}
              {tx(
                {
                  en: "stay free. Paid plans sell",
                  ja: "も無料です。有料プランが提供するのは",
                  "zh-Hant": "皆持續免費。付費方案僅提供",
                  "zh-Hans": "均持续免费。付费方案仅出售",
                  es: "siguen siendo gratuitos. Los planes de pago ofrecen",
                },
                uiLang,
              )}{" "}
              <strong>
                {tx(
                  {
                    en: "Cambridge-derived market data",
                    ja: "Cambridge算出の派生市場データ",
                    "zh-Hant": "Cambridge 衍生市場資料",
                    "zh-Hans": "Cambridge 衍生市场数据",
                    es: "datos de mercado derivados por Cambridge",
                  },
                  uiLang,
                )}
              </strong>{" "}
              (<code>ctcg.market-derived/v1</code>)
              {tx(
                {
                  en: ", Cambridge SKU crosswalk resolution, and a weekly portfolio risk digest (a check of set concentration and falls in set indices, emailed when there is something to report) — never raw third-party CardRush, TCGplayer, or paused Cardmarket price feeds, and never AI-training rights on derived market series.",
                  ja: "、CambridgeのSKU照合、週次ポートフォリオリスク要約（セットの偏りとセット指数の下落を確認し、お知らせすることがある週にメールで届きます）のみです。CardRush・TCGplayer・停止中Cardmarketの第三者生データや、派生価格系列のAI学習権を販売することはありません。",
                  "zh-Hant": "、Cambridge SKU 跨平台對照解析，以及每週收藏風險摘要（檢查系列集中度與系列指數跌幅，有值得留意的內容時才寄出電郵）——絕不販售第三方 CardRush、TCGplayer 或已暫停之 Cardmarket 原始價格流，亦不授出衍生行情序列的 AI 訓練權。",
                  "zh-Hans": "、Cambridge SKU 跨平台对照解析，以及每周收藏风险简报（检查系列集中度与系列指数跌幅，有值得留意的内容时才发送邮件）——绝不出售第三方 CardRush、TCGplayer 或已暂停之 Cardmarket 原始价格流，也绝不授出衍生行情序列的 AI 训练权。",
                  es: ", resolución de equivalencias SKU de Cambridge y un resumen semanal de riesgo del portafolio (revisa la concentración por colección y las caídas de los índices de colección, y se envía por correo cuando hay algo que comunicar); nunca flujos de precios en bruto de terceros (CardRush, TCGplayer o Cardmarket pausado) ni derechos de entrenamiento de IA sobre las series derivadas.",
                },
                uiLang,
              )}
            </p>
          </Callout>

          <Callout
            tone="note"
            title={tx(
              {
                en: "Honest live coverage today",
                ja: "現在のライブ収録範囲（正直な現状）",
                "zh-Hant": "目前的實際即時覆蓋範圍",
                "zh-Hans": "当前的真实实时覆盖范围",
                es: "Cobertura en vivo real hoy",
              },
              uiLang,
            )}
          >
            <p>
              <strong>
                {tx(
                  {
                    en: "One Piece TCG (live today):",
                    ja: "One Piece TCG（稼働中）：",
                    "zh-Hant": "One Piece TCG（已上線）：",
                    "zh-Hans": "One Piece TCG（已上线）：",
                    es: "One Piece TCG (en vivo hoy):",
                  },
                  uiLang,
                )}
              </strong>{" "}
              {tx(
                {
                  en: "US (TCGplayer) and EU (Cardmarket) derived set & game indices are live on",
                  ja: "米国（TCGplayer）・欧州（Cardmarket）の派生セット指数・タイトル指数が",
                  "zh-Hant": "美國（TCGplayer）與歐洲（Cardmarket）的衍生系列與遊戲指數已上線於",
                  "zh-Hans": "美国（TCGplayer）与欧洲（Cardmarket）的衍生系列及游戏指数已在",
                  es: "Los índices derivados de colecciones y del juego en EE. UU. (TCGplayer) y UE (Cardmarket) están activos en",
                },
                uiLang,
              )}{" "}
              <Link href="/market/pulse" className="text-accent underline underline-offset-2">
                /market/pulse
              </Link>{" "}
              {tx(
                {
                  en: "and the Data API.",
                  ja: "とData APIで稼働中です。",
                  "zh-Hant": "與 Data API。",
                  "zh-Hans": "和 Data API 上线。",
                  es: "y en la API de datos.",
                },
                uiLang,
              )}
            </p>
            <p className="mt-2">
              <strong>
                {tx(
                  {
                    en: "Pokémon TCG (expanding):",
                    ja: "Pokémon TCG（拡張中）：",
                    "zh-Hant": "Pokémon TCG（擴充中）：",
                    "zh-Hans": "Pokémon TCG（扩展中）：",
                    es: "Pokémon TCG (en expansión):",
                  },
                  uiLang,
                )}
              </strong>{" "}
              {tx(
                {
                  en: "US (TCGplayer) indices are live. There is no EU or Japanese Pokémon index, and no Pokémon cross-market spread.",
                  ja: "米国（TCGplayer）の指数が稼働中です。欧州・日本のPokémon指数と、Pokémonの市場間スプレッドはありません。",
                  "zh-Hant": "美國（TCGplayer）指數已上線。Pokémon 沒有歐洲或日本指數，也沒有跨市場價差。",
                  "zh-Hans": "美国（TCGplayer）指数已上线。Pokémon 没有欧洲或日本指数，也没有跨市场价差。",
                  es: "Los índices de EE. UU. (TCGplayer) están activos. No hay índices de Pokémon de la UE ni de Japón, ni diferenciales entre mercados para Pokémon.",
                },
                uiLang,
              )}
            </p>
            <p className="mt-2">
              {tx(
                {
                  en: "We stopped collecting Japanese (CardRush) prices on 27 December 2026. Every cross-market spread compares with Japan, so after about a week no new Japanese index, spread or SKU reference price is made. Earlier ones keep their dates and stay readable within your plan’s history.",
                  ja: "日本（CardRush）の価格収集は2026年12月27日に終了しました。市場間スプレッドはすべて日本との比較のため、およそ1週間後からは、日本の指数、市場間スプレッド、SKU基準相場の新しい値は作成されません。過去の値は日付つきで、ご利用プランの履歴期間内は引き続き閲覧できます。",
                  "zh-Hant": "我們已於2026年12月27日停止收集日本（CardRush）價格。所有跨市場價差都是與日本作比較，因此約一星期後，不會再有新的日本指數、跨市場價差或 SKU 基準行情。先前的數據會保留日期，並可在你的方案歷史期限內查閱。",
                  "zh-Hans": "我们已于2026年12月27日停止收集日本（CardRush）价格。所有跨市场价差都是与日本作比较，因此约一周后，不会再有新的日本指数、跨市场价差或 SKU 参考基准。先前的数据会保留日期，并可在你的方案历史期限内查阅。",
                  es: "El 27 de diciembre de 2026 dejamos de recopilar precios japoneses (CardRush). Todos los diferenciales se comparan con Japón, así que a partir del 3 de enero de 2027, aproximadamente, no se crean nuevos índices japoneses, diferenciales ni referencias SKU. Los anteriores conservan su fecha y siguen disponibles dentro del historial de tu plan.",
                },
                uiLang,
              )}
            </p>
          </Callout>
        </div>

        {params.billing === "cancelled" && (
          <Callout
            tone="warning"
            title={tx(
              {
                en: "Checkout cancelled",
                ja: "決済手続きを中断しました",
                "zh-Hant": "已取消結帳",
                "zh-Hans": "已取消结账",
                es: "Pago cancelado",
              },
              uiLang,
            )}
          >
            <p>
              {tx(
                {
                  en: "No charge was made. Your current plan is unchanged.",
                  ja: "課金は発生していません。現在のプランのままです。",
                  "zh-Hant": "未產生任何扣款，你目前的方案維持不變。",
                  "zh-Hans": "未产生任何扣款，你当前的方案保持不变。",
                  es: "No se realizó ningún cargo. Tu plan actual no ha cambiado.",
                },
                uiLang,
              )}
            </p>
          </Callout>
        )}

        {saleStatus === "closed" && (
          <Callout
            tone="note"
            title={tx(
              {
                en: "Paid checkout is currently closed",
                ja: "有料プランの決済はただいま準備中です",
                "zh-Hant": "付費結帳目前尚未開放",
                "zh-Hans": "付费结账目前暂未开放",
                es: "El pago de planes está cerrado por ahora",
              },
              uiLang,
            )}
          >
            <p>
              {tx(
                {
                  en: "The Free tier is open to every signed-in account. Live Stripe checkout opens once billing configuration and migration",
                  ja: "Freeプランはログイン済みのすべてのアカウントで使えます。本番Stripe決済は課金設定とマイグレーション",
                  "zh-Hant": "Free 方案開放所有已登入帳戶使用。正式 Stripe 結帳將於帳務設定與遷移",
                  "zh-Hans": "Free 方案向所有已登录账户开放。正式 Stripe 结账将在计费配置与迁移",
                  es: "El plan Free está disponible para cualquier cuenta con sesión iniciada. El pago en vivo con Stripe se abrirá tras activar la configuración de facturación y la migración",
                },
                uiLang,
              )}{" "}
              <code>0153</code>{" "}
              {tx(
                {
                  en: "are activated in production.",
                  ja: "の本番反映後に開きます。",
                  "zh-Hant": "於正式環境啟用後開放。",
                  "zh-Hans": "在生产环境启用后开放。",
                  es: "en producción.",
                },
                uiLang,
              )}
            </p>
          </Callout>
        )}

        {saleStatus === "test-mode-operators-only" && (
          <Callout
            tone="warning"
            title={tx(
              {
                en: "Stripe test mode (operators only)",
                ja: "Stripeテストモード（運用者のみ）",
                "zh-Hant": "Stripe 測試模式（僅限營運人員）",
                "zh-Hans": "Stripe 测试模式（仅限运维人员）",
                es: "Modo de pruebas de Stripe (solo operadores)",
              },
              uiLang,
            )}
          >
            <p>
              {isAdmin
                ? tx(
                    {
                      en: "Checkout is running in Stripe test mode for operator verification. Test subscriptions do not grant live entitlements.",
                      ja: "運用確認のためStripeテストモードで稼働中です。テスト契約は本番の権利を付与しません。",
                      "zh-Hant": "結帳目前以 Stripe 測試模式供營運驗證使用，測試訂閱不會授予正式環境權限。",
                      "zh-Hans": "结账当前运行在 Stripe 测试模式供运维验证，测试订阅不会授予生产环境权限。",
                      es: "El pago funciona en modo de pruebas de Stripe para verificación de operadores. Las suscripciones de prueba no otorgan derechos en vivo.",
                    },
                    uiLang,
                  )
                : tx(
                    {
                      en: "Billing is currently in operator test mode. Live subscriptions will open to all accounts shortly.",
                      ja: "現在、運用者向けのテスト検証中です。一般向けの契約受付はまもなく開始します。",
                      "zh-Hant": "帳務目前處於營運測試階段，正式訂閱將於近期向所有帳戶開放。",
                      "zh-Hans": "计费系统目前处于运维测试阶段，正式订阅将在近期向所有账户开放。",
                      es: "La facturación está en modo de pruebas de operadores. Las suscripciones en vivo abrirán pronto para todas las cuentas.",
                    },
                    uiLang,
                  )}
            </p>
          </Callout>
        )}

        {userId === null && !isAccountAdmissionOpen() && (
          <Callout>
            <p>{tx(NEW_ACCOUNTS_CLOSED, uiLang)}</p>
          </Callout>
        )}

        <MembershipPlansClient
          plans={plans}
          pausedPlanIds={DATA_API_PLAN_IDS.filter((id) => dataApiSignUps(id) === "paused")}
          businessUsePlanIds={DATA_API_PLAN_IDS.filter((id) => dataApiAsksBusinessUse(id))}
          currentPlanId={currentPlanId}
          hasOpenSubscription={hasOpenSubscription}
          subscribedPlanId={subscribedPlanId}
          hasBillingCustomer={hasBillingCustomer}
          signedIn={userId !== null}
          canCheckout={canCheckout}
          annualCheckoutAvailable={annualCheckoutAvailable}
          saleStatus={saleStatus}
          isPastDue={isPastDue}
          subscriptionNotice={subscriptionNotice}
          uiLang={uiLang}
        />

        <section className="grid gap-6 border-t border-border-subtle pt-6 text-sm text-ink-muted md:grid-cols-2">
          <div className="space-y-2">
            <h2 className="font-display text-lg font-semibold text-ink">
              {tx(
                {
                  en: "Predictable fixed billing & UK VAT",
                  ja: "わかりやすい固定課金と英国VAT",
                  "zh-Hant": "可預期的固定帳務與英國 VAT",
                  "zh-Hans": "可预期的固定计费与英国 VAT",
                  es: "Facturación fija predecible e IVA del Reino Unido",
                },
                uiLang,
              )}
            </h2>
            <p>
              {tx(
                {
                  en: `Every paid tier is a fixed ${annualCheckoutAvailable ? "monthly or annual" : "monthly"} GBP subscription (ex VAT; UK VAT calculated at Stripe Checkout, with business VAT ID collection supported) with hard request caps — no surprise overage invoices, no GMV cut, and no portfolio-value tax.${annualCheckoutAvailable ? " Annual plans save two months compared to monthly billing." : ""} If a renewal payment fails, paid limits stay active for a ${DATA_API_PAST_DUE_GRACE_DAYS}-day grace period while Stripe retries. Cancel any time in the Stripe billing portal, or switch tiers there unless a payment is late; cancellation takes effect at the end of the billing period you are in and never locks you out of exporting your own collection.`,
                  ja: `すべての有料プランは上限つきの英ポンド${annualCheckoutAvailable ? "月額・年額" : "月額"}固定（税抜・英国VATはStripe Checkoutで自動計算、法人VAT番号の登録にも対応）です。予期せぬ従量課金、売上歩合、資産評価額に応じた課金はありません。${annualCheckoutAvailable ? "年払いプランは月払い比で2か月分お得です。" : ""}更新決済に失敗した場合もStripe再試行中の${DATA_API_PAST_DUE_GRACE_DAYS}日間は有料上限を維持します。解約はStripe請求ポータルからいつでもでき、お支払いの遅れがなければプランの変更もできます。解約は現在の請求期間の終わりに有効になり、そのあとも自分のコレクションの書き出しは止められません。`,
                  "zh-Hant": `所有付費級距均為附硬性請求上限的英鎊固定${annualCheckoutAvailable ? "月繳或年繳" : "月繳"}訂閱（未稅；英國 VAT 於 Stripe Checkout 自動計算，並支援填寫企業 VAT 編號），絕無超額驚喜帳單、成交抽成或收藏估值稅。${annualCheckoutAvailable ? "年繳比月繳省兩個月。" : ""}若續訂扣款失敗，於 Stripe 重試期間仍保有 ${DATA_API_PAST_DUE_GRACE_DAYS} 天寬限期。隨時可在 Stripe 帳務入口取消，沒有逾期款項時亦可切換級距；取消於本期結束時生效，且永不限制你匯出個人收藏。`,
                  "zh-Hans": `所有付费档位均为带硬性请求上限的英镑固定${annualCheckoutAvailable ? "月付或年付" : "月付"}订阅（不含税；英国 VAT 在 Stripe Checkout 自动计算，并支持填写企业 VAT 税号），无超额意外账单、无 GMV 抽成、无收藏估值税。${annualCheckoutAvailable ? "年付比月付省两个月。" : ""}若续费失败，在 Stripe 重试期间付费额度仍保留 ${DATA_API_PAST_DUE_GRACE_DAYS} 天宽限期。随时可在 Stripe 计费门户取消，没有逾期款项时也可切换档位；取消在本期结束时生效，且绝不限制你导出自有收藏。`,
                  es: `Cada nivel de pago es una suscripción fija ${annualCheckoutAvailable ? "mensual o anual" : "mensual"} en GBP (sin IVA; el IVA del Reino Unido se calcula en Stripe Checkout con soporte para NIF/VAT empresarial) con topes estrictos: sin cargos sorpresa, sin comisión sobre GMV ni impuesto por valor de portafolio.${annualCheckoutAvailable ? " Los planes anuales ahorran dos meses frente al pago mensual." : ""} Si falla una renovación, los límites de pago siguen activos durante un periodo de gracia de ${DATA_API_PAST_DUE_GRACE_DAYS} días mientras Stripe reintenta el cobro. Cancela cuando quieras en el portal de Stripe, o cambia de plan si no tienes ningún pago atrasado; la cancelación se aplica al final del periodo de facturación en curso y nunca te impide exportar tu colección.`,
                },
                uiLang,
              )}
            </p>
            <p className="font-mono text-xs text-ink-faint">
              {tx(
                {
                  en: "Billed by Cambridge TCG Limited · UK VAT GB 509919752",
                  ja: "請求元：Cambridge TCG Limited・英国VAT GB 509919752",
                  "zh-Hant": "帳單開立：Cambridge TCG Limited・英國 VAT GB 509919752",
                  "zh-Hans": "账单主体：Cambridge TCG Limited · 英国 VAT GB 509919752",
                  es: "Facturado por Cambridge TCG Limited · IVA Reino Unido GB 509919752",
                },
                uiLang,
              )}
            </p>
          </div>
          <div className="space-y-2">
            <h2 className="font-display text-lg font-semibold text-ink">
              {tx(
                {
                  en: "Terms, rights & Shopify shops",
                  ja: "規約・権利とShopifyショップ向け案内",
                  "zh-Hant": "條款、權利與 Shopify 商店",
                  "zh-Hans": "条款、权利与 Shopify 店铺",
                  es: "Términos, derechos y tiendas Shopify",
                },
                uiLang,
              )}
            </h2>
            <p>
              {tx(
                {
                  en: "Read the plain-language",
                  ja: "平易なことばで書いた",
                  "zh-Hant": "閱讀平實易懂的",
                  "zh-Hans": "阅读清晰直白的",
                  es: "Lee en lenguaje claro los",
                },
                uiLang,
              )}{" "}
              <Link href="/terms/data-api" className="text-accent underline underline-offset-2">
                {tx(
                  {
                    en: "Membership & Data-API Terms",
                    ja: "メンバーシップ・データAPI規約",
                    "zh-Hant": "會員與資料 API 條款",
                    "zh-Hans": "会员与数据 API 条款",
                    es: "Términos de Membresía y API de datos",
                  },
                  uiLang,
                )}
              </Link>{" "}
              {tx({ en: "and", ja: "および", "zh-Hant": "與", "zh-Hans": "与", es: "y los" }, uiLang)}{" "}
              <Link href="/methodology/member-pricing" className="text-accent underline underline-offset-2">
                {tx(
                  {
                    en: "price source permissions",
                    ja: "価格出典の許諾方針",
                    "zh-Hant": "價格來源授權說明",
                    "zh-Hans": "价格来源许可说明",
                    es: "permisos de fuentes de precios",
                  },
                  uiLang,
                )}
              </Link>
              {tx(
                {
                  en: ". Running a Shopify TCG shop? RewardsPro loyalty & cashback stays separately managed through Shopify Billing.",
                  ja: "をご確認ください。ShopifyでTCGショップを運営している場合、RewardsProのポイント・キャッシュバック機能は引き続きShopify Billing側で個別に管理されます。",
                  "zh-Hant": "。若你經營 Shopify TCG 商店，RewardsPro 會員積點與回饋仍獨立由 Shopify Billing 管理。",
                  "zh-Hans": "。如果你经营 Shopify TCG 店铺，RewardsPro 积分与返现仍由 Shopify Billing 单独管理。",
                  es: ". ¿Gestionas una tienda TCG en Shopify? La fidelización y el cashback de RewardsPro siguen administrándose aparte mediante Shopify Billing.",
                },
                uiLang,
              )}
            </p>
          </div>
        </section>
      </div>
    </PageLayout>
  );
}
